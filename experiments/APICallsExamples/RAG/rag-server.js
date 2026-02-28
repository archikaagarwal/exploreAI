import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import dotenv from "dotenv";
import { Pinecone } from "@pinecone-database/pinecone";
import fetch from "node-fetch";

dotenv.config({ path: "../../.env" });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;

// Sanitize API key to remove all non-ASCII characters and smart quotes
const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY
  ?.replace(/[^\x00-\x7F]/g, '')
  .replace(/^["'''""]+|["'''""]+$/g, '')
  .trim();

const PINECONE_API_KEY = process.env.PINECONE_API_KEY
  ?.replace(/[^\x00-\x7F]/g, '')
  .trim();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
  ?.replace(/[^\x00-\x7F]/g, '')
  .replace(/^["'''""]+|["'''""]+$/g, '')
  .trim();

// Middleware
app.use(express.json());
app.use(express.static(__dirname));

// Ingestion configuration
const PDF_PATH = "/Users/archikaagarwal/Downloads/developing-applications-oracle-jet.pdf";
const TOKEN_CHUNK_MAX = 1000; // target upper bound per chunk
const TOKEN_CHUNK_MIN = 700;  // soft lower bound per chunk
const TOKEN_OVERLAP = 200;    // overlap between chunks in tokens

// Token helpers and semantic chunking utilities
function countTokens(text) {
  // Approximate GPT-style token count: ~4 characters per token
  // This avoids external dependencies where network/proxy blocks install
  return Math.max(1, Math.ceil((text || "").length / 4));
}

function splitLongSentenceIntoTokenSlices(sentence, maxTokens) {
  const words = sentence.split(/\s+/);
  const slices = [];
  let acc = [];
  let tokens = 0;
  for (const w of words) {
    const candidate = acc.length ? acc.join(" ") + " " + w : w;
    const t = countTokens(candidate) - countTokens(acc.join(" "));
    if (tokens + t > maxTokens && acc.length) {
      slices.push(acc.join(" "));
      acc = [w];
      tokens = countTokens(w);
    } else {
      acc.push(w);
      tokens = countTokens(acc.join(" "));
    }
  }
  if (acc.length) slices.push(acc.join(" "));
  return slices;
}

function buildOverlapFromSentences(sentences, overlapTokens) {
  const overlap = [];
  let tok = 0;
  for (let j = sentences.length - 1; j >= 0; j--) {
    const st = sentences[j];
    tok += countTokens(st);
    overlap.unshift(st);
    if (tok >= overlapTokens) break;
  }
  return { overlap, overlapTokens: tok };
}

function splitIntoSentences(text) {
  const lines = text.split(/\r?\n/);
  const parts = [];
  let buffer = [];
  const isHeading = (line) => /^(#{1,6}\s)/.test(line) || /^[A-Z][A-Z0-9 .:/-]{5,}$/.test(line) || /^\d+(\.\d+)*\s/.test(line);
  const isBullet = (line) => /^(\s*[-*•]\s|\s*\d+\.)/.test(line);
  const flush = () => {
    if (!buffer.length) return;
    const para = buffer.join(" ").trim();
    buffer = [];
    if (!para) return;
    const sents = para.split(/(?<=[.!?])\s+(?=[A-Z(•\[])/);
    for (const s of sents) {
      const trimmed = s.trim();
      if (trimmed) parts.push(trimmed);
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    if (isHeading(line) || isBullet(line)) {
      flush();
      parts.push(line);
    } else {
      buffer.push(line);
    }
  }
  flush();
  return parts;
}

// Pinecone RAG Agent
class PineconeRAG {
  constructor() {
    this.chunks = [];
    this.initialized = false;
    this.pdfText = "";
    this.pinecone = null;
    this.index = null;
  }

  async initializePinecone() {
    try {
      this.pinecone = new Pinecone({ apiKey: PINECONE_API_KEY });
      this.index = this.pinecone.Index("rag-oracle-jet");
      console.log("✅ Connected to Pinecone");
    } catch (error) {
      throw new Error("Pinecone initialization failed: " + error.message);
    }
  }

  async extractPdfText() {
    try {
      const text = execSync(`pdftotext "${PDF_PATH}" -`, {
        encoding: "utf-8",
      });
      return text;
    } catch (error) {
      throw new Error("PDF extraction failed: " + error.message);
    }
  }

  chunkText(text) {
    // Token-aware, sentence-preserving semantic chunking (700–1000 tokens, 200 overlap)
    const sentences = splitIntoSentences(text);
    const chunks = [];
    let current = [];
    let currentTokens = 0;

    for (const sentence of sentences) {
      let sTokens = countTokens(sentence);

      // If a single sentence exceeds max tokens, split it into smaller slices
      if (sTokens > TOKEN_CHUNK_MAX) {
        const slices = splitLongSentenceIntoTokenSlices(sentence, TOKEN_CHUNK_MAX);
        for (const slice of slices) {
          const pTokens = countTokens(slice);
          if (currentTokens + pTokens > TOKEN_CHUNK_MAX && currentTokens >= TOKEN_CHUNK_MIN) {
            chunks.push(current.join(" ").trim());
            const { overlap } = buildOverlapFromSentences(current, TOKEN_OVERLAP);
            current = [...overlap];
            currentTokens = overlap.reduce((a, s) => a + countTokens(s), 0);
          }
          current.push(slice);
          currentTokens += pTokens;
        }
        continue;
      }

      if (currentTokens + sTokens > TOKEN_CHUNK_MAX && currentTokens >= TOKEN_CHUNK_MIN) {
        chunks.push(current.join(" ").trim());
        const { overlap } = buildOverlapFromSentences(current, TOKEN_OVERLAP);
        current = [...overlap, sentence];
        currentTokens = overlap.reduce((a, s) => a + countTokens(s), 0) + sTokens;
      } else {
        current.push(sentence);
        currentTokens += sTokens;
      }
    }

    if (current.length) {
      chunks.push(current.join(" ").trim());
    }

    return chunks.filter((c) => c && c.trim().length);
  }

  async getEmbedding(text) {
    try {
      // Use Perplexity API for embeddings
      const response = await fetch("https://api.perplexity.ai/embeddings", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "text-embedding-3-small",
          input: text,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Perplexity embedding API error: ${error.message || response.statusText}`);
      }

      const data = await response.json();
      return data.data[0].embedding;
    } catch (error) {
      console.warn("⚠️ Perplexity embedding failed, using keyword fallback");
      return this.getKeywordEmbedding(text);
    }
  }

  getKeywordEmbedding(text) {
    // Simple keyword-based embedding: word frequency vector
    const words = text.toLowerCase().split(/\s+/).slice(0, 100);
    const vector = new Array(1536).fill(0);
    
    for (let i = 0; i < words.length; i++) {
      const wordHash = words[i].split('').reduce((a, c) => (a << 5) - a + c.charCodeAt(0), 0);
      const index = Math.abs(wordHash) % 1536;
      vector[index] = (vector[index] || 0) + 1;
    }
    
    // Normalize
    const norm = Math.sqrt(vector.reduce((a, b) => a + b * b, 0));
    return norm > 0 ? vector.map(v => v / norm) : vector;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      console.log("📄 Extracting PDF...");
      this.pdfText = await this.extractPdfText();
      console.log(`✓ Extracted ${this.pdfText.length} characters`);

      console.log("✂️ Chunking text...");
      this.chunks = this.chunkText(this.pdfText);
      const totalTokens = this.chunks.reduce((sum, c) => sum + countTokens(c), 0);
      const avgTokens = Math.round(totalTokens / Math.max(1, this.chunks.length));
      console.log(`✓ Created ${this.chunks.length} chunks (avg ~${avgTokens} tokens, overlap ${TOKEN_OVERLAP})`);

      await this.initializePinecone();

      console.log("🔍 Generating embeddings and uploading to Pinecone...");
      const batchSize = 50; // Batch vectors to avoid message size limit
      let batch = [];
      
      for (let i = 0; i < this.chunks.length; i++) {
        const embedding = await this.getEmbedding(this.chunks[i]);
        batch.push({
          id: `chunk-${i}`,
          values: embedding,
          metadata: { text: this.chunks[i], index: i },
        });

        // Upload batch when it reaches batchSize or when we reach the end
        if (batch.length === batchSize || i === this.chunks.length - 1) {
          await this.index.upsert(batch);
          console.log(`  ✓ Uploaded ${i + 1}/${this.chunks.length} chunks`);
          batch = [];
        }
      }

      console.log(`✓ Indexed ${this.chunks.length} chunks in Pinecone`);

      this.initialized = true;
      console.log("✅ RAG initialized with Pinecone!");
    } catch (error) {
      console.error("❌ Initialization failed:", error.message);
      throw error;
    }
  }

  async searchChunks(query, topK = 5) {
    try {
      const queryEmbedding = await this.getEmbedding(query);

      const results = await this.index.query({
        vector: queryEmbedding,
        topK: topK,
        includeMetadata: true,
      });

      console.log(`🔎 Search for "${query}": Found ${results.matches.length} matches`);
      results.matches.forEach((m, i) => console.log(`   ${i+1}. Score: ${m.score.toFixed(3)}`));

      return results.matches
        .filter((match) => match.score > 0.1)
        .map((match) => match.metadata.text);
    } catch (error) {
      console.error("Search error:", error.message);
      return [];
    }
  }

  async answerQuestion(question) {
    if (!this.initialized) {
      throw new Error("RAG not initialized");
    }

    const relevantChunks = await this.searchChunks(question);

    if (relevantChunks.length === 0) {
      return "I couldn't find relevant information in the Oracle JET documentation for your question.";
    }

    const context = relevantChunks.join("\n\n---\n\n");

    try {
      const response = await fetch("https://api.perplexity.ai/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "sonar",
          messages: [
            {
              role: "system",
              content: "You are an Oracle JET expert assistant. Answer questions based on the provided documentation context. Format your response with clear bullet points and sections for easy reading. Use markdown formatting.",
            },
            {
              role: "user",
              content: `Based on this Oracle JET documentation:\n\n${context}\n\nAnswer this question: ${question}\n\nFormat your answer with:\n- Clear bullet points for key information\n- Bold text for important terms\n- Numbered lists for steps or sequences\n- Short paragraphs separated by blank lines`,
            },
          ],
          max_tokens: 1024,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`API error: ${error.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const rawAnswer = data.choices[0].message.content;
      
      // Format the answer for better readability
      return formatAnswer(rawAnswer);
    } catch (error) {
      console.error("Error calling Perplexity API:", error.message);
      throw error;
    }
  }
}

// Format answer for readability
function formatAnswer(text) {
  // Ensure proper line breaks and bullet point formatting
  let formatted = text
    // Ensure bullet points are on new lines
    .replace(/([^\n])([-•])\s/g, '$1\n$2 ')
    // Add spacing around numbered lists
    .replace(/\n(\d+\.)/g, '\n$1')
    // Ensure proper spacing for sections
    .replace(/([.!?])\s{2,}/g, '$1\n')
    // Clean up extra blank lines
    .replace(/\n{3,}/g, '\n\n');
  
  return formatted;
}

// Initialize RAG
let rag = null;
let initError = null;
let isInitializing = false;

async function initRAG() {
  if (isInitializing || rag) return;
  isInitializing = true;

  try {
    rag = new PineconeRAG();
    await rag.initialize();
    console.log("🚀 RAG Server ready!\n");
  } catch (error) {
    console.error("Failed to initialize:", error.message);
    initError = error.message;
    rag = null;
  }
  isInitializing = false;
}

// API Routes

app.get("/api/health", (req, res) => {
  res.json({
    status: rag ? "ready" : "initializing",
    initialized: !!rag,
    error: initError,
  });
});

app.post("/api/ask", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question?.trim()) {
      return res.status(400).json({ error: "Question required" });
    }

    if (!rag) {
      return res.status(503).json({
        error: "Not ready",
        details: initError || "Initializing...",
      });
    }

    const answer = await rag.answerQuestion(question);
    res.json({ question, answer, success: true });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      error: "Failed to answer",
      details: error.message,
    });
  }
});

app.get("/api/examples", (req, res) => {
  res.json({
    examples: [
      "What is Oracle JET?",
      "How do I create components?",
      "What are the system requirements?",
      "How do I handle events?",
      "What modules are available?",
    ],
  });
});

app.listen(PORT, async () => {
  console.log(`\n🚀 RAG Server at http://localhost:${PORT}`);
  console.log("📖 Open: http://localhost:3000\n");
  await initRAG();
});

process.on("SIGINT", () => {
  console.log("\n👋 Shutting down...");
  process.exit(0);
});

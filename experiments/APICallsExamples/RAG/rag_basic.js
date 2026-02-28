import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import dotenv from "dotenv";
const PDF_PATH = "/Users/archikaagarwal/Downloads/developing-applications-oracle-jet.pdf";

// 1. Load data

const text = execSync(`pdftotext "${PDF_PATH}" -`, {
encoding: "utf-8",
});

// 2. Chunk
function chunkText(text, size = 300, overlap = 50) {
  const chunks = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

// 3. Very naive embedding
function embed(text) {
  const vec = {};
  for (const word of text.toLowerCase().split(/\W+/)) {
    vec[word] = (vec[word] || 0) + 1;
  }
  return vec;
}

// 4. Cosine similarity
function cosine(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (const k in a) {
    if (b[k]) dot += a[k] * b[k];
    normA += a[k] * a[k];
  }
  for (const k in b) {
    normB += b[k] * b[k];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
}

// 5. Retrieve
const chunks = chunkText(text);
const embeddings = chunks.map(embed);

function retrieve(query, k = 3) {
  const qVec = embed(query);
  return embeddings
    .map((e, i) => ({ score: cosine(qVec, e), text: chunks[i] }))
    .filter(r => r.score > 0.15)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// 6. Generate (placeholder)
function answer(query) {
  const context = retrieve(query).map(r => r.text).join("\n");
  return `Context:\n${context}\n\nAnswer:\n(Not using LLM yet)`;
}

console.log(answer("What is Oracle JET?"));

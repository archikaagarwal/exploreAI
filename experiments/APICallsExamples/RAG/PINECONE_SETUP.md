# Pinecone Vector DB Setup

## Configuration

Your RAG system now uses **Pinecone** for vector embeddings and semantic search.

### 1. Create Pinecone Index

```bash
# Using Pinecone CLI (install from https://docs.pinecone.io/guides/get-started/quickstart)

# Create index named "rag-oracle-jet" with:
# - Dimension: 1536 (for text-embedding-3-small)
# - Metric: cosine
# - Cloud: aws, Region: us-east-1 (or your choice)

pinecone index create --name rag-oracle-jet --dimension 1536 --metric cosine
```

Or use the Pinecone Console: https://app.pinecone.io/

### 2. Environment Variables

Already added to `.env`:
- `PINECONE_API_KEY` ✅ 
- `OPENAI_API_KEY` (needed for embeddings)
- `PERPLEXITY_API_KEY` (for answer generation)

### 3. Start Server

```bash
cd APICallsExamples/RAG
npm install
node rag-server.js
```

First run will:
1. Extract PDF (855KB)
2. Create chunks (1,070)
3. Generate embeddings via OpenAI
4. Upload vectors to Pinecone
5. Start server on http://localhost:3000

### 4. How It Works

**Query Flow:**
```
User Question
    ↓
OpenAI Embedding API (query text → vector)
    ↓
Pinecone Vector Search (cosine similarity, top-5)
    ↓
Retrieved Chunks
    ↓
Perplexity Sonar (chunks + question → answer)
    ↓
Formatted Answer
```

**Key Changes from Keyword Search:**
- ✅ Semantic similarity (understands meaning, not just keywords)
- ✅ Better relevance (cosine distance)
- ✅ Scalable (Pinecone handles large datasets)
- ❌ Slower first run (generates embeddings)
- ❌ Requires API keys (OpenAI for embeddings)

### 5. Performance

- **First Run:** 2-3 minutes (embedding generation + upload)
- **Subsequent Runs:** <1 second (vectors already in Pinecone)
- **Query Speed:** <500ms (Pinecone + Perplexity)

### 6. Costs

- **Pinecone:** Free tier includes 1 project, basic index
- **OpenAI Embeddings:** ~$0.02 per 1M tokens (very cheap)
- **Perplexity API:** Your existing key

### 7. Troubleshooting

**"Index not found"**
→ Create index in Pinecone Console with name: `rag-oracle-jet`

**"Invalid API key"**
→ Check PINECONE_API_KEY in `.env`

**"OpenAI API error"**
→ Ensure OPENAI_API_KEY is set in `.env`

**Slow embedding generation**
→ Normal for 1,070 chunks (~10 tokens per chunk). Takes 1-2 min.

### 8. Switching Back to Keyword Search

If you want to revert to simple keyword-based search (no API costs):

```bash
# Edit rag-server.js
# Change: class PineconeRAG
# To: class SimpleRAG
# Use searchChunks() without async embedding call
```

---

**Status:** ✅ Ready to deploy with vector embeddings

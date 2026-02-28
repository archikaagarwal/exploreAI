# Quick Pinecone Index Setup

## Step 1: Create Index in Pinecone Console

Go to https://app.pinecone.io/ and create a new index with these specs:

- **Index Name:** `rag-oracle-jet`
- **Dimension:** 1536 (for text-embedding-3-small)
- **Metric:** cosine
- **Cloud:** aws (or preferred)
- **Region:** us-east-1 (or closest to you)

Or use the Pinecone CLI:

```bash
# Install if needed: npm install -g @pinecone-database/cli
pinecone index create --name rag-oracle-jet --dimension 1536 --metric cosine
```

## Step 2: Verify Environment Variables

Check `.env` has:
```
PINECONE_API_KEY=pcsk_2MMnqH_...
OPENAI_API_KEY=sk-proj-...
PERPLEXITY_API_KEY=pplx-...
```

## Step 3: Start Server

```bash
cd APICallsExamples/RAG
node rag-server.js
```

First run will:
1. Extract PDF
2. Generate 1,070 embeddings (takes 2-3 min)
3. Upload vectors to Pinecone
4. Start server on http://localhost:3000

## Current Status

✅ Dependencies installed  
✅ rag-server.js updated for Pinecone v6.1.3  
⏳ Waiting: Create Pinecone index  
⏳ Waiting: Start server

# Oracle JET RAG System - Complete Architecture Guide

**Date:** January 11, 2026  
**System:** Retrieval-Augmented Generation with Pinecone Vector Database  
**Author:** AI Engineer

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Components](#components)
4. [Data Flow](#data-flow)
5. [Technical Details](#technical-details)
6. [Implementation Details](#implementation-details)
7. [API Endpoints](#api-endpoints)
8. [Setup & Deployment](#setup--deployment)

---

## System Overview

The Oracle JET RAG (Retrieval-Augmented Generation) system is an intelligent question-answering assistant that answers user questions about Oracle JET framework documentation using semantic search and AI-powered response generation.

### Key Features

- **PDF Document Processing**: Extracts text from Oracle JET documentation PDF
- **Intelligent Chunking**: Breaks down text into overlapping semantic chunks
- **Vector Embeddings**: Converts text to high-dimensional vectors for semantic similarity
- **Vector Database**: Stores embeddings in Pinecone for fast retrieval
- **Semantic Search**: Finds most relevant documentation chunks for any query
- **AI-Powered Answers**: Generates contextually accurate responses using Perplexity API
- **Web Interface**: Interactive UI for asking questions and viewing answers
- **Fallback Mechanism**: Keyword-based embeddings when API calls fail

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER INTERFACE (Web Browser)               │
│                         (index.html)                            │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Interactive Chat Interface                              │  │
│  │  - Question Input Box                                    │  │
│  │  - Real-time Answer Display                              │  │
│  │  - Example Questions                                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────┬───────────────────────────────────────────┘
                      │ HTTP
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│              EXPRESS.JS SERVER (rag-server.js)                 │
│                   Running on Port 3000                          │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │  /api/ask        │  │  /api/health     │                   │
│  │  POST endpoint   │  │  GET endpoint    │                   │
│  └────────┬─────────┘  └──────────────────┘                   │
└───────────┼─────────────────────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────────────────────────────────┐
│              PINECONE RAG AGENT (PineconeRAG Class)            │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │  PDF Extraction  │  │  Text Chunking   │                   │
│  │  (pdftotext)     │  │  (500 chars)     │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │  Embedding Gen   │  │  Pinecone Sync   │                   │
│  │  (Perplexity)    │  │  (Vector Upload) │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │  Semantic Search │  │  Answer Gen      │                   │
│  │  (Vector Query)  │  │  (LLM Response)  │                   │
│  └──────────────────┘  └──────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
            │
   ┌────────┴────────┐
   │                 │
   ▼                 ▼
┌─────────────────┐ ┌──────────────────────────────────┐
│  PINECONE VDB   │ │  EXTERNAL APIs                   │
│                 │ │                                  │
│ Vector Storage: │ │  ┌────────────────────────────┐ │
│ - 1902 chunks  │ │  │ Perplexity API             │ │
│ - 1536-dim     │ │  │ • text-embedding-3-small   │ │
│ - Cosine sim   │ │  │ • sonar (LLM)              │ │
│                 │ │  └────────────────────────────┘ │
└─────────────────┘ └──────────────────────────────────┘
```

---

## Components

### 1. **Frontend Layer** (`index.html`)

**Purpose**: User-facing interactive interface

**Features**:
- Modern, responsive web design
- Real-time question input
- Markdown-formatted answer display
- Example questions carousel
- Loading states and status indicators
- Automatic formatting and styling

**Technologies**:
- HTML5
- CSS3 with gradients and animations
- Vanilla JavaScript (async/await)

---

### 2. **Backend Server** (`rag-server.js`)

**Purpose**: HTTP API server handling requests and RAG orchestration

**Technology Stack**:
- Node.js with Express.js
- ES6 modules (import/export)
- Async/await patterns

**Key Responsibilities**:
- Serve static HTML files
- Handle `/api/ask` POST requests
- Maintain RAG agent lifecycle
- Error handling and logging

---

### 3. **RAG Agent** (`PineconeRAG` class in rag-server.js`)

**Core Logic**:

#### **Initialization Phase**
```
PDF Extraction → Text Chunking → Embedding Generation → Pinecone Upload
```

#### **Query Phase**
```
User Question → Embedding → Vector Search → Context Retrieval → LLM Response
```

---

## Data Flow

### **Phase 1: System Initialization (One-time)**

```
START
  │
  ├─→ [1] Extract PDF Text
  │      └─ pdftotext command extracts plain text
  │      └ Input: developing-applications-oracle-jet.pdf
  │      └ Output: 855,842 characters
  │
  ├─→ [2] Chunk Text
  │      └─ Split into 500-character chunks
  │      └ 50-character overlap between chunks
  │      └ Output: 1,902 chunks
  │
  ├─→ [3] Generate Embeddings
  │      ├─ Primary: Perplexity API (text-embedding-3-small)
  │      ├─ Fallback: Keyword-based embedding (if API fails)
  │      └─ Output: 1,536-dimensional vectors
  │
  └─→ [4] Upload to Pinecone
         ├─ Batch upload (50 chunks at a time)
         ├─ Metadata: chunk text + index
         └─ Status: Ready for queries

System Ready ✓
```

### **Phase 2: Query Handling (Per-request)**

```
USER QUESTION
  │
  ├─→ [1] Generate Query Embedding
  │      └─ Convert question to 1,536-dim vector
  │
  ├─→ [2] Semantic Search in Pinecone
  │      ├─ Find top-5 most similar chunks
  │      ├─ Cosine similarity score > 0.5
  │      └─ Output: Relevant chunk texts
  │
  ├─→ [3] Retrieve Context
  │      ├─ Concatenate top chunks
  │      └─ Output: 2,000-3,000 characters of context
  │
  ├─→ [4] Generate Answer with LLM
  │      ├─ API: Perplexity "sonar" model
  │      ├─ Input: System prompt + Context + Question
  │      ├─ Output: Formatted markdown response
  │      └─ Max tokens: 1,024
  │
  └─→ [5] Format & Return Answer
         └─ Response sent to client

ANSWER DISPLAYED TO USER ✓
```

---

## Technical Details

### **Text Chunking Strategy**

**Algorithm**:
```javascript
CHUNK_SIZE = 500 characters
OVERLAP = 50 characters
STEP = CHUNK_SIZE - OVERLAP = 450 characters

For each position i in text (step by 450):
  chunk = text[i : i+500]
  if chunk not empty:
    add chunk to list
```

**Example**:
```
Text: "Lorem ipsum dolor sit amet...consectetur adipiscing elit..."

Chunk 1: "Lorem ipsum dolor sit amet...consectetur adipiscing" (500 chars)
Chunk 2: "...adipiscing elit...eiusmod tempor incididunt..." (500 chars, 50-char overlap)
Chunk 3: "...incididunt ut labore..." (500 chars, 50-char overlap)
```

**Why Overlap?**
- Prevents semantic information loss at chunk boundaries
- Allows queries to match patterns split across chunks
- Increases retrieval accuracy

---

### **Embedding Strategy**

#### **Primary Method: Perplexity API**

```
Input: Text chunk (up to 500 chars)
   ↓
API Call: https://api.perplexity.ai/embeddings
   ↓
Model: text-embedding-3-small
   ↓
Output: Vector[1536] - 1536-dimensional embeddings
```

**Vector Properties**:
- Dimensionality: 1536
- Type: Dense floating-point vectors
- Range: [0, 1] (normalized)
- Semantic property: Similar texts have similar vectors

#### **Fallback Method: Keyword-Based Embedding**

When Perplexity API fails:

```javascript
Algorithm:
1. Extract first 100 words from text
2. For each word:
   - Hash the word to integer
   - Map to dimension index (0-1535)
   - Increment that dimension
3. Normalize vector (L2 norm)

Result: Sparse vector capturing word frequency
```

**Why Fallback?**
- Ensures system doesn't fail due to API errors
- Provides reasonable semantic approximation
- Allows graceful degradation

---

### **Semantic Search (Cosine Similarity)**

**Formula**:
```
similarity = dot_product(query_vector, doc_vector) / (||query_vector|| × ||doc_vector||)

Range: -1 to 1
- 1 = Identical (perfect match)
- 0.5-0.7 = High similarity (relevant)
- 0-0.5 = Low similarity (not relevant)
```

**Search Process**:
```
1. Query embedding (user question → vector)
2. Search Pinecone with query vector
3. Get top-5 matches with similarity scores
4. Filter: keep only matches with score > 0.5
5. Return matched chunk texts as context
```

---

### **Augmentation (RAG Strategy)**

**Definition**: Combining retrieval with generation

**Process**:

```
1. User asks: "What is Oracle JET?"

2. Search retrieves:
   ├─ Chunk 1: "Oracle JET is a modern web framework..."
   ├─ Chunk 2: "It provides components for building..."
   ├─ Chunk 3: "Key features include responsive design..."
   ├─ Chunk 4: "Oracle JET simplifies UI development..."
   └─ Chunk 5: "It's built on open web standards..."

3. Context assembly:
   context = Chunk1 + Chunk2 + Chunk3 + Chunk4 + Chunk5

4. LLM generation with system prompt:
   "You are an Oracle JET expert. Use provided context
    to answer the user's question accurately."

5. Output: Synthesized, formatted answer using real docs
```

**Why RAG?**
- **Accuracy**: Grounded in actual documentation
- **Relevance**: Real content, not hallucinations
- **Authority**: Cites source material
- **Freshness**: Works with any documentation

---

### **Response Generation (LLM)**

**API**: Perplexity "sonar" model

**Request Structure**:
```json
{
  "model": "sonar",
  "messages": [
    {
      "role": "system",
      "content": "You are an Oracle JET expert assistant..."
    },
    {
      "role": "user",
      "content": "Based on this documentation:\n\n[CONTEXT]\n\nAnswer: [QUESTION]"
    }
  ],
  "max_tokens": 1024,
  "temperature": 0.7
}
```

**Parameters**:
- `temperature`: 0.7 (balanced creativity vs. consistency)
- `max_tokens`: 1024 (reasonable response length)
- `model`: "sonar" (Perplexity's primary model)

---

## Implementation Details

### **File Structure**

```
APICallsExamples/RAG/
├── rag-server.js              # Main server with RAG logic
├── index.html                 # Web UI
├── PINECONE_SETUP.md         # Pinecone configuration
├── RAG_README.md             # Documentation
└── START_SERVER.md           # Quick start guide
```

### **Key Classes & Methods**

#### **PineconeRAG Class**

```javascript
class PineconeRAG {
  // Initialization
  async initializePinecone()    // Connect to Pinecone
  async extractPdfText()        // Extract PDF text
  chunkText(text)              // Split into chunks
  
  // Embedding
  async getEmbedding(text)     // Get embedding from API
  getKeywordEmbedding(text)    // Fallback keyword embedding
  
  // Retrieval
  async searchChunks(query, topK=5)  // Vector search
  
  // Generation
  async answerQuestion(question)     // Full RAG pipeline
  
  // Lifecycle
  async initialize()           // Setup everything
}
```

### **State Management**

```javascript
let rag = null;                    // Current RAG instance
let initError = null;              // Initialization errors
let isInitializing = false;        // Prevents duplicate init
```

### **Async Initialization Pattern**

```javascript
async function initRAG() {
  if (isInitializing || rag) return;  // Prevent race conditions
  isInitializing = true;
  
  try {
    rag = new PineconeRAG();
    await rag.initialize();          // Full setup
    console.log("✅ Ready!");
  } catch (error) {
    initError = error.message;
    rag = null;                      // Reset on failure
  }
  
  isInitializing = false;
}

// Called when server starts
app.listen(PORT, async () => {
  await initRAG();
});
```

---

## API Endpoints

### **1. POST `/api/ask`**

**Purpose**: Answer a question about Oracle JET

**Request**:
```bash
curl -X POST http://localhost:3000/api/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What is Oracle JET?"}'
```

**Request Body**:
```json
{
  "question": "What is Oracle JET?"
}
```

**Success Response** (200):
```json
{
  "question": "What is Oracle JET?",
  "answer": "Oracle JET is a modern JavaScript framework...",
  "success": true
}
```

**Error Responses**:
- 400: Missing question
- 503: RAG not initialized
- 500: Internal error

---

### **2. GET `/api/health`**

**Purpose**: Check server and RAG status

**Request**:
```bash
curl http://localhost:3000/api/health
```

**Response**:
```json
{
  "status": "ready",
  "initialized": true,
  "error": null
}
```

**Status Values**:
- `ready`: RAG fully initialized and operational
- `initializing`: System startup in progress

---

### **3. GET `/api/examples`**

**Purpose**: Get example questions

**Request**:
```bash
curl http://localhost:3000/api/examples
```

**Response**:
```json
{
  "examples": [
    "What is Oracle JET?",
    "How do I create components?",
    "What are the system requirements?",
    "How do I handle events?",
    "What modules are available?"
  ]
}
```

---

### **4. GET `/`**

**Purpose**: Serve web UI

**Response**: `index.html` with interactive interface

---

## Setup & Deployment

### **Prerequisites**

1. **System Dependencies**
   ```bash
   # macOS
   brew install poppler
   
   # Ubuntu/Debian
   sudo apt-get install poppler-utils
   ```

2. **Node.js** (v16+)
   ```bash
   node --version  # Check installation
   ```

3. **API Keys**
   - Perplexity API key (for embeddings & LLM)
   - Pinecone API key (for vector database)
   - OpenAI API key (optional, for alternative embeddings)

### **Environment Configuration**

Create `.env` file in project root:

```bash
# Perplexity API (Embeddings & LLM)
PERPLEXITY_API_KEY=pplx-xxxxxxxxxxxxx

# Pinecone Vector Database
PINECONE_API_KEY=xxxxxxxxxxxxx

# OpenAI (Optional)
OPENAI_API_KEY=sk-xxxxxxxxxxxxx
```

### **Installation**

```bash
# Navigate to project
cd APICallsExamples/RAG

# Install dependencies
npm install

# Install pdftotext (if not already installed)
# macOS
brew install poppler
# Ubuntu
sudo apt-get install poppler-utils
```

### **Pinecone Setup**

```bash
# Create index using the Node.js script
node create-pinecone-index.js

# Or manually via CLI/Console:
# Index name: rag-oracle-jet
# Dimension: 1536
# Metric: cosine
# Cloud: AWS, Region: us-east-1
```

### **Running the Server**

```bash
# Start server
npm start
# or
node rag-server.js

# Server will:
# 1. Extract PDF (855 KB)
# 2. Create 1,902 chunks
# 3. Generate embeddings
# 4. Upload to Pinecone
# 5. Start HTTP server on port 3000
```

### **Access the Application**

```bash
# Open browser
open http://localhost:3000

# Or
curl http://localhost:3000
```

---

## Performance Metrics

### **Initialization**

| Step | Duration | Details |
|------|----------|---------|
| PDF Extraction | ~2-3s | 855,842 characters |
| Text Chunking | <1s | 1,902 chunks |
| Embedding Generation | ~1-2 min | 1,536 dimensions per chunk |
| Pinecone Upload | ~30s | Batch upload (50 chunks) |
| **Total** | **~2-3 min** | One-time cost |

### **Query Processing**

| Step | Duration | Details |
|------|----------|---------|
| Query Embedding | ~500ms | Single vector generation |
| Pinecone Search | ~50-100ms | KNN search in 1,902 vectors |
| LLM Response | ~2-4s | Token generation with context |
| **Total** | **~3-5s** | Per question |

---

## Security Considerations

1. **API Key Management**
   - Never commit `.env` files
   - Rotate keys periodically
   - Use environment variables only

2. **Input Validation**
   - Question length limit (implicit)
   - Sanitize API key strings
   - Error messages don't leak sensitive info

3. **Rate Limiting**
   - Not currently implemented
   - Consider adding per-IP limits

4. **CORS**
   - Static files only
   - No cross-origin restrictions

---

## Troubleshooting

### **Issue: "Cannot find module 'pdftotext'"**
**Solution**: Install poppler via `brew install poppler`

### **Issue: "Perplexity embedding failed"**
**Solution**: Server falls back to keyword embedding automatically

### **Issue: Port 3000 already in use**
**Solution**: 
```bash
# Kill existing process
lsof -ti:3000 | xargs kill -9

# Or use different port
PORT=3001 node rag-server.js
```

### **Issue: "Pinecone connection failed"**
**Solution**: Verify PINECONE_API_KEY in `.env`

---

## Future Enhancements

1. **Multiple PDFs**: Support for multiple documents
2. **Caching**: Store embeddings locally to speed up reload
3. **Rate Limiting**: Protect against abuse
4. **Analytics**: Track questions and answers
5. **User Feedback**: Store ratings for answer quality
6. **Alternative Models**: Support different LLMs
7. **Streaming**: Real-time response streaming
8. **Authentication**: User management and API keys
9. **Batch Processing**: Process questions in bulk
10. **Custom Prompts**: User-defined system prompts

---

## Conclusion

The Oracle JET RAG system demonstrates a modern approach to document-based question answering, combining:

- **Efficient text processing** (chunking with overlap)
- **Semantic embeddings** (1536-dimensional vectors)
- **Fast retrieval** (Pinecone vector database)
- **Intelligent generation** (Perplexity Sonar LLM)
- **User-friendly interface** (Interactive web UI)

This architecture can be adapted for any documentation or knowledge base, making it a versatile solution for AI-powered assistance systems.

---

**Document Version**: 1.0  
**Last Updated**: January 11, 2026  
**Status**: Production Ready ✓

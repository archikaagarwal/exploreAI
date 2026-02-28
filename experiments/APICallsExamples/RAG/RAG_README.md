# Oracle JET PDF RAG Agent (Perplexity Edition)

A Retrieval-Augmented Generation (RAG) agent that reads and answers questions from the Oracle JET documentation PDF using **Perplexity API**.

## Features

- 📄 Extracts text from PDF documents
- 🔤 Chunks text intelligently with overlap for better context
- 🧠 Creates embeddings using Perplexity's embedding API
- 🔍 Retrieves relevant chunks using cosine similarity
- 🤖 Generates accurate answers using Perplexity's Sonar model with retrieved context
- 💾 Caches embeddings for faster subsequent runs
- 💬 Interactive question-answering interface

## Setup

### 1. Install System Dependencies

First, install `poppler` (includes `pdftotext` for PDF text extraction):

**macOS:**
```bash
brew install poppler
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install poppler-utils
```

**Windows (using Chocolatey):**
```bash
choco install poppler
```

### 2. Set Environment Variables

Create or update your `.env` file with your Perplexity API key:

```bash
PERPLEXITY_API_KEY=pplx-your-api-key-here
```

Get your API key from: https://www.perplexity.ai/api/

## Usage

### Interactive Mode (Recommended)

For interactive question-answering:

```bash
node rag-interactive.js
```

This opens an interactive prompt where you can ask questions about the Oracle JET documentation:

```
✅ RAG Agent ready! Type your questions below.
Type 'exit' to quit.

❓ Your question: What is Oracle JET?
```

### Batch Mode

To run predefined example questions:

```bash
node rag-pdf-agent.js
```

This will:
1. Extract text from the PDF (first run only)
2. Create embeddings (first run only)
3. Cache the data in `rag-data.json`
4. Answer three example questions about Oracle JET

### Validate Setup

Check if all prerequisites are met:

```bash
node check-prerequisites.js
```

## How It Works

### 1. **Text Extraction**
   - Uses `pdftotext` command to extract plain text from the PDF
   - Removes formatting while preserving content structure

### 2. **Text Chunking**
   - Splits text into overlapping chunks (1000 characters with 200-character overlap)
   - Overlap ensures context isn't lost at chunk boundaries
   - Improves retrieval accuracy

### 3. **Embedding Creation**
   - Uses Perplexity's embedding API (`text-embedding-3-small` model)
   - Creates semantic vectors for each chunk
   - Processes in batches of 50 for efficiency

### 4. **Retrieval**
   - Embeds the user's question
   - Calculates cosine similarity with all chunk embeddings
   - Retrieves top 5 most relevant chunks

### 5. **Answer Generation**
   - Constructs a prompt with the question and retrieved chunks
   - Uses Perplexity's Sonar model to generate a contextual answer
   - Answers are grounded in the PDF content

## Files

- `rag-pdf-agent.js` - Main RAG agent class and batch processor
- `rag-interactive.js` - Interactive CLI for asking questions
- `rag-examples.js` - Examples of using the agent programmatically
- `check-prerequisites.js` - System requirements validator
- `rag-data.json` - Cached embeddings and chunks (auto-generated)

## Performance Notes

- **First Run**: ~5-10 minutes (depends on PDF size and API rate limits)
- **Subsequent Runs**: Loads from cache in seconds
- **Embedding Cost**: Uses Perplexity's embedding API (low cost)
- **Answer Generation**: Uses Perplexity's Sonar model (pay-per-query)

## Customization

### Adjust Chunk Size

Edit in `rag-pdf-agent.js`:
```javascript
const CHUNK_SIZE = 500;  // Increase for longer context windows
const OVERLAP = 50;      // Increase for more overlap between chunks
```

### Change Number of Retrieved Chunks

In `retrieveRelevantChunks()` method, modify the `topK` parameter:
```javascript
const relevantChunks = await this.retrieveRelevantChunks(question, 10); // Get 10 chunks instead of 5
```

### Use Different PDF

Update the PDF path in `rag-pdf-agent.js`:
```javascript
const PDF_PATH = "/path/to/your/document.pdf";
```

## Troubleshooting

### Error: `pdftotext not found`
Install poppler as described in Setup section.

### Error: `PERPLEXITY_API_KEY not found`
Ensure your `.env` file contains `PERPLEXITY_API_KEY=pplx-...`

### Error: `File not found: rag-data.json`
Delete the file and re-run to regenerate embeddings from scratch.

### Rate Limit Errors
The script processes embeddings in batches. If you hit rate limits:
- Reduce batch size in the code
- Add delays between API calls
- Check your Perplexity API quota

## API Reference

### RAGAgent Class

```javascript
// Initialize
const agent = new RAGAgent();
await agent.initialize();

// Ask questions
const answer = await agent.answerQuestion("Your question?");

// Get raw chunks
const chunks = await agent.retrieveRelevantChunks(query, topK);

// Save/Load cache
await agent.saveToFile("custom-name.json");
await agent.loadFromFile("custom-name.json");

// Access internals
agent.chunks      // Array of text chunks
agent.embeddings  // Array of embedding vectors
agent.initialized // Boolean flag
```

## Future Enhancements

- [ ] Support multiple PDFs
- [ ] Add vector database (e.g., Pinecone, Weaviate)
- [ ] Implement citation tracking (show which chunk answered the question)
- [ ] Add conversation memory for follow-up questions
- [ ] Support different embedding models
- [ ] Web UI interface
- [ ] Export conversation history

## License

MIT

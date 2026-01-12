# DocChat AI - FastAPI Backend

FastAPI backend server for the DocChat AI document intelligence platform. Provides REST API endpoints for authentication, document management, and RAG-based chat.

## Features

- **Authentication**: Simple username/password login
- **Document Upload**: PDF upload with text extraction and chunking
- **Vector Storage**: ChromaDB for persistent vector embeddings
- **RAG Chat**: Retrieval-Augmented Generation using OpenAI

## Tech Stack

- **FastAPI** - Modern Python web framework
- **ChromaDB** - Vector database for embeddings
- **PyPDF2** - PDF text extraction
- **OpenAI SDK** - Embeddings and chat completions
- **Pydantic** - Data validation

## Prerequisites

- Python 3.10+
- OpenAI API Key

## Installation

### 1. Create Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python -m venv venv
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment

Create a `.env` file in the backend directory:

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### 4. Run the Server

```bash
# Development with auto-reload
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Or simply
python main.py
```

The API will be available at http://localhost:8000

## API Documentation

Once running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Authentication

#### POST `/auth/login`
Login with username and password.

**Request Body:**
```json
{
  "username": "admin",
  "password": "password"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "base64-encoded-token",
  "username": "admin"
}
```

**Demo Credentials:**
- `admin` / `password`
- `demo` / `demo123`

---

### Documents

#### GET `/documents/stats`
Get document statistics.

**Response:**
```json
{
  "stats": {
    "total_docs": 5,
    "total_pages": 120,
    "total_chunks": 85,
    "last_upload": "2026-01-12"
  }
}
```

#### GET `/documents/list/{user_id}`
Get all documents for a user.

**Response:**
```json
{
  "documents": [
    {
      "id": "uuid",
      "name": "document.pdf",
      "pages": 24,
      "upload_date": "2026-01-12",
      "user_id": "admin",
      "chunks": 17
    }
  ]
}
```

#### POST `/documents/upload`
Upload and process a PDF document.

**Request:** `multipart/form-data`
- `file`: PDF file
- `user_id`: User ID string

**Response:**
```json
{
  "success": true,
  "message": "Successfully processed document.pdf (24 pages, 17 chunks)",
  "document": {
    "id": "uuid",
    "name": "document.pdf",
    "pages": 24,
    "upload_date": "2026-01-12",
    "user_id": "admin",
    "chunks": 17
  }
}
```

#### DELETE `/documents/{doc_id}`
Delete a document and its vectors.

**Response:**
```json
{
  "success": true,
  "message": "Document deleted"
}
```

---

### Chat

#### POST `/chat/`
Chat with a document using RAG.

**Request Body:**
```json
{
  "doc_id": "document-uuid",
  "query": "What is the main topic?",
  "history": [
    {"role": "user", "content": "Previous question"},
    {"role": "assistant", "content": "Previous answer"}
  ]
}
```

**Response:**
```json
{
  "success": true,
  "message": "The main topic is... (from page 5)",
  "sources": [
    {
      "page": 5,
      "snippet": "Relevant text from the document..."
    }
  ]
}
```

## Project Structure

```
backend/
├── main.py                 # FastAPI entry point
├── requirements.txt        # Python dependencies
├── .env                    # Environment variables (create this)
├── .env.example            # Example env file
├── data.json               # Document metadata store
├── uploads/                # Uploaded PDF files
├── chroma_data/            # ChromaDB persistence
└── app/
    ├── __init__.py
    ├── config.py           # Configuration settings
    ├── models.py           # Pydantic models
    ├── data_store.py       # JSON data operations
    ├── routers/
    │   ├── __init__.py
    │   ├── auth.py         # Authentication endpoints
    │   ├── documents.py    # Document endpoints
    │   └── chat.py         # Chat endpoints
    └── services/
        ├── __init__.py
        ├── pdf_service.py      # PDF text extraction
        ├── openai_service.py   # OpenAI API integration
        └── vector_store.py     # ChromaDB operations
```

## Configuration

Edit `app/config.py` to customize:

```python
class Settings:
    openai_api_key: str          # From .env
    upload_dir: str = "uploads"  # PDF storage
    chroma_dir: str = "chroma_data"  # Vector DB
    data_file: str = "data.json"     # Metadata

    # Model settings
    embedding_model: str = "text-embedding-3-small"
    chat_model: str = "gpt-4o"

    # Chunking settings
    chunk_size: int = 2000       # Characters per chunk
    chunk_overlap: int = 200     # Overlap between chunks
```

## RAG Pipeline

### Document Processing
1. **Extract**: PyPDF2 extracts text from PDF
2. **Chunk**: Text split into ~2000 char chunks with 200 char overlap
3. **Embed**: OpenAI `text-embedding-3-small` generates vectors
4. **Store**: ChromaDB stores vectors with page metadata

### Query Processing
1. **Embed Query**: Generate embedding for user question
2. **Retrieve**: Find top-3 similar chunks via cosine similarity
3. **Generate**: GPT-4o generates answer using retrieved context
4. **Cite**: Return answer with page number citations

## Data Storage

### data.json
Stores document metadata:
```json
{
  "docs": [...],
  "stats": {
    "total_docs": 0,
    "total_pages": 0,
    "total_chunks": 0,
    "last_upload": null
  }
}
```

### ChromaDB
- Persistent storage in `chroma_data/`
- One collection per document: `doc_{uuid}`
- Stores embeddings + metadata (page, text snippet)

### Uploads
- PDFs stored in `uploads/`
- Named: `{doc_id}_{original_name}.pdf`

## Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description"
}
```

Common errors:
- `OPENAI_API_KEY is not set` - Missing API key in .env
- `Only PDF files are supported` - Wrong file type
- `Could not extract text from PDF` - Image-based PDF
- `Document not found` - Invalid doc_id

## Development

### Run with Auto-reload
```bash
python -m uvicorn main:app --reload
```

### Run Tests (if added)
```bash
pytest
```

### Check API Schema
```bash
curl http://localhost:8000/openapi.json
```

## CORS Configuration

The backend allows requests from:
- `http://localhost:3000`
- `http://127.0.0.1:3000`

To add more origins, edit `main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "your-domain.com"],
    ...
)
```

## Dependencies

```
fastapi==0.109.0
uvicorn[standard]==0.27.0
python-multipart==0.0.6
pydantic==2.5.3
pydantic-settings==2.1.0
openai==1.12.0
chromadb==0.4.22
pypdf2==3.0.1
python-dotenv==1.0.0
```

## License

MIT

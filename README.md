# DocChat AI - Document Intelligence Platform

A document AI chatbot MVP with Next.js 15 frontend and FastAPI backend. Upload PDF documents and chat with them using RAG (Retrieval-Augmented Generation) powered by OpenAI.

## Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Next.js 15    │────▶│    FastAPI      │────▶│    ChromaDB     │
│   Frontend      │     │    Backend      │     │  Vector Store   │
│   (Port 3000)   │     │   (Port 8000)   │     │   (Embedded)    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌─────────────────┐
                        │   OpenAI API    │
                        │ GPT-4o + Embed  │
                        └─────────────────┘
```

## Features

- **User Authentication**: Simple local login with username/password
- **Document Dashboard**: View statistics and manage uploaded documents
- **PDF Upload**: Upload PDF documents with automatic text extraction
- **RAG-based Chat**: Ask questions about your documents using AI
- **ChromaDB Vector Store**: Persistent local vector storage

## Tech Stack

### Frontend (Next.js)
- Next.js 15 (App Router, TypeScript)
- Tailwind CSS
- React 19

### Backend (FastAPI)
- FastAPI with Python 3.10+
- ChromaDB for vector storage
- PyPDF2 for PDF processing
- OpenAI SDK for embeddings and chat

## Prerequisites

- Node.js 18+
- Python 3.10+
- OpenAI API Key

## Quick Start

### 1. Clone and Setup

```bash
cd "Car MVP"
```

### 2. Setup Backend (Terminal 1)

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file with your OpenAI API key
echo OPENAI_API_KEY=sk-your-key-here > .env

# Run the backend server
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The backend API will be available at http://localhost:8000
- API Documentation: http://localhost:8000/docs

### 3. Setup Frontend (Terminal 2)

```bash
# From project root
npm install

# Run the frontend
npm run dev
```

The frontend will be available at http://localhost:3000

### 4. Use the App

1. Open http://localhost:3000
2. Login with demo credentials:
   - Username: `admin` | Password: `password`
   - Username: `demo` | Password: `demo123`
3. Upload a PDF document
4. Click "Chat with Doc" to ask questions

## Project Structure

```
Car MVP/
├── app/                      # Next.js App Router
│   ├── login/page.tsx        # Login page
│   ├── dashboard/page.tsx    # Dashboard page
│   ├── chat/page.tsx         # Chat interface
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home (redirect)
├── contexts/
│   └── AuthContext.tsx       # Auth state management
├── lib/
│   └── api.ts                # API client for FastAPI
├── backend/                  # FastAPI Backend
│   ├── main.py               # FastAPI entry point
│   ├── requirements.txt      # Python dependencies
│   ├── app/
│   │   ├── config.py         # Configuration
│   │   ├── models.py         # Pydantic models
│   │   ├── data_store.py     # JSON data operations
│   │   ├── routers/
│   │   │   ├── auth.py       # Auth endpoints
│   │   │   ├── documents.py  # Document endpoints
│   │   │   └── chat.py       # Chat endpoints
│   │   └── services/
│   │       ├── pdf_service.py      # PDF processing
│   │       ├── openai_service.py   # OpenAI integration
│   │       └── vector_store.py     # ChromaDB operations
│   ├── uploads/              # Uploaded PDFs
│   ├── chroma_data/          # ChromaDB persistence
│   └── data.json             # Document metadata
└── package.json
```

## API Endpoints

### Authentication
- `POST /auth/login` - Login with username/password

### Documents
- `GET /documents/stats` - Get document statistics
- `GET /documents/list/{user_id}` - List user documents
- `POST /documents/upload` - Upload and process PDF
- `DELETE /documents/{doc_id}` - Delete document

### Chat
- `POST /chat/` - Chat with document using RAG

## RAG Flow

1. **Document Upload**:
   - Extract text from PDF using PyPDF2
   - Split text into ~2000 character chunks with overlap
   - Generate embeddings using OpenAI text-embedding-3-small
   - Store in ChromaDB with page metadata

2. **Query Processing**:
   - Generate embedding for user query
   - Find top-3 similar chunks via cosine similarity
   - Build context prompt with retrieved chunks
   - Send to GPT-4o for response generation
   - Return answer with page citations

## Configuration

### Backend Environment Variables (.env)

```env
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### Frontend Environment Variables (.env.local)

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Model Settings (backend/app/config.py)

```python
embedding_model = "text-embedding-3-small"
chat_model = "gpt-4o"
chunk_size = 2000
chunk_overlap = 200
```

## Troubleshooting

### Backend won't start
- Make sure Python 3.10+ is installed
- Activate the virtual environment
- Check OPENAI_API_KEY is set in .env

### Frontend can't connect to backend
- Ensure backend is running on port 8000
- Check CORS settings if using different ports
- Verify no firewall blocking

### PDF extraction fails
- The PDF might be image-based (scanned)
- Try a text-based PDF

### Slow responses
- Large PDFs take time to process
- Embedding generation is the bottleneck on upload
- Chat queries depend on OpenAI API latency

## Development

### Run Backend with Auto-reload
```bash
cd backend
python -m uvicorn main:app --reload
```

### Run Frontend with Hot Reload
```bash
npm run dev
```

### Build Frontend for Production
```bash
npm run build
npm start
```

## Demo Credentials

| Username | Password |
|----------|----------|
| admin    | password |
| demo     | demo123  |

## License

MIT

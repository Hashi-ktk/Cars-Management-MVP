import os
import uuid
from datetime import date
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from ..models import Document, DocumentResponse, DocumentListResponse, StatsResponse
from ..data_store import get_stats, get_documents, add_document, get_document_by_id, delete_document
from ..config import settings

# Check if mock mode is enabled
MOCK_MODE = settings.mock_mode

router = APIRouter(prefix="/documents", tags=["Documents"])

# Ensure upload directory exists
os.makedirs(settings.upload_dir, exist_ok=True)

@router.get("/stats", response_model=StatsResponse)
async def get_document_stats():
    """Get document statistics"""
    stats = get_stats()
    return StatsResponse(stats=stats)

@router.get("/list/{user_id}", response_model=DocumentListResponse)
async def list_documents(user_id: str):
    """Get all documents for a user"""
    docs = get_documents(user_id)
    return DocumentListResponse(documents=docs)

@router.get("/{doc_id}")
async def get_document(doc_id: str):
    """Get a specific document"""
    doc = get_document_by_id(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"document": doc}

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    user_id: str = Form(...)
):
    """Upload and process a PDF document"""
    # Validate file type
    if not file.filename.lower().endswith('.pdf'):
        return DocumentResponse(
            success=False,
            message="Only PDF files are supported"
        )

    try:
        # Read file content
        content = await file.read()

        if len(content) == 0:
            return DocumentResponse(
                success=False,
                message="Empty file uploaded"
            )

        # Generate document ID
        doc_id = str(uuid.uuid4())

        # Mock mode - skip actual PDF processing
        if MOCK_MODE:
            import random
            page_count = random.randint(5, 50)
            chunk_count = page_count * 3

            doc = Document(
                id=doc_id,
                name=file.filename,
                pages=page_count,
                upload_date=date.today().isoformat(),
                user_id=user_id,
                chunks=chunk_count
            )

            add_document(doc)

            return DocumentResponse(
                success=True,
                message=f"Successfully processed {file.filename} ({page_count} pages, {chunk_count} chunks)",
                document=doc
            )

        # Real mode - process PDF with OpenAI and vector store
        from ..services.pdf_service import extract_text_from_pdf, chunk_text
        from ..services.vector_store import store_chunks

        # Save file to uploads directory
        file_path = os.path.join(settings.upload_dir, f"{doc_id}_{file.filename}")
        with open(file_path, "wb") as f:
            f.write(content)

        # Extract text from PDF
        text, page_count = extract_text_from_pdf(content)

        if not text.strip():
            return DocumentResponse(
                success=False,
                message="Could not extract text from PDF. The file might be image-based."
            )

        # Chunk the text
        chunks = chunk_text(text, page_count)

        if len(chunks) == 0:
            return DocumentResponse(
                success=False,
                message="No text chunks could be created from the document"
            )

        # Store chunks in vector database
        store_chunks(doc_id, chunks)

        # Create document record
        doc = Document(
            id=doc_id,
            name=file.filename,
            pages=page_count,
            upload_date=date.today().isoformat(),
            user_id=user_id,
            chunks=len(chunks)
        )

        # Save to data store
        add_document(doc)

        return DocumentResponse(
            success=True,
            message=f"Successfully processed {file.filename} ({page_count} pages, {len(chunks)} chunks)",
            document=doc
        )

    except Exception as e:
        return DocumentResponse(
            success=False,
            message=f"Error processing file: {str(e)}"
        )

@router.delete("/{doc_id}")
async def remove_document(doc_id: str):
    """Delete a document"""
    # Delete from vector store (only in real mode)
    if not MOCK_MODE:
        from ..services.vector_store import delete_collection
        delete_collection(doc_id)

    # Delete from data store
    success = delete_document(doc_id)

    if success:
        return {"success": True, "message": "Document deleted"}
    return {"success": False, "message": "Document not found"}

from fastapi import APIRouter, HTTPException
from ..models import ChatRequest, ChatResponse, Source
from ..data_store import get_document_by_id
from ..config import settings

# Check if mock mode is enabled
MOCK_MODE = settings.mock_mode

router = APIRouter(prefix="/chat", tags=["Chat"])

# Mock responses for demo purposes
MOCK_RESPONSES = {
    "default": "Based on the document, I found relevant information on pages 12-15. The document discusses key aspects of vehicle maintenance including regular oil changes every 5,000 miles, tire rotation schedules, and brake inspection intervals. Would you like me to elaborate on any specific topic?",
    "maintenance": "According to the Vehicle Maintenance Guide (Page 8), regular maintenance should include: 1) Oil change every 5,000-7,500 miles, 2) Tire rotation every 6,000 miles, 3) Brake inspection every 12,000 miles, and 4) Air filter replacement every 15,000-30,000 miles.",
    "insurance": "The Car Insurance Policy document outlines coverage for collision, comprehensive, and liability. Your current policy includes a $500 deductible for collision coverage and $250 for comprehensive coverage (see Page 3-4).",
    "engine": "The Engine Specifications Manual indicates this vehicle uses a 2.0L turbocharged 4-cylinder engine producing 250 horsepower and 273 lb-ft of torque. Recommended fuel is 91 octane premium (Page 23).",
    "safety": "The Safety Compliance Report confirms the vehicle meets all NHTSA safety standards with a 5-star overall rating. Key safety features include automatic emergency braking, lane departure warning, and blind spot monitoring (Pages 5-7)."
}

def get_mock_response(query: str, doc_name: str) -> tuple[str, list]:
    """Generate mock response based on query keywords"""
    query_lower = query.lower()

    if any(word in query_lower for word in ["maintenance", "service", "oil", "tire"]):
        response = MOCK_RESPONSES["maintenance"]
        pages = [8, 12, 15]
    elif any(word in query_lower for word in ["insurance", "policy", "coverage", "claim"]):
        response = MOCK_RESPONSES["insurance"]
        pages = [3, 4, 6]
    elif any(word in query_lower for word in ["engine", "power", "fuel", "performance"]):
        response = MOCK_RESPONSES["engine"]
        pages = [23, 24, 45]
    elif any(word in query_lower for word in ["safety", "compliance", "rating", "feature"]):
        response = MOCK_RESPONSES["safety"]
        pages = [5, 6, 7]
    else:
        response = MOCK_RESPONSES["default"]
        pages = [12, 13, 15]

    sources = [
        Source(
            page=page,
            snippet=f"Sample content from page {page} of {doc_name}. This section contains relevant information about your query regarding {query[:50]}..."
        )
        for page in pages
    ]

    return response, sources

@router.post("/", response_model=ChatResponse)
async def chat_with_document(request: ChatRequest):
    """Chat with a document using RAG"""
    # Validate document exists
    doc = get_document_by_id(request.doc_id)
    if not doc:
        return ChatResponse(
            success=False,
            message="Document not found"
        )

    # Validate query
    if not request.query.strip():
        return ChatResponse(
            success=False,
            message="Please enter a question"
        )

    # Use mock mode for demo
    if MOCK_MODE:
        response, sources = get_mock_response(request.query, doc.name)
        return ChatResponse(
            success=True,
            message=response,
            sources=sources
        )

    # Real mode - use OpenAI and vector store
    try:
        from ..services.vector_store import query_similar_chunks
        from ..services.openai_service import chat_with_context

        # Query similar chunks from vector store
        similar_chunks = query_similar_chunks(
            request.doc_id,
            request.query,
            top_k=3
        )

        if len(similar_chunks) == 0:
            return ChatResponse(
                success=False,
                message="No relevant content found in the document. Try a different question."
            )

        # Prepare context for LLM
        context = [
            {"page": chunk["page"], "text": chunk["text"]}
            for chunk in similar_chunks
        ]

        # Prepare chat history
        history = [
            {"role": msg.role, "content": msg.content}
            for msg in request.history
        ]

        # Generate response
        response = chat_with_context(
            request.query,
            context,
            history
        )

        # Prepare sources
        sources = [
            Source(
                page=chunk["page"],
                snippet=chunk["text"][:200] + "..." if len(chunk["text"]) > 200 else chunk["text"]
            )
            for chunk in similar_chunks
        ]

        return ChatResponse(
            success=True,
            message=response,
            sources=sources
        )

    except Exception as e:
        return ChatResponse(
            success=False,
            message=f"Error generating response: {str(e)}"
        )

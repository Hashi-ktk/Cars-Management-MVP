import os
os.environ["ANONYMIZED_TELEMETRY"] = "False"

import chromadb
from chromadb.config import Settings as ChromaSettings
from typing import List, Optional
from ..config import settings
from .openai_service import generate_embedding, generate_embeddings

# Initialize ChromaDB client with persistent storage
_client = None

def get_chroma_client():
    """Get or create ChromaDB client"""
    global _client
    if _client is None:
        _client = chromadb.PersistentClient(
            path=settings.chroma_dir,
            settings=ChromaSettings(
                anonymized_telemetry=False
            )
        )
    return _client

def get_collection(doc_id: str):
    """Get or create a collection for a document"""
    client = get_chroma_client()
    collection_name = f"doc_{doc_id.replace('-', '_')}"
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )

def store_chunks(doc_id: str, chunks: List[dict]) -> None:
    """
    Store document chunks with embeddings
    chunks: list of {"id": str, "text": str, "page": int}
    """
    collection = get_collection(doc_id)

    # Generate embeddings
    texts = [c["text"] for c in chunks]
    embeddings = generate_embeddings(texts)

    # Add to collection
    collection.add(
        ids=[c["id"] for c in chunks],
        embeddings=embeddings,
        metadatas=[{
            "doc_id": doc_id,
            "page": c["page"],
            "text": c["text"][:1000]  # Store truncated text for retrieval
        } for c in chunks],
        documents=texts
    )

def query_similar_chunks(
    doc_id: str,
    query: str,
    top_k: int = 3
) -> List[dict]:
    """
    Query similar chunks from a document
    Returns: list of {"page": int, "text": str, "score": float}
    """
    collection = get_collection(doc_id)

    # Check if collection has documents
    if collection.count() == 0:
        return []

    # Generate query embedding
    query_embedding = generate_embedding(query)

    # Query collection
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k
    )

    # Format results
    if not results["metadatas"] or not results["metadatas"][0]:
        return []

    formatted = []
    for i, meta in enumerate(results["metadatas"][0]):
        formatted.append({
            "page": meta.get("page", 0),
            "text": meta.get("text", results["documents"][0][i] if results["documents"] else ""),
            "score": results["distances"][0][i] if results["distances"] else 0
        })

    return formatted

def delete_collection(doc_id: str) -> None:
    """Delete a document's collection"""
    client = get_chroma_client()
    collection_name = f"doc_{doc_id.replace('-', '_')}"
    try:
        client.delete_collection(collection_name)
    except Exception:
        pass  # Collection might not exist

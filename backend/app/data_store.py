import json
import os
from typing import List, Optional
from .models import Document, Stats
from .config import settings

DATA_FILE = settings.data_file

def _read_data() -> dict:
    """Read data from JSON file"""
    if not os.path.exists(DATA_FILE):
        return {
            "docs": [],
            "stats": {
                "total_docs": 0,
                "total_pages": 0,
                "total_chunks": 0,
                "last_upload": None
            }
        }
    try:
        with open(DATA_FILE, 'r') as f:
            return json.load(f)
    except Exception:
        return {
            "docs": [],
            "stats": {
                "total_docs": 0,
                "total_pages": 0,
                "total_chunks": 0,
                "last_upload": None
            }
        }

def _write_data(data: dict) -> None:
    """Write data to JSON file"""
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

def get_stats() -> Stats:
    """Get current stats"""
    data = _read_data()
    return Stats(**data["stats"])

def get_documents(user_id: str) -> List[Document]:
    """Get documents for a user"""
    data = _read_data()
    docs = [Document(**doc) for doc in data["docs"] if doc["user_id"] == user_id]
    return docs

def get_all_documents() -> List[Document]:
    """Get all documents"""
    data = _read_data()
    return [Document(**doc) for doc in data["docs"]]

def get_document_by_id(doc_id: str) -> Optional[Document]:
    """Get a specific document by ID"""
    data = _read_data()
    for doc in data["docs"]:
        if doc["id"] == doc_id:
            return Document(**doc)
    return None

def add_document(doc: Document) -> None:
    """Add a new document"""
    data = _read_data()
    data["docs"].append(doc.model_dump())

    # Update stats
    data["stats"]["total_docs"] = len(data["docs"])
    data["stats"]["total_pages"] = sum(d["pages"] for d in data["docs"])
    data["stats"]["total_chunks"] = sum(d["chunks"] for d in data["docs"])
    data["stats"]["last_upload"] = doc.upload_date

    _write_data(data)

def delete_document(doc_id: str) -> bool:
    """Delete a document"""
    data = _read_data()
    original_length = len(data["docs"])
    data["docs"] = [d for d in data["docs"] if d["id"] != doc_id]

    if len(data["docs"]) < original_length:
        # Update stats
        data["stats"]["total_docs"] = len(data["docs"])
        data["stats"]["total_pages"] = sum(d["pages"] for d in data["docs"])
        data["stats"]["total_chunks"] = sum(d["chunks"] for d in data["docs"])
        _write_data(data)
        return True
    return False

import uuid
from typing import List, Tuple
from PyPDF2 import PdfReader
from io import BytesIO
from ..config import settings

def extract_text_from_pdf(pdf_bytes: bytes) -> Tuple[str, int]:
    """
    Extract text from PDF bytes
    Returns: (full_text, page_count)
    """
    reader = PdfReader(BytesIO(pdf_bytes))
    page_count = len(reader.pages)

    full_text = ""
    for page in reader.pages:
        text = page.extract_text()
        if text:
            full_text += text + "\n\n"

    return full_text.strip(), page_count

def chunk_text(text: str, page_count: int) -> List[dict]:
    """
    Split text into chunks with metadata
    Returns list of chunks with id, text, and estimated page number
    """
    chunks = []
    chunk_size = settings.chunk_size
    overlap = settings.chunk_overlap

    if not text:
        return chunks

    # Estimate characters per page for page assignment
    chars_per_page = len(text) / page_count if page_count > 0 else len(text)

    start = 0
    while start < len(text):
        end = start + chunk_size

        # Try to break at sentence boundary
        if end < len(text):
            # Look for sentence end
            last_period = text.rfind('.', start + chunk_size // 2, end)
            last_newline = text.rfind('\n', start + chunk_size // 2, end)
            break_point = max(last_period, last_newline)

            if break_point > start:
                end = break_point + 1

        chunk_text = text[start:end].strip()

        if chunk_text:
            # Estimate page number based on position
            mid_position = (start + end) / 2
            estimated_page = int(mid_position / chars_per_page) + 1
            estimated_page = min(estimated_page, page_count)

            chunks.append({
                "id": str(uuid.uuid4()),
                "text": chunk_text,
                "page": estimated_page
            })

        start = end - overlap
        if start >= len(text) - overlap:
            break

    return chunks

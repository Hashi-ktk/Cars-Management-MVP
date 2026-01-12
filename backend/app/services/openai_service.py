from openai import OpenAI
from typing import List
from ..config import settings

_client = None

def get_client() -> OpenAI:
    """Get or create OpenAI client"""
    global _client
    if _client is None:
        if not settings.openai_api_key:
            raise ValueError("OPENAI_API_KEY is not set")
        _client = OpenAI(api_key=settings.openai_api_key)
    return _client

def generate_embedding(text: str) -> List[float]:
    """Generate embedding for a single text"""
    client = get_client()
    response = client.embeddings.create(
        model=settings.embedding_model,
        input=text
    )
    return response.data[0].embedding

def generate_embeddings(texts: List[str]) -> List[List[float]]:
    """Generate embeddings for multiple texts"""
    client = get_client()
    response = client.embeddings.create(
        model=settings.embedding_model,
        input=texts
    )
    return [item.embedding for item in response.data]

def chat_with_context(
    query: str,
    context: List[dict],
    history: List[dict]
) -> str:
    """
    Generate chat response with document context
    context: list of {"page": int, "text": str}
    history: list of {"role": str, "content": str}
    """
    client = get_client()

    # Build context string
    context_str = "\n\n".join([
        f"[Page {c['page']}]: {c['text']}"
        for c in context
    ])

    system_prompt = f"""You are a helpful document assistant. Answer questions based on the provided document context.
When answering, cite the page numbers where you found the information.
If the answer is not in the context, say so clearly.

Document Context:
{context_str}"""

    messages = [
        {"role": "system", "content": system_prompt}
    ]

    # Add history
    for msg in history:
        messages.append({
            "role": msg["role"],
            "content": msg["content"]
        })

    # Add current query
    messages.append({"role": "user", "content": query})

    response = client.chat.completions.create(
        model=settings.chat_model,
        messages=messages,
        temperature=0.7,
        max_tokens=1000
    )

    return response.choices[0].message.content or "No response generated."

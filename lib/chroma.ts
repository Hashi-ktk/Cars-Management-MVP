// ChromaDB integration with local fallback
// When ChromaDB server is not running, falls back to local JSON storage

import { storeChunksLocal, querySimilarChunksLocal } from './vectorstore';

// Check if ChromaDB is available
let chromaAvailable: boolean | null = null;

async function isChromaAvailable(): Promise<boolean> {
  if (chromaAvailable !== null) return chromaAvailable;

  try {
    const { ChromaClient } = await import('chromadb');
    const client = new ChromaClient({ path: 'http://localhost:8000' });
    await client.heartbeat();
    chromaAvailable = true;
    console.log('ChromaDB server available');
    return true;
  } catch {
    chromaAvailable = false;
    console.log('ChromaDB server not available, using local vector store');
    return false;
  }
}

// Store chunks with embeddings
export async function storeChunks(
  docId: string,
  chunks: { id: string; text: string; page: number }[]
): Promise<void> {
  const useChroma = await isChromaAvailable();

  if (useChroma) {
    // Use ChromaDB
    const { ChromaClient } = await import('chromadb');
    const { generateEmbeddings } = await import('./openai');

    const client = new ChromaClient({ path: 'http://localhost:8000' });
    const collectionName = `doc_${docId.replace(/-/g, '_')}`;
    const collection = await client.getOrCreateCollection({
      name: collectionName,
      metadata: { 'hnsw:space': 'cosine' },
    });

    const texts = chunks.map((c) => c.text);
    const embeddings = await generateEmbeddings(texts);

    await collection.add({
      ids: chunks.map((c) => c.id),
      embeddings: embeddings,
      metadatas: chunks.map((c) => ({
        doc_id: docId,
        page: c.page,
        text: c.text.substring(0, 1000),
      })),
      documents: texts,
    });
  } else {
    // Use local fallback
    await storeChunksLocal(docId, chunks);
  }
}

// Query similar chunks
export async function querySimilarChunks(
  docId: string,
  query: string,
  topK: number = 3
): Promise<{ page: number; text: string; score: number }[]> {
  const useChroma = await isChromaAvailable();

  if (useChroma) {
    // Use ChromaDB
    const { ChromaClient } = await import('chromadb');
    const { generateEmbedding } = await import('./openai');

    const client = new ChromaClient({ path: 'http://localhost:8000' });
    const collectionName = `doc_${docId.replace(/-/g, '_')}`;

    try {
      const collection = await client.getCollection({ name: collectionName });
      const queryEmbedding = await generateEmbedding(query);

      const results = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
      });

      if (!results.metadatas?.[0]) return [];

      return results.metadatas[0].map((meta, i) => ({
        page: (meta?.page as number) || 0,
        text: (meta?.text as string) || results.documents?.[0]?.[i] || '',
        score: results.distances?.[0]?.[i] || 0,
      }));
    } catch {
      return [];
    }
  } else {
    // Use local fallback
    return await querySimilarChunksLocal(docId, query, topK);
  }
}

// Delete collection for a document
export async function deleteCollection(docId: string): Promise<void> {
  const useChroma = await isChromaAvailable();

  if (useChroma) {
    const { ChromaClient } = await import('chromadb');
    const client = new ChromaClient({ path: 'http://localhost:8000' });
    const collectionName = `doc_${docId.replace(/-/g, '_')}`;

    try {
      await client.deleteCollection({ name: collectionName });
    } catch {
      // Collection might not exist
    }
  } else {
    const { deleteVectorStore } = await import('./vectorstore');
    deleteVectorStore(docId);
  }
}

// Simple local vector store using JSON file storage
// This is a fallback when ChromaDB server is not available

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { generateEmbedding, generateEmbeddings } from './openai';

const VECTORS_DIR = join(process.cwd(), 'vectors');

interface StoredChunk {
  id: string;
  text: string;
  page: number;
  embedding: number[];
}

interface VectorStore {
  docId: string;
  chunks: StoredChunk[];
}

// Ensure vectors directory exists
function ensureVectorsDir() {
  if (!existsSync(VECTORS_DIR)) {
    mkdirSync(VECTORS_DIR, { recursive: true });
  }
}

// Get vector store file path for a document
function getStorePath(docId: string): string {
  return join(VECTORS_DIR, `${docId}.json`);
}

// Load vector store for a document
function loadVectorStore(docId: string): VectorStore {
  const path = getStorePath(docId);
  if (!existsSync(path)) {
    return { docId, chunks: [] };
  }
  try {
    const content = readFileSync(path, 'utf-8');
    return JSON.parse(content);
  } catch {
    return { docId, chunks: [] };
  }
}

// Save vector store
function saveVectorStore(store: VectorStore): void {
  ensureVectorsDir();
  const path = getStorePath(store.docId);
  writeFileSync(path, JSON.stringify(store), 'utf-8');
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

// Store chunks with embeddings
export async function storeChunksLocal(
  docId: string,
  chunks: { id: string; text: string; page: number }[]
): Promise<void> {
  // Generate embeddings for all chunks
  const texts = chunks.map((c) => c.text);
  const embeddings = await generateEmbeddings(texts);

  // Create stored chunks
  const storedChunks: StoredChunk[] = chunks.map((chunk, i) => ({
    id: chunk.id,
    text: chunk.text,
    page: chunk.page,
    embedding: embeddings[i],
  }));

  // Save to file
  const store: VectorStore = { docId, chunks: storedChunks };
  saveVectorStore(store);
}

// Query similar chunks
export async function querySimilarChunksLocal(
  docId: string,
  query: string,
  topK: number = 3
): Promise<{ page: number; text: string; score: number }[]> {
  // Load store
  const store = loadVectorStore(docId);

  if (store.chunks.length === 0) {
    return [];
  }

  // Generate query embedding
  const queryEmbedding = await generateEmbedding(query);

  // Calculate similarities
  const similarities = store.chunks.map((chunk) => ({
    page: chunk.page,
    text: chunk.text,
    score: cosineSimilarity(queryEmbedding, chunk.embedding),
  }));

  // Sort by similarity (descending) and take top K
  similarities.sort((a, b) => b.score - a.score);
  return similarities.slice(0, topK);
}

// Delete store for a document
export function deleteVectorStore(docId: string): void {
  const path = getStorePath(docId);
  if (existsSync(path)) {
    const { unlinkSync } = require('fs');
    unlinkSync(path);
  }
}

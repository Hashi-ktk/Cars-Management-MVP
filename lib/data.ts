import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { DataStore, Document } from './types';

const DATA_FILE = join(process.cwd(), 'data.json');
const UPLOADS_DIR = join(process.cwd(), 'public', 'uploads');

// Ensure uploads directory exists
export function ensureUploadsDir() {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

// Read data store
export function readData(): DataStore {
  try {
    if (!existsSync(DATA_FILE)) {
      return {
        docs: [],
        stats: {
          totalDocs: 0,
          totalPages: 0,
          totalChunks: 0,
          lastUpload: null,
        },
      };
    }
    const content = readFileSync(DATA_FILE, 'utf-8');
    const data = JSON.parse(content);

    // Migrate old format if needed
    if ('cars' in data) {
      return {
        docs: [],
        stats: {
          totalDocs: 0,
          totalPages: 0,
          totalChunks: 0,
          lastUpload: null,
        },
      };
    }

    return data;
  } catch (error) {
    console.error('Error reading data file:', error);
    return {
      docs: [],
      stats: {
        totalDocs: 0,
        totalPages: 0,
        totalChunks: 0,
        lastUpload: null,
      },
    };
  }
}

// Write data store
export function writeData(data: DataStore): void {
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// Add a document
export function addDocument(doc: Document): void {
  const data = readData();
  data.docs.push(doc);
  data.stats.totalDocs = data.docs.length;
  data.stats.totalPages = data.docs.reduce((sum, d) => sum + d.pages, 0);
  data.stats.totalChunks = data.docs.reduce((sum, d) => sum + d.chunks, 0);
  data.stats.lastUpload = doc.uploadDate;
  writeData(data);
}

// Get documents for a user
export function getDocuments(userId: string): Document[] {
  const data = readData();
  return data.docs.filter((d) => d.userId === userId);
}

// Get stats
export function getStats() {
  const data = readData();
  return data.stats;
}

// Get document by ID
export function getDocumentById(docId: string): Document | undefined {
  const data = readData();
  return data.docs.find((d) => d.id === docId);
}

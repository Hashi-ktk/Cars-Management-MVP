// Document metadata
export interface Document {
  id: string;
  name: string;
  pages: number;
  uploadDate: string;
  userId: string;
  chunks: number;
}

// Data store schema
export interface DataStore {
  docs: Document[];
  stats: {
    totalDocs: number;
    totalPages: number;
    totalChunks: number;
    lastUpload: string | null;
  };
}

// Chat message
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: {
    page: number;
    snippet: string;
  }[];
}

// Chunk for vector storage
export interface DocumentChunk {
  id: string;
  docId: string;
  page: number;
  text: string;
}

// User for simple auth
export interface User {
  username: string;
  password: string;
}

// Session
export interface Session {
  username: string;
  isLoggedIn: boolean;
}

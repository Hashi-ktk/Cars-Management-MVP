'use server';

import { v4 as uuidv4 } from 'uuid';
import { writeFileSync } from 'fs';
import { join } from 'path';
import { validateCredentials, createSessionToken } from '@/lib/auth';
import { readData, addDocument, getDocuments, getStats, ensureUploadsDir, getDocumentById } from '@/lib/data';
import { extractAndChunkPDF } from '@/lib/pdf';
import { storeChunks, querySimilarChunks } from '@/lib/chroma';
import { chatWithContext } from '@/lib/openai';
import type { Document, ChatMessage } from '@/lib/types';

// Login action
export async function loginAction(
  username: string,
  password: string
): Promise<{ success: boolean; message: string; token?: string }> {
  if (!username || !password) {
    return { success: false, message: 'Username and password are required' };
  }

  const isValid = validateCredentials(username, password);

  if (isValid) {
    const token = createSessionToken(username);
    return { success: true, message: 'Login successful', token };
  }

  return { success: false, message: 'Invalid username or password' };
}

// Get dashboard stats
export async function getDashboardStats() {
  return getStats();
}

// Get user documents
export async function getUserDocuments(username: string) {
  return getDocuments(username);
}

// Upload and process PDF
export async function uploadDocument(
  formData: FormData,
  username: string
): Promise<{ success: boolean; message: string; document?: Document }> {
  try {
    const file = formData.get('file') as File;

    if (!file || file.size === 0) {
      return { success: false, message: 'No file uploaded' };
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return { success: false, message: 'Only PDF files are supported' };
    }

    // Ensure uploads directory exists
    ensureUploadsDir();

    // Generate unique document ID
    const docId = uuidv4();
    const buffer = Buffer.from(await file.arrayBuffer());

    // Save file to uploads directory
    const fileName = `${docId}_${file.name}`;
    const filePath = join(process.cwd(), 'public', 'uploads', fileName);
    writeFileSync(filePath, buffer);

    // Extract and chunk PDF
    const { chunks, pageCount } = await extractAndChunkPDF(buffer);

    if (chunks.length === 0) {
      return { success: false, message: 'Could not extract text from PDF' };
    }

    // Store chunks in ChromaDB
    await storeChunks(docId, chunks);

    // Create document metadata
    const document: Document = {
      id: docId,
      name: file.name,
      pages: pageCount,
      uploadDate: new Date().toISOString().split('T')[0],
      userId: username,
      chunks: chunks.length,
    };

    // Save to data.json
    addDocument(document);

    return {
      success: true,
      message: `Successfully processed ${file.name} (${pageCount} pages, ${chunks.length} chunks)`,
      document,
    };
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      message: 'Error processing file: ' + (error instanceof Error ? error.message : 'Unknown error'),
    };
  }
}

// Chat with document using RAG
export async function chatWithDocument(
  docId: string,
  query: string,
  history: { role: 'user' | 'assistant'; content: string }[]
): Promise<{ success: boolean; message: string; sources?: { page: number; snippet: string }[] }> {
  try {
    if (!query.trim()) {
      return { success: false, message: 'Please enter a question' };
    }

    const document = getDocumentById(docId);
    if (!document) {
      return { success: false, message: 'Document not found' };
    }

    // Query similar chunks from ChromaDB
    const similarChunks = await querySimilarChunks(docId, query, 3);

    if (similarChunks.length === 0) {
      return { success: false, message: 'No relevant content found in the document' };
    }

    // Generate response using OpenAI
    const response = await chatWithContext(
      query,
      similarChunks.map((c) => ({ page: c.page, text: c.text })),
      history
    );

    return {
      success: true,
      message: response,
      sources: similarChunks.map((c) => ({
        page: c.page,
        snippet: c.text.substring(0, 200) + '...',
      })),
    };
  } catch (error) {
    console.error('Chat error:', error);
    return {
      success: false,
      message: 'Error generating response: ' + (error instanceof Error ? error.message : 'Unknown error'),
    };
  }
}

// Get all documents (for data.json stats)
export async function getAllStats() {
  const data = readData();
  return {
    docs: data.docs,
    stats: data.stats,
  };
}

import { v4 as uuidv4 } from 'uuid';

// Chunk text into smaller pieces (approximately 500 tokens ~ 2000 chars)
const CHUNK_SIZE = 2000;
const CHUNK_OVERLAP = 200;

export interface TextChunk {
  id: string;
  text: string;
  page: number;
}

// Split text into chunks with overlap
export function chunkText(text: string, page: number): TextChunk[] {
  const chunks: TextChunk[] = [];

  if (text.length <= CHUNK_SIZE) {
    chunks.push({
      id: uuidv4(),
      text: text.trim(),
      page,
    });
    return chunks;
  }

  let start = 0;
  while (start < text.length) {
    let end = start + CHUNK_SIZE;

    // Try to break at sentence boundary
    if (end < text.length) {
      const lastPeriod = text.lastIndexOf('.', end);
      const lastNewline = text.lastIndexOf('\n', end);
      const breakPoint = Math.max(lastPeriod, lastNewline);

      if (breakPoint > start + CHUNK_SIZE / 2) {
        end = breakPoint + 1;
      }
    }

    const chunkText = text.slice(start, end).trim();
    if (chunkText) {
      chunks.push({
        id: uuidv4(),
        text: chunkText,
        page,
      });
    }

    start = end - CHUNK_OVERLAP;
    if (start >= text.length - CHUNK_OVERLAP) break;
  }

  return chunks;
}

// Extract text from PDF buffer and split into page chunks
export async function extractAndChunkPDF(buffer: Buffer): Promise<{
  chunks: TextChunk[];
  pageCount: number;
}> {
  // Dynamic import to avoid issues with server-side rendering
  const pdfParse = require('pdf-parse');

  const data = await pdfParse(buffer, {
    // Custom page render to get text per page
    pagerender: async function (pageData: any) {
      const textContent = await pageData.getTextContent();
      const strings = textContent.items.map((item: any) => item.str);
      return strings.join(' ');
    },
  });

  const fullText = data.text || '';
  const pageCount = data.numpages || 1;

  // If we can get page-by-page text, chunk each page
  // For simplicity, we'll estimate pages by dividing text
  const allChunks: TextChunk[] = [];

  // Simple approach: divide text roughly by page count
  const charsPerPage = Math.ceil(fullText.length / pageCount);

  for (let page = 1; page <= pageCount; page++) {
    const start = (page - 1) * charsPerPage;
    const end = Math.min(page * charsPerPage, fullText.length);
    const pageText = fullText.slice(start, end);

    if (pageText.trim()) {
      const pageChunks = chunkText(pageText, page);
      allChunks.push(...pageChunks);
    }
  }

  return {
    chunks: allChunks,
    pageCount,
  };
}

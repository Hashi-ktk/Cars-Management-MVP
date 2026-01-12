// API client for FastAPI backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

console.log('[API] Using backend URL:', API_BASE_URL);

// Helper function to fetch with timeout
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 30000): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  console.log('[API] Fetching:', url);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    console.log('[API] Response status:', response.status);
    return response;
  } catch (error) {
    console.error('[API] Fetch error for', url, ':', error);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

// Types
export interface LoginResponse {
  success: boolean;
  message: string;
  token?: string;
  username?: string;
}

export interface Document {
  id: string;
  name: string;
  pages: number;
  upload_date: string;
  user_id: string;
  chunks: number;
  // Car sale metadata (extracted from document)
  buyer_name?: string;
  car_make?: string;
  car_model?: string;
  car_year?: number;
  price?: number;
  vin?: string;
}

export interface Stats {
  total_docs: number;
  total_pages: number;
  total_chunks: number;
  last_upload: string | null;
}

export interface Source {
  page: number;
  snippet: string;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  sources?: Source[];
}

// Auth API
export async function login(username: string, password: string): Promise<LoginResponse> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    return response.json();
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, message: 'Failed to connect to server' };
  }
}

// Documents API
export async function getStats(): Promise<Stats> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/documents/stats`);
    if (!response.ok) {
      console.error('getStats failed with status:', response.status);
      return { total_docs: 0, total_pages: 0, total_chunks: 0, last_upload: null };
    }
    const data = await response.json();
    return data.stats;
  } catch (error) {
    console.error('getStats error:', error);
    return { total_docs: 0, total_pages: 0, total_chunks: 0, last_upload: null };
  }
}

export async function getDocuments(userId: string): Promise<Document[]> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/documents/list/${userId}`);
    if (!response.ok) {
      console.error('getDocuments failed with status:', response.status);
      return [];
    }
    const data = await response.json();
    return data.documents || [];
  } catch (error) {
    console.error('getDocuments error:', error);
    return [];
  }
}

export async function uploadDocument(file: File, userId: string): Promise<{
  success: boolean;
  message: string;
  document?: Document;
}> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('user_id', userId);

    const response = await fetchWithTimeout(`${API_BASE_URL}/documents/upload`, {
      method: 'POST',
      body: formData,
    }, 60000); // 60 second timeout for uploads
    return response.json();
  } catch (error) {
    console.error('uploadDocument error:', error);
    return { success: false, message: 'Failed to upload file. Check if backend is running.' };
  }
}

export async function deleteDocument(docId: string): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/documents/${docId}`, {
      method: 'DELETE',
    });
    return response.json();
  } catch (error) {
    console.error('deleteDocument error:', error);
    return { success: false, message: 'Failed to delete document' };
  }
}

// Chat API
export async function chatWithDocument(
  docId: string,
  query: string,
  history: { role: string; content: string }[]
): Promise<ChatResponse> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/chat/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doc_id: docId,
        query,
        history,
      }),
    }, 30000); // 30 second timeout for chat
    return response.json();
  } catch (error) {
    console.error('chatWithDocument error:', error);
    return { success: false, message: 'Failed to get response. Check if backend is running.' };
  }
}

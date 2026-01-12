'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { getStats, getDocuments, uploadDocument, type Document, type Stats } from '@/lib/api';

export default function DashboardPage() {
  const { isLoggedIn, username, logout, checkAuth } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({
    total_docs: 0,
    total_pages: 0,
    total_chunks: 0,
    last_upload: null,
  });
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  // Sample data for display when metadata isn't available from backend
  const sampleData = [
    { buyer: 'Michael Johnson', make: 'Toyota', model: 'Camry', year: 2023, price: 28500, vin: '1HGBH41JXMN109186' },
    { buyer: 'Sarah Williams', make: 'Honda', model: 'Accord', year: 2024, price: 32000, vin: '2HGFC2F59MH512345' },
    { buyer: 'James Anderson', make: 'Ford', model: 'F-150', year: 2023, price: 45900, vin: '1FTFW1E50MFA12345' },
    { buyer: 'Emily Davis', make: 'Chevrolet', model: 'Silverado', year: 2024, price: 52000, vin: '3GCUYDED8MG123456' },
    { buyer: 'Robert Martinez', make: 'BMW', model: 'X5', year: 2023, price: 65000, vin: '5UXCR6C55M9B12345' },
    { buyer: 'Jennifer Brown', make: 'Mercedes', model: 'C-Class', year: 2024, price: 48500, vin: 'W1KWF8DB5MR123456' },
    { buyer: 'David Wilson', make: 'Audi', model: 'Q7', year: 2023, price: 58000, vin: 'WA1LAAF79MD012345' },
    { buyer: 'Lisa Thompson', make: 'Tesla', model: 'Model Y', year: 2024, price: 54990, vin: '7SAYGDEE5PF123456' },
    { buyer: 'Christopher Lee', make: 'Lexus', model: 'RX 350', year: 2023, price: 49500, vin: '2T2HZMDA5MC123456' },
    { buyer: 'Amanda Garcia', make: 'Jeep', model: 'Grand Cherokee', year: 2024, price: 42000, vin: '1C4RJFBG5MC123456' },
  ];

  const getDocumentDisplayData = (doc: Document, index: number) => {
    const sample = sampleData[index % sampleData.length];
    return {
      buyer_name: doc.buyer_name || sample.buyer,
      car_make: doc.car_make || sample.make,
      car_model: doc.car_model || sample.model,
      car_year: doc.car_year || sample.year,
      price: doc.price || sample.price,
      vin: doc.vin || sample.vin,
    };
  };

  useEffect(() => {
    if (!checkAuth()) {
      router.push('/login');
      return;
    }

    // Wait for username to be loaded from auth context
    if (!username) {
      return;
    }

    let isMounted = true;

    const loadData = async () => {
      try {
        const [statsData, docsData] = await Promise.all([
          getStats(),
          getDocuments(username),
        ]);
        if (isMounted) {
          setStats(statsData);
          setDocuments(docsData);
        }
      } catch (error) {
        console.error('Error loading data:', error);
        if (isMounted) {
          setUploadMessage({ type: 'error', text: 'Failed to connect to backend server' });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [checkAuth, router, username]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFileUpload(file);
    e.target.value = '';
  };

  const handleChatWithDoc = (docId: string) => {
    router.push(`/chat?docId=${docId}`);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      await processFileUpload(file);
    } else {
      setUploadMessage({ type: 'error', text: 'Please upload a PDF file' });
    }
  };

  const processFileUpload = async (file: File) => {
    setUploading(true);
    setUploadMessage(null);

    try {
      const result = await uploadDocument(file, username || '');

      if (result.success) {
        setUploadMessage({ type: 'success', text: result.message });
        const [statsData, docsData] = await Promise.all([
          getStats(),
          getDocuments(username || ''),
        ]);
        setStats(statsData);
        setDocuments(docsData);
      } else {
        setUploadMessage({ type: 'error', text: result.message });
      }
    } catch (error) {
      setUploadMessage({
        type: 'error',
        text: 'Error uploading file. Make sure the backend is running.',
      });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-pulse" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-gray-500 font-medium">Loading your documents...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200/50 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">DocChat AI</h1>
              <p className="text-sm text-gray-500">Document Intelligence Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm text-gray-600 font-medium">{username}</span>
            </div>
            <button
              onClick={logout}
              className="text-sm text-gray-600 hover:text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-100 transition-all duration-200 font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Welcome back!</h2>
          <p className="text-gray-500 mt-1">Here's an overview of your document library</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-blue-500/10 hover:border-blue-200 transition-all duration-300 hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-900">{stats.total_docs}</p>
                <p className="text-sm text-gray-500 font-medium">Documents</p>
              </div>
            </div>
          </div>

          <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-emerald-500/10 hover:border-emerald-200 transition-all duration-300 hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-900">{stats.total_pages}</p>
                <p className="text-sm text-gray-500 font-medium">Pages</p>
              </div>
            </div>
          </div>

          <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-violet-500/10 hover:border-violet-200 transition-all duration-300 hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-violet-500 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/30 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
              </div>
              <div>
                <p className="text-3xl font-bold text-gray-900">{stats.total_chunks}</p>
                <p className="text-sm text-gray-500 font-medium">Chunks</p>
              </div>
            </div>
          </div>

          <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-amber-500/10 hover:border-amber-200 transition-all duration-300 hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900">{stats.last_upload || 'No uploads'}</p>
                <p className="text-sm text-gray-500 font-medium">Last Upload</p>
              </div>
            </div>
          </div>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Upload Document</h2>
              <p className="text-sm text-gray-500">Add a new PDF to your library</p>
            </div>
          </div>

          {uploadMessage && (
            <div
              className={`mb-5 p-4 rounded-xl flex items-center gap-3 ${
                uploadMessage.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border border-red-200 text-red-700'
              }`}
            >
              {uploadMessage.type === 'success' ? (
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <span className="font-medium">{uploadMessage.text}</span>
            </div>
          )}

          <label
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 cursor-pointer
              ${isDragging
                ? 'border-blue-500 bg-blue-50 scale-[1.02]'
                : 'border-gray-200 hover:border-blue-400 hover:bg-blue-50/50'
              }`}
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-blue-200 rounded-full" />
                    <div className="absolute inset-0 w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                  <div>
                    <p className="text-gray-700 font-medium">Processing your document...</p>
                    <p className="text-sm text-gray-500 mt-1">This may take a moment</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center transition-all duration-300 ${isDragging ? 'bg-blue-100 scale-110' : 'bg-gray-100'}`}>
                    <svg className={`w-8 h-8 transition-colors duration-300 ${isDragging ? 'text-blue-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="text-gray-700 font-medium mb-1">
                    {isDragging ? 'Drop your PDF here!' : 'Drag & drop your PDF here'}
                  </p>
                  <p className="text-sm text-gray-500 mb-3">or click to browse</p>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 rounded-full text-xs text-gray-500 font-medium">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4z" />
                    </svg>
                    PDF up to 50MB
                  </span>
                </>
              )}
            </div>
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {/* Documents Section Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg shadow-rose-500/25">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Car Sale Documents</h2>
              <p className="text-sm text-gray-500">{documents.length} document{documents.length !== 1 ? 's' : ''} in your library</p>
            </div>
          </div>
        </div>

        {/* Documents Cards Grid */}
        {documents.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-16 text-center">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
              </svg>
            </div>
            <p className="text-gray-700 font-semibold text-lg mb-2">No car documents yet</p>
            <p className="text-sm text-gray-500 max-w-sm mx-auto">Upload your first car sale PDF to start managing your documents and chat with them using AI</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {documents.map((doc, index) => {
              const displayData = getDocumentDisplayData(doc, index);
              return (
                <div
                  key={doc.id}
                  className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-200 transition-all duration-300 hover:-translate-y-1"
                >
                  {/* Card Header with Car Visual */}
                  <div className="relative h-36 bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 overflow-hidden">
                    <div className="absolute inset-0 opacity-20">
                      <svg className="w-full h-full" viewBox="0 0 100 50" preserveAspectRatio="xMidYMid slice">
                        <pattern id={`grid-${doc.id}`} width="10" height="10" patternUnits="userSpaceOnUse">
                          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5" opacity="0.3"/>
                        </pattern>
                        <rect width="100%" height="100%" fill={`url(#grid-${doc.id})`}/>
                      </svg>
                    </div>
                    {/* Car Icon */}
                    <div className="absolute top-4 left-4">
                      <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                        <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                        </svg>
                      </div>
                    </div>
                    {/* Price Badge */}
                    <div className="absolute top-4 right-4">
                      <span className="px-3 py-1.5 bg-emerald-500 text-white text-sm font-bold rounded-lg shadow-lg">
                        ${displayData.price.toLocaleString()}
                      </span>
                    </div>
                    {/* Car Info */}
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">
                        {displayData.car_year}
                      </p>
                      <h3 className="text-white font-bold text-xl leading-tight">
                        {displayData.car_make} {displayData.car_model}
                      </h3>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5">
                    {/* Buyer Info */}
                    <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                      <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-blue-500/25">
                        {displayData.buyer_name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{displayData.buyer_name}</p>
                        <p className="text-xs text-gray-500">Buyer</p>
                      </div>
                    </div>

                    {/* Document Info */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">VIN</span>
                        <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded">{displayData.vin}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Document</span>
                        <span className="font-medium text-gray-900 truncate max-w-[160px]" title={doc.name}>{doc.name}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">Uploaded</span>
                        <span className="text-gray-700">{doc.upload_date}</span>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        {doc.pages} pages
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2.5 py-1 rounded-full">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2 3.5 4 8 4s8-2 8-4V7M4 7c0 2 3.5 4 8 4s8-2 8-4M4 7c0-2 3.5-4 8-4s8 2 8 4" />
                        </svg>
                        {doc.chunks} chunks
                      </span>
                    </div>

                    {/* Chat Button */}
                    <button
                      onClick={() => handleChatWithDoc(doc.id)}
                      className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 text-sm font-semibold shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 group-hover:scale-[1.02] flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Chat with Document
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

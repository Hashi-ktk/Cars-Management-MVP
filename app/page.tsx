'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { checkAuth } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Redirect based on auth status
    if (checkAuth()) {
      router.push('/dashboard');
    } else {
      router.push('/login');
    }
  }, [checkAuth, router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </main>
  );
}

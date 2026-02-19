'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import toast from 'react-hot-toast';

export default function GitHubCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const code = searchParams.get('code');
    if (code) {
      handleGitHubAuth(code);
    } else {
      toast.error('Authorization failed');
      router.push('/login');
    }
  }, [searchParams]);

  const handleGitHubAuth = async (code: string) => {
    try {
      const response = await authAPI.githubAuth(code);
      setAuth(response.data.user, response.data.token);
      
      const githubToken = response.data.githubToken;
      if (githubToken) {
        localStorage.setItem('github_token', githubToken);
      }
      
      toast.success('GitHub connected successfully!');
      router.push('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'GitHub authentication failed');
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        <p className="mt-4 text-gray-600">Connecting GitHub...</p>
      </div>
    </div>
  );
}

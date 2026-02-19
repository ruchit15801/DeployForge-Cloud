'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectAPI, environmentAPI } from '@/lib/api';
import { Plus, Trash2, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ProjectSettingsPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAuthStore();
  const queryClient = useQueryClient();
  const projectId = params.id as string;
  const [newEnv, setNewEnv] = useState({ key: '', value: '' });
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectAPI.getOne(projectId).then((res) => res.data),
    enabled: !!token && !!projectId,
  });

  const { data: environments } = useQuery({
    queryKey: ['environments', projectId],
    queryFn: () => environmentAPI.getAll(projectId).then((res) => res.data),
    enabled: !!token && !!projectId,
  });

  const createEnvMutation = useMutation({
    mutationFn: (data: { key: string; value: string }) =>
      environmentAPI.create(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['environments', projectId] });
      toast.success('Environment variable added');
      setNewEnv({ key: '', value: '' });
      setShowAddForm(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to add environment variable');
    },
  });

  const deleteEnvMutation = useMutation({
    mutationFn: (id: string) => environmentAPI.delete(projectId, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['environments', projectId] });
      toast.success('Environment variable deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete environment variable');
    },
  });

  const handleAddEnv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEnv.key || !newEnv.value) {
      toast.error('Key and value are required');
      return;
    }
    createEnvMutation.mutate(newEnv);
  };

  if (!token) {
    return null;
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href={`/projects/${projectId}`}
          className="inline-flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Project
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h1 className="text-2xl font-bold text-gray-900">Project Settings</h1>
            <p className="text-gray-600 mt-2">{project?.name}</p>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Environment Variables
              </h2>

              {environments && environments.length > 0 ? (
                <div className="space-y-3 mb-4">
                  {environments.map((env: any) => (
                    <div
                      key={env._id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div className="flex-1">
                        <span className="font-medium text-gray-900">{env.key}</span>
                        <span className="text-gray-500 ml-2">= ***encrypted***</span>
                      </div>
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this environment variable?')) {
                            deleteEnvMutation.mutate(env._id);
                          }
                        }}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 mb-4">No environment variables set</p>
              )}

              {showAddForm ? (
                <form onSubmit={handleAddEnv} className="space-y-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Key</label>
                    <input
                      type="text"
                      required
                      value={newEnv.key}
                      onChange={(e) => setNewEnv({ ...newEnv, key: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="DATABASE_URL"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                    <input
                      type="text"
                      required
                      value={newEnv.value}
                      onChange={(e) => setNewEnv({ ...newEnv, value: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="postgresql://..."
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setNewEnv({ key: '', value: '' });
                      }}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Environment Variable
                </button>
              )}
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Custom Domain</h2>
              <p className="text-gray-600 mb-4">
                Configure a custom domain for your deployment. Update your DNS records to point to
                your deployment.
              </p>
              {project?.domain && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-900">
                    Current domain: <span className="font-medium">{project.domain}</span>
                  </p>
                </div>
              )}
              <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                Configure Domain
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';
import { useQuery } from '@tanstack/react-query';
import { projectAPI, deploymentAPI, environmentAPI } from '@/lib/api';
import { Play, RotateCcw, ExternalLink, Settings } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAuthStore();
  const projectId = params.id as string;

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectAPI.getOne(projectId).then((res) => res.data),
    enabled: !!token && !!projectId,
  });

  const { data: deployments } = useQuery({
    queryKey: ['deployments', projectId],
    queryFn: () => projectAPI.getDeployments(projectId).then((res) => res.data),
    enabled: !!token && !!projectId,
    refetchInterval: 5000,
  });

  const { data: environments } = useQuery({
    queryKey: ['environments', projectId],
    queryFn: () => environmentAPI.getAll(projectId).then((res) => res.data),
    enabled: !!token && !!projectId,
  });

  const handleDeploy = async () => {
    try {
      await projectAPI.deploy(projectId, {
        commitHash: 'latest',
        commitMessage: 'Manual deployment',
        branch: project?.branch || 'main',
      });
      toast.success('Deployment started!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to start deployment');
    }
  };

  const handleRollback = async (deploymentId: string) => {
    if (!confirm('Are you sure you want to rollback to this deployment?')) {
      return;
    }

    try {
      await projectAPI.rollback(projectId, deploymentId);
      toast.success('Rollback initiated!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to rollback');
    }
  };

  if (!token) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
      case 'running':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'building':
      case 'deploying':
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : project ? (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
                <p className="text-gray-600 mt-2">{project.repositoryUrl}</p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={handleDeploy}
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Deploy
                </button>
                <Link
                  href={`/projects/${projectId}/settings`}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Settings
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <p className="text-sm font-medium text-gray-600 mb-2">Status</p>
                <div
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                    project.status
                  )}`}
                >
                  {project.status}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <p className="text-sm font-medium text-gray-600 mb-2">Runtime</p>
                <p className="text-lg font-semibold text-gray-900 capitalize">{project.runtime}</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <p className="text-sm font-medium text-gray-600 mb-2">Domain</p>
                {project.domain ? (
                  <a
                    href={`https://${project.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-lg font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-2"
                  >
                    {project.domain}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <p className="text-lg font-semibold text-gray-400">Not deployed</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Deployments</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {deployments && deployments.length > 0 ? (
                  deployments.map((deployment: any) => (
                    <div key={deployment._id} className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                                deployment.status
                              )}`}
                            >
                              {deployment.status}
                            </span>
                            <span className="text-sm text-gray-600">
                              {deployment.commitMessage}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>Branch: {deployment.branch}</span>
                            <span>Commit: {deployment.commitHash.substring(0, 7)}</span>
                            <span>
                              {format(new Date(deployment.createdAt), 'MMM d, yyyy HH:mm')}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {deployment.status === 'success' && (
                            <button
                              onClick={() => handleRollback(deployment._id)}
                              className="inline-flex items-center px-3 py-1 text-sm text-gray-700 hover:text-gray-900"
                            >
                              <RotateCcw className="w-4 h-4 mr-1" />
                              Rollback
                            </button>
                          )}
                          <Link
                            href={`/deployments/${deployment._id}`}
                            className="inline-flex items-center px-3 py-1 text-sm text-primary-600 hover:text-primary-700"
                          >
                            View Logs
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-12 text-center text-gray-500">No deployments yet</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Environment Variables</h2>
              </div>
              <div className="p-6">
                {environments && environments.length > 0 ? (
                  <div className="space-y-3">
                    {environments.map((env: any) => (
                      <div
                        key={env._id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <span className="font-medium text-gray-900">{env.key}</span>
                          <span className="text-gray-500 ml-2">= ***encrypted***</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No environment variables set</p>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">Project not found</p>
          </div>
        )}
      </div>
    </Layout>
  );
}

'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';
import { useQuery } from '@tanstack/react-query';
import { deploymentAPI } from '@/lib/api';
import { format } from 'date-fns';

export default function DeploymentLogsPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAuthStore();
  const deploymentId = params.id as string;

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  const { data: deployment, isLoading } = useQuery({
    queryKey: ['deployment', deploymentId],
    queryFn: () => deploymentAPI.getOne(deploymentId).then((res) => res.data),
    enabled: !!token && !!deploymentId,
    refetchInterval: 2000,
  });

  const { data: logs } = useQuery({
    queryKey: ['deployment-logs', deploymentId],
    queryFn: () => deploymentAPI.getLogs(deploymentId).then((res) => res.data),
    enabled: !!token && !!deploymentId,
    refetchInterval: 2000,
  });

  if (!token) {
    return null;
  }

  const getLogLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'text-red-600';
      case 'warning':
        return 'text-yellow-600';
      case 'success':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : deployment ? (
          <>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Deployment Logs</h1>
                  <p className="text-gray-600 mt-1">{deployment.commitMessage}</p>
                </div>
                <div
                  className={`px-4 py-2 rounded-full text-sm font-medium ${
                    deployment.status === 'success'
                      ? 'bg-green-100 text-green-800'
                      : deployment.status === 'failed'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {deployment.status}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Branch</p>
                  <p className="font-medium text-gray-900">{deployment.branch}</p>
                </div>
                <div>
                  <p className="text-gray-500">Commit</p>
                  <p className="font-medium text-gray-900 font-mono">
                    {deployment.commitHash.substring(0, 7)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Started</p>
                  <p className="font-medium text-gray-900">
                    {format(new Date(deployment.startedAt), 'MMM d, HH:mm')}
                  </p>
                </div>
                {deployment.completedAt && (
                  <div>
                    <p className="text-gray-500">Completed</p>
                    <p className="font-medium text-gray-900">
                      {format(new Date(deployment.completedAt), 'MMM d, HH:mm')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Build Logs</h2>
              </div>
              <div className="p-6">
                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-gray-100 font-mono">
                    {deployment.buildLogs && deployment.buildLogs.length > 0 ? (
                      deployment.buildLogs.map((log: string, index: number) => (
                        <div key={index} className="mb-1">
                          {log}
                        </div>
                      ))
                    ) : (
                      <div className="text-gray-500">No logs available yet...</div>
                    )}
                  </pre>
                </div>
              </div>
            </div>

            {logs && logs.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-gray-900">Real-time Logs</h2>
                </div>
                <div className="p-6">
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {logs.map((log: any) => (
                      <div
                        key={log._id}
                        className={`p-3 rounded-lg border ${
                          log.level === 'error'
                            ? 'bg-red-50 border-red-200'
                            : log.level === 'warning'
                            ? 'bg-yellow-50 border-yellow-200'
                            : log.level === 'success'
                            ? 'bg-green-50 border-green-200'
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <span
                              className={`text-sm font-medium ${getLogLevelColor(log.level)}`}
                            >
                              [{log.level.toUpperCase()}]
                            </span>
                            <span className="text-sm text-gray-700 ml-2">{log.message}</span>
                          </div>
                          <span className="text-xs text-gray-500 ml-4">
                            {format(new Date(log.timestamp), 'HH:mm:ss')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {deployment.error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-red-900 mb-2">Error</h3>
                <p className="text-red-700">{deployment.error}</p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-600">Deployment not found</p>
          </div>
        )}
      </div>
    </Layout>
  );
}

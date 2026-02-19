'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import Layout from '@/components/Layout';
import { useQuery } from '@tanstack/react-query';
import { projectAPI, monitoringAPI } from '@/lib/api';
import { Activity, Cpu, HardDrive, TrendingUp } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function MonitoringPage() {
  const router = useRouter();
  const { token } = useAuthStore();

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectAPI.getAll().then((res) => res.data),
    enabled: !!token,
  });

  const selectedProject = projects?.[0];
  const { data: stats } = useQuery({
    queryKey: ['monitoring-stats', selectedProject?._id],
    queryFn: () => monitoringAPI.getStats(selectedProject._id).then((res) => res.data),
    enabled: !!token && !!selectedProject,
    refetchInterval: 5000,
  });

  if (!token) {
    return null;
  }

  const cpuData = Array.from({ length: 20 }, (_, i) => ({
    time: `${i * 5}m`,
    value: Math.random() * 30 + 20,
  }));

  const memoryData = Array.from({ length: 20 }, (_, i) => ({
    time: `${i * 5}m`,
    value: Math.random() * 40 + 30,
  }));

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Monitoring</h1>
          <p className="text-gray-600 mt-2">Track your deployment performance and metrics</p>
        </div>

        {selectedProject && stats ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-gray-600">Uptime</p>
                  <Activity className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.uptime}%</p>
                <p className="text-xs text-gray-500 mt-2">Last 30 days</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-gray-600">CPU Usage</p>
                  <Cpu className="w-5 h-5 text-blue-600" />
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.cpuUsage}%</p>
                <p className="text-xs text-gray-500 mt-2">Current</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-gray-600">Memory Usage</p>
                  <HardDrive className="w-5 h-5 text-purple-600" />
                </div>
                <p className="text-3xl font-bold text-gray-900">{stats.memoryUsage}%</p>
                <p className="text-xs text-gray-500 mt-2">Current</p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-gray-600">Success Rate</p>
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-3xl font-bold text-gray-900">
                  {stats.successRate.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {stats.successfulDeployments} / {stats.totalDeployments}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">CPU Usage</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={cpuData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#0ea5e9"
                      fill="#0ea5e9"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Memory Usage</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={memoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#8b5cf6"
                      fill="#8b5cf6"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Recent Deployments</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {stats.recentDeployments && stats.recentDeployments.length > 0 ? (
                  stats.recentDeployments.map((deployment: any) => (
                    <div key={deployment._id} className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{deployment.commitMessage}</p>
                          <p className="text-sm text-gray-500 mt-1">
                            {deployment.branch} • {deployment.commitHash.substring(0, 7)}
                          </p>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            deployment.status === 'success'
                              ? 'bg-green-100 text-green-800'
                              : deployment.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {deployment.status}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-12 text-center text-gray-500">No deployments yet</div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-600">No projects available for monitoring</p>
          </div>
        )}
      </div>
    </Layout>
  );
}

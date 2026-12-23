import React, { useState, useEffect } from 'react';
import {
  Activity,
  Filter,
  Search,
  Clock,
  ShieldAlert,
  FileCheck,
  Users,
  Settings,
  Bell,
  CalendarDays,
} from 'lucide-react';
import { ActivityLog } from '../../types';
import { api } from '../../services/api';

export const ActivityLogsView: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const resp = await api.getActivityLogs();
      if (resp.success && resp.data) {
        setLogs(resp.data);
      }
    } finally {
      setLoading(false);
    }
  };

  const getModuleIcon = (mod: string) => {
    switch (mod) {
      case 'AUTH':
        return <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />;
      case 'STUDENTS':
        return <Users className="w-3.5 h-3.5 text-indigo-500" />;
      case 'RESULTS':
        return <FileCheck className="w-3.5 h-3.5 text-amber-500" />;
      case 'NOTICES':
        return <Bell className="w-3.5 h-3.5 text-blue-500" />;
      case 'TIMETABLE':
        return <CalendarDays className="w-3.5 h-3.5 text-purple-500" />;
      case 'SETTINGS':
        return <Settings className="w-3.5 h-3.5 text-slate-500" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const filteredLogs = logs.filter((log) => {
    if (moduleFilter && log.module !== moduleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.admin_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">System Activity & Audit Log</h2>
        <p className="text-xs text-slate-500">
          Immutable audit record of all administrative modifications, logins, marksheet creations, and publications
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search actions, details, user..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700"
          >
            <option value="">All Modules</option>
            <option value="AUTH">Authentication</option>
            <option value="STUDENTS">Students</option>
            <option value="RESULTS">Results</option>
            <option value="NOTICES">Notices</option>
            <option value="TIMETABLE">Timetable</option>
            <option value="SETTINGS">Settings</option>
          </select>
        </div>

        <button
          onClick={loadLogs}
          className="text-xs text-indigo-600 hover:underline font-semibold"
        >
          Refresh Logs
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-bold">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Admin</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Record Ref</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No activity logs recorded.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-800">{log.admin_id}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">
                        {getModuleIcon(log.module)}
                        <span>{log.module}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{log.action}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {log.record_id || '-'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  Users,
  FileCheck,
  Bell,
  AlertCircle,
  CalendarDays,
  Activity,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { DashboardStats } from '../../types';

interface AdminDashboardProps {
  stats: DashboardStats;
  onNavigateTab: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  stats,
  onNavigateTab,
}) => {
  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl shadow-md">
        <div>
          <h2 className="text-xl font-black">Institutional Academic Console</h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time status overview of students, published results, schedules, and active circulars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigateTab('results')}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs transition flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Enter Result</span>
          </button>

          <button
            onClick={() => onNavigateTab('students')}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Total Students */}
        <div
          onClick={() => onNavigateTab('students')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-indigo-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Students</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalStudents}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span>Enrolled Active</span>
            <ArrowRight className="w-3 h-3 text-indigo-500" />
          </div>
        </div>

        {/* Published Results */}
        <div
          onClick={() => onNavigateTab('results')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-amber-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Results</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.publishedResults}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span>Live Marksheets</span>
            <ArrowRight className="w-3 h-3 text-amber-500" />
          </div>
        </div>

        {/* Total Notices */}
        <div
          onClick={() => onNavigateTab('notices')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-blue-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Notices</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.totalNotices}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span>Total Circulars</span>
            <ArrowRight className="w-3 h-3 text-blue-500" />
          </div>
        </div>

        {/* Important Notices */}
        <div
          onClick={() => onNavigateTab('notices')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-rose-400 hover:shadow-md transition"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Urgent</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600">{stats.importantNotices}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span>Important Notices</span>
            <ArrowRight className="w-3 h-3 text-rose-500" />
          </div>
        </div>

        {/* Timetable Classes */}
        <div
          onClick={() => onNavigateTab('timetable')}
          className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm cursor-pointer hover:border-emerald-400 hover:shadow-md transition col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Schedules</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900">{stats.timetableClasses}</div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span>Configured Classes</span>
            <ArrowRight className="w-3 h-3 text-emerald-500" />
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Results & Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Results */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Recent Examination Results</h3>
              <p className="text-xs text-slate-500">Latest mark statements entered</p>
            </div>
            <button
              onClick={() => onNavigateTab('results')}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              View All &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <th className="py-2.5 px-3">Roll</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3 text-center">Score</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentResults.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No results added yet.
                    </td>
                  </tr>
                ) : (
                  stats.recentResults.map((r) => (
                    <tr key={r.result_id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{r.roll_no}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{r.student_name}</td>
                      <td className="py-2.5 px-3 text-slate-600">{r.class} - {r.section}</td>
                      <td className="py-2.5 px-3 text-center font-bold text-indigo-700">
                        {r.percentage}% ({r.grade})
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            r.result_status === 'PASS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {r.result_status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity Log Feed */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Audit Trail / Activity Log</h3>
              <p className="text-xs text-slate-500">Recorded administrator actions</p>
            </div>
            <button
              onClick={() => onNavigateTab('activity')}
              className="text-xs font-bold text-indigo-600 hover:underline"
            >
              Full Log &rarr;
            </button>
          </div>

          <div className="space-y-3.5">
            {stats.recentActivity.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No activity recorded yet.</div>
            ) : (
              stats.recentActivity.map((log) => (
                <div key={log.log_id} className="flex items-start gap-3 text-xs">
                  <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                    <Activity className="w-3 h-3" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="font-semibold text-slate-900">{log.action}</div>
                    <div className="text-slate-600 text-[11px]">{log.details}</div>
                    <div className="text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} &bull; {log.module}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

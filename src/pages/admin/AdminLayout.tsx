import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileCheck,
  CalendarDays,
  Bell,
  Settings,
  Activity,
  LogOut,
  ExternalLink,
  ShieldCheck,
  Database,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { AdminUser, SchoolSettings, DashboardStats } from '../../types';
import { AdminDashboard } from './AdminDashboard';
import { StudentsManagement } from './StudentsManagement';
import { ResultsManagement } from './ResultsManagement';
import { TimetableManagement } from './TimetableManagement';
import { NoticesManagement } from './NoticesManagement';
import { SettingsManagement } from './SettingsManagement';
import { ActivityLogsView } from './ActivityLogsView';
import { SetupGuide } from './SetupGuide';

interface AdminLayoutProps {
  adminUser: AdminUser;
  settings: SchoolSettings;
  stats: DashboardStats;
  onLogout: () => void;
  onBackToPublic: () => void;
  onSettingsUpdated: (updated: SchoolSettings) => void;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  adminUser,
  settings,
  stats,
  onLogout,
  onBackToPublic,
  onSettingsUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'results', label: 'Results', icon: FileCheck },
    { id: 'timetable', label: 'Time Table', icon: CalendarDays },
    { id: 'notices', label: 'Notices', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'activity', label: 'Activity Log', icon: Activity },
    { id: 'setup', label: 'Google Sheets Setup', icon: Database },
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Admin Bar */}
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Toggle admin sidebar"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <div
            onClick={onBackToPublic}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-white group-hover:text-indigo-300 transition">
                {settings.school_name || 'Apex Portal'}
              </div>
              <div className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">
                Admin Control Room
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onBackToPublic}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition"
          >
            <span>Public Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-2 pl-3 border-l border-slate-800">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-white">{adminUser.name || adminUser.username}</div>
              <div className="text-[10px] text-emerald-400">Authenticated</div>
            </div>

            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-800/60 text-rose-300 rounded-lg text-xs font-semibold transition"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`fixed md:static inset-y-0 left-0 z-30 w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform transform ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          } pt-16 md:pt-0`}
        >
          <div className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Management Modules
            </div>

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom Sidebar Info */}
          <div className="p-4 border-t border-slate-800/80 bg-slate-950/40 text-xs text-slate-400 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-[11px] font-medium text-slate-300">RBAC Secure Session</span>
            </div>
            <div className="text-[10px] text-slate-500">
              Session expires in 24 hours. All mutations verified server-side.
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <AdminDashboard stats={stats} onNavigateTab={handleTabClick} />
            )}
            {activeTab === 'students' && <StudentsManagement />}
            {activeTab === 'results' && <ResultsManagement settings={settings} />}
            {activeTab === 'timetable' && <TimetableManagement settings={settings} />}
            {activeTab === 'notices' && <NoticesManagement />}
            {activeTab === 'settings' && (
              <SettingsManagement settings={settings} onSettingsUpdated={onSettingsUpdated} />
            )}
            {activeTab === 'activity' && <ActivityLogsView />}
            {activeTab === 'setup' && <SetupGuide />}
          </div>
        </main>
      </div>
    </div>
  );
};

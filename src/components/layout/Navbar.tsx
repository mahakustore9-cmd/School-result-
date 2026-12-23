import React, { useState } from 'react';
import {
  GraduationCap,
  FileCheck,
  CalendarDays,
  Bell,
  Info,
  Phone,
  ShieldCheck,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { SchoolSettings, AdminUser } from '../../types';

interface NavbarProps {
  settings: SchoolSettings;
  currentTab: string;
  onNavigate: (tab: string) => void;
  adminUser: AdminUser | null;
  onAdminLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  settings,
  currentTab,
  onNavigate,
  adminUser,
  onAdminLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home', icon: GraduationCap },
    { id: 'result', label: 'Check Result', icon: FileCheck },
    { id: 'timetable', label: 'Time Table', icon: CalendarDays },
    { id: 'notices', label: 'Notice Board', icon: Bell },
    { id: 'about', label: 'About School', icon: Info },
    { id: 'contact', label: 'Contact', icon: Phone },
  ];

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800 text-white shadow-lg print:hidden">
      {/* Top micro banner */}
      <div className="bg-slate-950 text-slate-300 text-xs py-1.5 px-4 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-medium text-amber-400">
              Session: {settings.academic_session || '2024-2025'}
            </span>
            {settings.affiliation_no && (
              <span className="hidden sm:inline text-slate-400">| Affiliation: {settings.affiliation_no}</span>
            )}
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="hidden md:inline">Helpline: {settings.school_mobile}</span>
            <span className="hidden lg:inline">{settings.school_email}</span>
            {adminUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-700">
                <span className="text-emerald-400 font-medium">Admin: {adminUser.username}</span>
                <button
                  onClick={() => onNavigate('admin')}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded text-xs transition"
                >
                  Dashboard
                </button>
                <button
                  onClick={onAdminLogout}
                  className="text-slate-400 hover:text-rose-400 text-xs transition underline"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => onNavigate('admin-login')}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-400 font-medium transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Admin Login</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & School Name */}
          <div
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-3.5 cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 p-0.5 flex items-center justify-center shadow-md shadow-indigo-950">
              <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center overflow-hidden">
                {settings.school_logo ? (
                  <img
                    src={settings.school_logo}
                    alt={settings.school_name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <GraduationCap className="w-6 h-6 text-indigo-400" />
                )}
              </div>
            </div>
            <div>
              <div className="font-bold text-lg sm:text-xl text-white tracking-tight leading-tight group-hover:text-indigo-300 transition">
                {settings.school_name || 'Apex International Academy'}
              </div>
              <div className="text-xs text-slate-400 font-medium line-clamp-1">
                {settings.motto || 'Excellence in Education, Integrity in Character'}
              </div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-700'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* Quick Result Action button */}
            <button
              onClick={() => handleNavClick('result')}
              className="ml-3 inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-semibold rounded-lg text-sm shadow-md transition shadow-amber-950/40"
            >
              <FileCheck className="w-4 h-4 text-slate-950" />
              <span>Get Result</span>
            </button>
          </nav>

          {/* Mobile hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => handleNavClick('result')}
              className="px-2.5 py-1.5 bg-amber-500 text-slate-950 font-bold rounded text-xs flex items-center gap-1"
            >
              <FileCheck className="w-3.5 h-3.5" />
              Result
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-6 space-y-1 shadow-2xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 text-slate-400" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
            {adminUser ? (
              <button
                onClick={() => handleNavClick('admin')}
                className="w-full py-2.5 bg-indigo-600 text-white font-medium rounded-lg text-sm flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Dashboard
              </button>
            ) : (
              <button
                onClick={() => handleNavClick('admin-login')}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg text-sm flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Admin Portal Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

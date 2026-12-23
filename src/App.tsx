/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SchoolSettings, Notice, AdminUser, DashboardStats } from './types';
import { api } from './services/api';
import { DEFAULT_SETTINGS } from './services/mockStorage';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { ResultPage } from './pages/ResultPage';
import { TimetablePage } from './pages/TimetablePage';
import { NoticesPage } from './pages/NoticesPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminLogin } from './pages/admin/AdminLogin';
import { AdminLayout } from './pages/admin/AdminLayout';

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SETTINGS);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(api.getStoredAdmin());
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    publishedResults: 0,
    totalNotices: 0,
    importantNotices: 0,
    timetableClasses: 0,
    recentResults: [],
    recentNotices: [],
    recentActivity: [],
  });

  // Navigation search parameters (e.g. from homepage quick search)
  const [searchParams, setSearchParams] = useState<{
    initialRoll?: string;
    initialName?: string;
  }>({});

  // Active notice modal state
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  useEffect(() => {
    loadPortalData();
  }, []);

  const loadPortalData = async () => {
    try {
      const [setResp, notResp, dashResp] = await Promise.all([
        api.getSettings(),
        api.getPublicNotices(),
        api.getDashboard(),
      ]);

      if (setResp.success && setResp.data) setSettings(setResp.data);
      if (notResp.success && notResp.data) setNotices(notResp.data);
      if (dashResp.success && dashResp.data) setStats(dashResp.data);
    } catch (e) {
      console.warn('Error loading school portal data:', e);
    }
  };

  const handleNavigate = (tab: string, extraState?: Record<string, unknown>) => {
    if (extraState?.initialRoll) {
      setSearchParams({
        initialRoll: String(extraState.initialRoll),
        initialName: String(extraState.initialName || ''),
      });
    }
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNotice = (notice: Notice) => {
    setSelectedNotice(notice);
    setCurrentTab('notices');
  };

  const handleLoginSuccess = (user: AdminUser) => {
    setAdminUser(user);
    setCurrentTab('admin');
    loadPortalData();
  };

  const handleAdminLogout = async () => {
    await api.adminLogout();
    setAdminUser(null);
    setCurrentTab('home');
  };

  const handleSettingsUpdated = (updated: SchoolSettings) => {
    setSettings(updated);
  };

  // If in admin view and authenticated
  if (currentTab === 'admin' && adminUser) {
    return (
      <AdminLayout
        adminUser={adminUser}
        settings={settings}
        stats={stats}
        onLogout={handleAdminLogout}
        onBackToPublic={() => setCurrentTab('home')}
        onSettingsUpdated={handleSettingsUpdated}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased selection:bg-indigo-600 selection:text-white">
      {/* Navigation Header */}
      <Navbar
        settings={settings}
        currentTab={currentTab}
        onNavigate={handleNavigate}
        adminUser={adminUser}
        onAdminLogout={handleAdminLogout}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {currentTab === 'home' && (
          <HomePage
            settings={settings}
            notices={notices}
            onNavigate={handleNavigate}
            onOpenNotice={handleOpenNotice}
          />
        )}

        {currentTab === 'result' && (
          <ResultPage
            settings={settings}
            initialRoll={searchParams.initialRoll}
            initialName={searchParams.initialName}
          />
        )}

        {currentTab === 'timetable' && <TimetablePage settings={settings} />}

        {currentTab === 'notices' && (
          <NoticesPage
            settings={settings}
            notices={notices}
            selectedNotice={selectedNotice}
            onSelectNotice={setSelectedNotice}
          />
        )}

        {currentTab === 'about' && (
          <AboutPage settings={settings} onNavigate={handleNavigate} />
        )}

        {currentTab === 'contact' && <ContactPage settings={settings} />}

        {currentTab === 'admin-login' && (
          <AdminLogin
            onLoginSuccess={handleLoginSuccess}
            onBackToPublic={() => setCurrentTab('home')}
          />
        )}
      </main>

      {/* Institutional Footer */}
      <Footer settings={settings} onNavigate={handleNavigate} />
    </div>
  );
}

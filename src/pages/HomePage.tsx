import React, { useState } from 'react';
import {
  FileCheck,
  CalendarDays,
  Bell,
  Search,
  Sparkles,
  Award,
  BookOpen,
  Users,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { SchoolSettings, Notice } from '../types';

interface HomePageProps {
  settings: SchoolSettings;
  notices: Notice[];
  onNavigate: (tab: string, extraState?: Record<string, unknown>) => void;
  onOpenNotice: (notice: Notice) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  notices,
  onNavigate,
  onOpenNotice,
}) => {
  const [quickRoll, setQuickRoll] = useState('');
  const [quickName, setQuickName] = useState('');

  const importantNotice = notices.find((n) => n.important && n.published);
  const latestNotices = notices.filter((n) => n.published).slice(0, 4);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRoll.trim() || !quickName.trim()) return;
    onNavigate('result', {
      initialRoll: quickRoll.trim(),
      initialName: quickName.trim(),
    });
  };

  return (
    <div className="space-y-12 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Heading & CTAs */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Academic Session {settings.academic_session || '2024-2025'}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Welcome to{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-indigo-300">
                  {settings.school_name || 'Apex International Academy'}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
                {settings.motto || 'Excellence in Education, Integrity in Character.'} Dedicated to providing verified institutional results, structured daily schedules, and official circulars for students, teachers, and guardians.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3.5 justify-center lg:justify-start pt-2">
                <button
                  onClick={() => onNavigate('result')}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl shadow-lg shadow-amber-900/30 transition-all transform hover:-translate-y-0.5"
                >
                  <FileCheck className="w-5 h-5 text-slate-950" />
                  <span>CHECK RESULT</span>
                </button>

                <button
                  onClick={() => onNavigate('timetable')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl border border-slate-700 transition"
                >
                  <CalendarDays className="w-5 h-5 text-indigo-400" />
                  <span>TIME TABLE</span>
                </button>

                <button
                  onClick={() => onNavigate('notices')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl border border-slate-700 transition"
                >
                  <Bell className="w-5 h-5 text-amber-400" />
                  <span>NOTICE BOARD</span>
                </button>
              </div>

              {/* Verified Institutional Highlights */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-slate-800/80 text-left">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950/60 border border-emerald-800/50 flex items-center justify-center text-emerald-400 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Verified Marksheets</div>
                    <div className="text-[11px] text-slate-400">Tamper-proof records</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-950/60 border border-indigo-800/50 flex items-center justify-center text-indigo-400 shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Cloud Synced</div>
                    <div className="text-[11px] text-slate-400">Google Sheets live API</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-950/60 border border-amber-800/50 flex items-center justify-center text-amber-400 shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">100% Free & Fast</div>
                    <div className="text-[11px] text-slate-400">Instant PDF download</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Embedded Quick Result Search Card */}
            <div className="lg:col-span-5">
              <div className="bg-slate-800/90 backdrop-blur border border-slate-700 rounded-2xl p-6 sm:p-7 shadow-2xl relative">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-700">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-white font-bold text-base">Quick Result Search</h2>
                      <p className="text-xs text-slate-400">Instant Marks Verification</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                    Portal Active
                  </span>
                </div>

                <form onSubmit={handleQuickSearch} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Roll Number <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 101"
                      value={quickRoll}
                      onChange={(e) => setQuickRoll(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Student Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Alexander Wright"
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold rounded-lg text-sm transition flex items-center justify-center gap-2 shadow-md shadow-indigo-950"
                  >
                    <Search className="w-4 h-4" />
                    <span>VIEW RESULT</span>
                  </button>

                  <div className="pt-2 text-center">
                    <p className="text-[11px] text-slate-400">
                      Sample student to test:{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setQuickRoll('101');
                          setQuickName('Alexander Wright');
                        }}
                        className="text-amber-400 hover:underline font-semibold"
                      >
                        Roll 101 (Alexander Wright)
                      </button>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. IMPORTANT NOTICE BANNER */}
      {importantNotice && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-amber-500/10 border-l-4 border-amber-500 p-4 rounded-r-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                    Important Notice
                  </span>
                  <span className="text-xs text-slate-500">{importantNotice.notice_date}</span>
                </div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                  {importantNotice.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 line-clamp-1 mt-0.5">
                  {importantNotice.description}
                </p>
              </div>
            </div>
            <button
              onClick={() => onOpenNotice(importantNotice)}
              className="shrink-0 text-xs font-bold text-amber-700 hover:text-amber-800 underline flex items-center gap-1"
            >
              Read Full Notice
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 3. LATEST NOTICES & TIME TABLE SHORTCUT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Latest Notices Card */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">LATEST NOTICES</h2>
                  <p className="text-xs text-slate-500">Official circulars, academic events and updates</p>
                </div>
              </div>
              <button
                onClick={() => onNavigate('notices')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                View All
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {latestNotices.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">No active notices published.</div>
              ) : (
                latestNotices.map((notice) => (
                  <div
                    key={notice.notice_id}
                    onClick={() => onOpenNotice(notice)}
                    className="py-3.5 flex items-start justify-between gap-4 group cursor-pointer hover:bg-slate-50/80 px-2 rounded-lg transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {notice.important && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                            IMPORTANT
                          </span>
                        )}
                        <span className="text-xs text-slate-500">{notice.notice_date}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                        {notice.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-1">{notice.description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-2" />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Links & Information */}
          <div className="lg:col-span-4 space-y-6">
            {/* Timetable Fast Card */}
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-indigo-800/40">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/30 flex items-center justify-center text-amber-400 mb-4">
                <CalendarDays className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold mb-1">Class Schedules</h3>
              <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                Check day-wise subject periods, faculty assignments, and laboratory hours for Class 1 to 12.
              </p>
              <button
                onClick={() => onNavigate('timetable')}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg transition flex items-center justify-center gap-2"
              >
                <span>OPEN TIME TABLE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Principal Note Box */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">
                Institutional Message
              </h3>
              <p className="text-xs text-slate-600 italic leading-relaxed mb-4">
                "Our commitment is to nurture curiosity, foster resilience, and provide transparent assessment systems that celebrate each student's unique potential."
              </p>
              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs">
                  {settings.principal_name ? settings.principal_name.charAt(0) : 'P'}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{settings.principal_name}</div>
                  <div className="text-[11px] text-slate-500">Head of Institution</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

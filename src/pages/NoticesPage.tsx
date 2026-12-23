import React, { useState } from 'react';
import {
  Bell,
  Search,
  Calendar,
  AlertCircle,
  ExternalLink,
  FileText,
  X,
  ChevronRight,
} from 'lucide-react';
import { Notice, SchoolSettings } from '../types';

interface NoticesPageProps {
  settings: SchoolSettings;
  notices: Notice[];
  selectedNotice: Notice | null;
  onSelectNotice: (notice: Notice | null) => void;
}

export const NoticesPage: React.FC<NoticesPageProps> = ({
  settings,
  notices,
  selectedNotice,
  onSelectNotice,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'IMPORTANT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const publishedNotices = notices.filter((n) => n.published);

  const filteredNotices = publishedNotices.filter((n) => {
    if (filter === 'IMPORTANT' && !n.important) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
          <Bell className="w-4 h-4 text-amber-600" />
          <span>Official Circulars</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          School Notice Board
        </h1>
        <p className="text-sm text-slate-600">
          Stay updated with official academic circulars, exam schedules, institutional holidays, and extracurricular announcements.
        </p>
      </div>

      {/* Controls & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Filter buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex-1 sm:flex-none ${
              filter === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Notices ({publishedNotices.length})
          </button>
          <button
            onClick={() => setFilter('IMPORTANT')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex-1 sm:flex-none flex items-center justify-center gap-1.5 ${
              filter === 'IMPORTANT'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Important Only ({publishedNotices.filter((n) => n.important).length})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search circulars..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Notices Grid */}
      {filteredNotices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-md mx-auto space-y-3">
          <Bell className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Notices Found</h3>
          <p className="text-xs text-slate-500">
            No matching circulars or announcements were found for your search query.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNotices.map((notice) => (
            <div
              key={notice.notice_id}
              onClick={() => onSelectNotice(notice)}
              className={`bg-white rounded-2xl border p-6 flex flex-col justify-between hover:shadow-md transition-all cursor-pointer group ${
                notice.important
                  ? 'border-amber-300 ring-1 ring-amber-200/60 bg-gradient-to-b from-amber-50/20 to-white'
                  : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {notice.notice_date}
                  </span>
                  {notice.important && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-amber-500 text-slate-950 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Important
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition line-clamp-2">
                  {notice.title}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {notice.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-600 flex items-center gap-1 group-hover:underline">
                  Read Circular
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
                {notice.attachment_url && (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-indigo-500" />
                    Doc attached
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">Official Institutional Circular</span>
              </div>
              <button
                onClick={() => onSelectNotice(null)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Close notice details modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                  Ref: {selectedNotice.notice_id}
                </span>
                <span className="text-xs text-slate-500">Issued: {selectedNotice.notice_date}</span>
                {selectedNotice.important && (
                  <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                    Important
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {selectedNotice.title}
              </h2>

              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line py-2 border-y border-slate-100">
                {selectedNotice.description}
              </div>

              {selectedNotice.attachment_url && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <span>Official Document Attachment</span>
                  </div>
                  <a
                    href={selectedNotice.attachment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 underline"
                  >
                    Open Document
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="text-xs text-slate-400 pt-2 flex justify-between">
                <span>Authorized by: Office of the Principal</span>
                <span>{settings.school_name}</span>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => onSelectNotice(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

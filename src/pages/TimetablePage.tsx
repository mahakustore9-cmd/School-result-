import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Clock,
  BookOpen,
  Filter,
  CheckCircle2,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { SchoolSettings, TimetableEntry } from '../types';
import { api } from '../services/api';

interface TimetablePageProps {
  settings: SchoolSettings;
}

export const TimetablePage: React.FC<TimetablePageProps> = ({ settings }) => {
  const [selectedClass, setSelectedClass] = useState<string>('Class 10');
  const [selectedSection, setSelectedSection] = useState<string>('A');
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const classes = [
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12',
  ];
  const sections = ['A', 'B', 'C', 'D'];

  const periodTimings = [
    { period: 'Period 1', time: '08:30 - 09:15 AM' },
    { period: 'Period 2', time: '09:15 - 10:00 AM' },
    { period: 'Period 3', time: '10:00 - 10:45 AM' },
    { period: 'Break', time: '10:45 - 11:15 AM (Recess)' },
    { period: 'Period 4', time: '11:15 - 12:00 PM' },
    { period: 'Period 5', time: '12:00 - 12:45 PM' },
    { period: 'Period 6', time: '12:45 - 01:30 PM' },
    { period: 'Period 7', time: '01:30 - 02:15 PM' },
  ];

  useEffect(() => {
    loadTimetable();
  }, [selectedClass, selectedSection]);

  const loadTimetable = async () => {
    setLoading(true);
    try {
      const resp = await api.getTimetable(selectedClass, selectedSection);
      if (resp.success && resp.data) {
        setTimetable(resp.data);
      } else {
        setTimetable([]);
      }
    } catch {
      setTimetable([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Page Title */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold uppercase tracking-wider">
          <CalendarDays className="w-4 h-4 text-indigo-600" />
          <span>Academic Schedules</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          School Time Table
        </h1>
        <p className="text-sm text-slate-600">
          Select your class and section to view weekly instructional hours, lab rotations, and assigned teachers.
        </p>
      </div>

      {/* Class & Section Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {classes.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Section:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {sections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>Standard Hours: 08:30 AM - 02:15 PM</span>
        </div>
      </div>

      {/* Timetable Table or Cards */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mb-3" />
          <div className="text-sm font-medium text-slate-600">Loading schedule...</div>
        </div>
      ) : timetable.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-lg mx-auto space-y-3">
          <AlertCircle className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Timetable Scheduled</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            There is currently no published timetable for {selectedClass} - Section {selectedSection}.
            Please verify with your class mentor or choose another class (e.g. Class 10 - Section A).
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Desktop Matrix View */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <span className="font-bold text-sm">
                Weekly Class Routine: {selectedClass} - Section {selectedSection}
              </span>
              <span className="text-xs text-amber-400 font-semibold">
                Session {settings.academic_session || '2024-2025'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="py-3 px-4 w-28 uppercase tracking-wider">Day</th>
                    <th className="py-3 px-3">Period 1<div className="text-[10px] text-slate-500 font-normal">08:30-09:15</div></th>
                    <th className="py-3 px-3">Period 2<div className="text-[10px] text-slate-500 font-normal">09:15-10:00</div></th>
                    <th className="py-3 px-3">Period 3<div className="text-[10px] text-slate-500 font-normal">10:00-10:45</div></th>
                    <th className="py-3 px-2 bg-slate-200/60 text-center w-16 text-slate-600">Break<div className="text-[9px] font-normal">10:45-11:15</div></th>
                    <th className="py-3 px-3">Period 4<div className="text-[10px] text-slate-500 font-normal">11:15-12:00</div></th>
                    <th className="py-3 px-3">Period 5<div className="text-[10px] text-slate-500 font-normal">12:00-12:45</div></th>
                    <th className="py-3 px-3">Period 6<div className="text-[10px] text-slate-500 font-normal">12:45-01:30</div></th>
                    <th className="py-3 px-3">Period 7<div className="text-[10px] text-slate-500 font-normal">01:30-02:15</div></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {timetable.map((row, idx) => (
                    <tr key={row.timetable_id || idx} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-bold text-slate-900 bg-slate-50/50">
                        {row.day}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_1 || '-'}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_2 || '-'}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_3 || '-'}</td>
                      <td className="py-3 px-2 bg-slate-100 text-center text-[11px] font-semibold text-slate-500">
                        Lunch
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_4 || '-'}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_5 || '-'}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_6 || '-'}</td>
                      <td className="py-3 px-3 font-medium text-slate-800">{row.period_7 || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Day-Card View */}
          <div className="lg:hidden space-y-4">
            {timetable.map((entry) => (
              <div
                key={entry.timetable_id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
                  <span className="font-bold text-sm">{entry.day}</span>
                  <span className="text-xs text-amber-400">Class {entry.class} - {entry.section}</span>
                </div>
                <div className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 1 (08:30):</span>
                    <span className="font-semibold text-slate-900">{entry.period_1 || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 2 (09:15):</span>
                    <span className="font-semibold text-slate-900">{entry.period_2 || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 3 (10:00):</span>
                    <span className="font-semibold text-slate-900">{entry.period_3 || '-'}</span>
                  </div>
                  <div className="py-1 text-center bg-slate-50 rounded text-slate-500 font-medium text-[11px]">
                    Recess / Lunch Break (10:45 - 11:15 AM)
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 4 (11:15):</span>
                    <span className="font-semibold text-slate-900">{entry.period_4 || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 5 (12:00):</span>
                    <span className="font-semibold text-slate-900">{entry.period_5 || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Period 6 (12:45):</span>
                    <span className="font-semibold text-slate-900">{entry.period_6 || '-'}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500 font-medium">Period 7 (01:30):</span>
                    <span className="font-semibold text-slate-900">{entry.period_7 || '-'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

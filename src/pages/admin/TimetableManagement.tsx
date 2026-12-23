import React, { useState, useEffect } from 'react';
import {
  CalendarDays,
  Plus,
  Trash2,
  Edit2,
  X,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { TimetableEntry, SchoolSettings } from '../../types';
import { api } from '../../services/api';

interface TimetableManagementProps {
  settings: SchoolSettings;
}

export const TimetableManagement: React.FC<TimetableManagementProps> = ({ settings }) => {
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null);

  // Form states
  const [academicSession, setAcademicSession] = useState(settings.academic_session || '2024-2025');
  const [entryClass, setEntryClass] = useState('Class 10');
  const [section, setSection] = useState('A');
  const [day, setDay] = useState<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'>('Monday');
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');
  const [p4, setP4] = useState('');
  const [p5, setP5] = useState('');
  const [p6, setP6] = useState('');
  const [p7, setP7] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const classes = [
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12',
  ];
  const sections = ['A', 'B', 'C', 'D'];
  const days: Array<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'> = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
  ];

  useEffect(() => {
    loadTimetable();
  }, []);

  const loadTimetable = async () => {
    setLoading(true);
    try {
      const resp = await api.getAllTimetable();
      if (resp.success && resp.data) {
        setTimetable(resp.data);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingEntry(null);
    setAcademicSession(settings.academic_session || '2024-2025');
    setEntryClass('Class 10');
    setSection('A');
    setDay('Monday');
    setP1('Mathematics');
    setP2('Science');
    setP3('English Literature');
    setP4('Social Studies');
    setP5('Computer Science');
    setP6('Physical Education');
    setP7('Library / Clubs');
    setFormError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (t: TimetableEntry) => {
    setEditingEntry(t);
    setAcademicSession(t.academic_session);
    setEntryClass(t.class);
    setSection(t.section);
    setDay(t.day);
    setP1(t.period_1 || '');
    setP2(t.period_2 || '');
    setP3(t.period_3 || '');
    setP4(t.period_4 || '');
    setP5(t.period_5 || '');
    setP6(t.period_6 || '');
    setP7(t.period_7 || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      if (editingEntry) {
        const resp = await api.updateTimetable({
          timetable_id: editingEntry.timetable_id,
          academic_session: academicSession,
          class: entryClass,
          section,
          day,
          period_1: p1,
          period_2: p2,
          period_3: p3,
          period_4: p4,
          period_5: p5,
          period_6: p6,
          period_7: p7,
        });
        if (resp.success) {
          setModalOpen(false);
          await loadTimetable();
        } else {
          setFormError(resp.message || 'Failed to update timetable.');
        }
      } else {
        const resp = await api.addTimetable({
          academic_session: academicSession,
          class: entryClass,
          section,
          day,
          period_1: p1,
          period_2: p2,
          period_3: p3,
          period_4: p4,
          period_5: p5,
          period_6: p6,
          period_7: p7,
        });
        if (resp.success) {
          setModalOpen(false);
          await loadTimetable();
        } else {
          setFormError(resp.message || 'Failed to create timetable.');
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirmId(null);
    const resp = await api.deleteTimetable(id);
    if (resp.success) {
      await loadTimetable();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Class Timetable Management</h2>
          <p className="text-xs text-slate-500">Configure daily instruction schedules for Period 1 to 7</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>ADD TIMETABLE ENTRY</span>
        </button>
      </div>

      {/* Timetable Entries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-bold">
                <th className="py-3 px-4">Class</th>
                <th className="py-3 px-4">Day</th>
                <th className="py-3 px-3">Period 1</th>
                <th className="py-3 px-3">Period 2</th>
                <th className="py-3 px-3">Period 3</th>
                <th className="py-3 px-3">Period 4</th>
                <th className="py-3 px-3">Period 5</th>
                <th className="py-3 px-3">Period 6</th>
                <th className="py-3 px-3">Period 7</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    Loading timetable schedules...
                  </td>
                </tr>
              ) : timetable.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    No timetable entries scheduled. Click "Add Timetable Entry" above.
                  </td>
                </tr>
              ) : (
                timetable.map((t) => (
                  <tr key={t.timetable_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {t.class} - {t.section}
                    </td>
                    <td className="py-3 px-4 font-bold text-indigo-700">{t.day}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_1 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_2 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_3 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_4 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_5 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_6 || '-'}</td>
                    <td className="py-3 px-3 text-slate-700">{t.period_7 || '-'}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEdit(t)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          title="Edit Timetable"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(t.timetable_id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Timetable"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between sticky top-0 z-20">
              <h3 className="font-bold text-sm">
                {editingEntry ? 'Edit Class Timetable' : 'Add Class Timetable Day Schedule'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Class</label>
                  <select
                    value={entryClass}
                    onChange={(e) => setEntryClass(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {classes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Section</label>
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {sections.map((s) => (
                      <option key={s} value={s}>Section {s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Day</label>
                  <select
                    value={day}
                    onChange={(e) => setDay(e.target.value as typeof day)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {days.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-800 uppercase tracking-wide block mb-2">
                  Period Assignments (Subject & Teacher)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 1 (08:30 - 09:15 AM)</label>
                    <input
                      type="text"
                      value={p1}
                      onChange={(e) => setP1(e.target.value)}
                      placeholder="e.g. Mathematics (Mr. Vance)"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 2 (09:15 - 10:00 AM)</label>
                    <input
                      type="text"
                      value={p2}
                      onChange={(e) => setP2(e.target.value)}
                      placeholder="e.g. Science Physics (Dr. Ray)"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 3 (10:00 - 10:45 AM)</label>
                    <input
                      type="text"
                      value={p3}
                      onChange={(e) => setP3(e.target.value)}
                      placeholder="e.g. English Lit (Ms. Clare)"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 4 (11:15 - 12:00 PM)</label>
                    <input
                      type="text"
                      value={p4}
                      onChange={(e) => setP4(e.target.value)}
                      placeholder="e.g. Social Studies (Mr. Clark)"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 5 (12:00 - 12:45 PM)</label>
                    <input
                      type="text"
                      value={p5}
                      onChange={(e) => setP5(e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Period 6 (12:45 - 01:30 PM)</label>
                    <input
                      type="text"
                      value={p6}
                      onChange={(e) => setP6(e.target.value)}
                      placeholder="e.g. Art & Craft Studio"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Period 7 (01:30 - 02:15 PM)</label>
                    <input
                      type="text"
                      value={p7}
                      onChange={(e) => setP7(e.target.value)}
                      placeholder="e.g. Sports & Physical Ed"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg shadow-sm"
                >
                  {saving ? 'Saving...' : editingEntry ? 'Update Timetable' : 'Save Timetable'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Timetable Entry?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove this day schedule?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

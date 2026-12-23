import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Plus,
  Search,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  AlertCircle,
  X,
  PlusCircle,
  Download,
} from 'lucide-react';
import { Result, Student, SchoolSettings } from '../../types';
import { api } from '../../services/api';
import {
  calculatePercentage,
  calculateGrade,
  determineResultStatus,
} from '../../utils/academic';

interface ResultsManagementProps {
  settings: SchoolSettings;
}

interface SubjectEntry {
  subject: string;
  max_marks: number;
  obtained_marks: number;
}

export const ResultsManagement: React.FC<ResultsManagementProps> = ({ settings }) => {
  const [results, setResults] = useState<Result[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [examFilter, setExamFilter] = useState('');

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [examName, setExamName] = useState('Annual Examination 2024-25');
  const [academicSession, setAcademicSession] = useState(settings.academic_session || '2024-2025');
  const [published, setPublished] = useState(true);
  const [subjects, setSubjects] = useState<SubjectEntry[]>([
    { subject: 'English Language & Lit.', max_marks: 100, obtained_marks: 85 },
    { subject: 'Mathematics (Standard)', max_marks: 100, obtained_marks: 90 },
    { subject: 'Science (Physics, Chem, Bio)', max_marks: 100, obtained_marks: 88 },
    { subject: 'Social Studies', max_marks: 100, obtained_marks: 82 },
    { subject: 'Computer Applications', max_marks: 100, obtained_marks: 92 },
  ]);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resResp, stuResp] = await Promise.all([
        api.getResults(),
        api.searchStudents(),
      ]);
      if (resResp.success && resResp.data) setResults(resResp.data);
      if (stuResp.success && stuResp.data) {
        setStudents(stuResp.data);
        if (stuResp.data.length > 0) setSelectedStudentId(stuResp.data[0].student_id);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    if (students.length > 0) {
      setSelectedStudentId(students[0].student_id);
    }
    setExamName('Annual Examination 2024-25');
    setAcademicSession(settings.academic_session || '2024-2025');
    setPublished(true);
    setSubjects([
      { subject: 'English Language & Lit.', max_marks: 100, obtained_marks: 85 },
      { subject: 'Mathematics (Standard)', max_marks: 100, obtained_marks: 90 },
      { subject: 'Science (Physics, Chem, Bio)', max_marks: 100, obtained_marks: 88 },
      { subject: 'Social Studies', max_marks: 100, obtained_marks: 82 },
      { subject: 'Computer Applications', max_marks: 100, obtained_marks: 92 },
    ]);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubjectChange = (index: number, field: keyof SubjectEntry, value: string | number) => {
    const updated = [...subjects];
    if (field === 'subject') {
      updated[index].subject = String(value);
    } else {
      updated[index][field] = Number(value) || 0;
    }
    setSubjects(updated);
  };

  const handleAddSubjectRow = () => {
    setSubjects([...subjects, { subject: 'General Knowledge / Additional', max_marks: 100, obtained_marks: 80 }]);
  };

  const handleRemoveSubjectRow = (index: number) => {
    if (subjects.length <= 1) return;
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  // Real-time calculations
  const totalMax = subjects.reduce((sum, s) => sum + (Number(s.max_marks) || 0), 0);
  const totalObt = subjects.reduce((sum, s) => sum + (Number(s.obtained_marks) || 0), 0);
  const calculatedPct = calculatePercentage(totalObt, totalMax);
  const calculatedGrade = calculateGrade(calculatedPct).grade;
  const calculatedStatus = determineResultStatus(subjects);

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.student_id === selectedStudentId);
    if (!student) {
      setFormError('Please select a student.');
      return;
    }

    if (!examName.trim() || subjects.length === 0) {
      setFormError('Exam name and at least one subject are required.');
      return;
    }

    setSaving(true);
    setFormError(null);

    try {
      const resp = await api.addResult({
        student,
        exam_name: examName.trim(),
        academic_session: academicSession,
        subjects,
        published,
      });

      if (resp.success) {
        setModalOpen(false);
        await loadData();
      } else {
        setFormError(resp.message || 'Failed to save examination result.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (resultId: string, currentStatus: boolean) => {
    const resp = await api.publishResult(resultId, !currentStatus);
    if (resp.success) {
      setResults(
        results.map((r) => (r.result_id === resultId ? { ...r, published: !currentStatus } : r))
      );
    }
  };

  const handleDelete = async (resultId: string) => {
    setDeleteConfirmId(null);
    const resp = await api.deleteResult(resultId);
    if (resp.success) {
      setResults(results.filter((r) => r.result_id !== resultId));
    }
  };

  const filteredResults = results.filter((r) => {
    if (classFilter && r.class !== classFilter) return false;
    if (examFilter && r.exam_name !== examFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.student_name.toLowerCase().includes(q) ||
        r.roll_no.toLowerCase().includes(q) ||
        r.result_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Academic Examination Results</h2>
          <p className="text-xs text-slate-500">Record subject marks, calculate rankings, and publish marksheets</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>CREATE NEW RESULT</span>
        </button>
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
              placeholder="Search by student, roll, result ID..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700"
          >
            <option value="">All Examinations</option>
            <option value="Annual Examination 2024-25">Annual Examination 2024-25</option>
            <option value="Mid-Term Examination 2024-25">Mid-Term Examination 2024-25</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Results: <span className="font-bold text-slate-900">{filteredResults.length}</span>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white font-bold">
                <th className="py-3 px-4">Roll</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Class & Sec</th>
                <th className="py-3 px-4">Examination</th>
                <th className="py-3 px-4 text-center">Marks</th>
                <th className="py-3 px-4 text-center">Score</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Published</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Loading examination results...
                  </td>
                </tr>
              ) : filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No results found.
                  </td>
                </tr>
              ) : (
                filteredResults.map((r) => (
                  <tr key={r.result_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-bold text-slate-900">{r.roll_no}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <div>{r.student_name}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{r.result_id}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {r.class} - {r.section}
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{r.exam_name}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900">
                      {r.obtained_marks} / {r.total_marks}
                    </td>
                    <td className="py-3 px-4 text-center font-extrabold text-indigo-700">
                      {r.percentage}% ({r.grade})
                    </td>
                    <td className="py-3 px-4 text-center">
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
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleTogglePublish(r.result_id, r.published)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition ${
                          r.published
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}
                        title="Click to toggle publish status"
                      >
                        {r.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{r.published ? 'Live' : 'Draft'}</span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setDeleteConfirmId(r.result_id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Result"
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

      {/* Create Result Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between sticky top-0 z-20">
              <h3 className="font-bold text-sm">Create New Student Result</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveResult} className="p-6 space-y-5 text-xs">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Student Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Select Enrolled Student <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        Roll {s.roll_no}: {s.student_name} ({s.class} - {s.section})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    Academic Session
                  </label>
                  <input
                    type="text"
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Examination Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                  placeholder="e.g. Annual Examination 2024-25"
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Subject-Wise Mark Entry Table */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wide">
                    Subject Marks Breakdown
                  </span>
                  <button
                    type="button"
                    onClick={handleAddSubjectRow}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Add Subject</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {subjects.map((sub, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={sub.subject}
                        onChange={(e) => handleSubjectChange(idx, 'subject', e.target.value)}
                        placeholder="Subject name"
                        required
                        className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-800"
                      />
                      <div className="w-24">
                        <input
                          type="number"
                          value={sub.max_marks}
                          onChange={(e) => handleSubjectChange(idx, 'max_marks', e.target.value)}
                          placeholder="Max"
                          className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-center font-medium"
                        />
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          value={sub.obtained_marks}
                          onChange={(e) => handleSubjectChange(idx, 'obtained_marks', e.target.value)}
                          placeholder="Obtained"
                          className="w-full px-2 py-1.5 bg-white border border-indigo-400 rounded-lg text-xs text-center font-bold text-indigo-700"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubjectRow(idx)}
                        disabled={subjects.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Automatic Calculation Preview Box */}
              <div className="bg-slate-100 rounded-xl p-4 border border-slate-300 space-y-2">
                <span className="font-bold text-slate-700 block uppercase text-[11px]">
                  Automatic Real-Time Computations
                </span>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase">Total Max</span>
                    <span className="font-bold text-slate-900">{totalMax}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase">Obtained</span>
                    <span className="font-bold text-slate-900">{totalObt}</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase">Percentage</span>
                    <span className="font-black text-indigo-700">{calculatedPct}%</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-slate-200">
                    <span className="text-[10px] text-slate-500 block uppercase">Grade & Status</span>
                    <span className={`font-black text-xs ${calculatedStatus === 'PASS' ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {calculatedGrade} ({calculatedStatus})
                    </span>
                  </div>
                </div>
              </div>

              {/* Published Toggle */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="font-bold text-slate-800">
                  Publish Result Immediately (Make visible to student on public portal)
                </span>
              </label>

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
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg shadow-sm"
                >
                  {saving ? 'Saving...' : 'Save & Store Marksheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Result Record?</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to delete this result and all associated subject marks? This cannot be undone.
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
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

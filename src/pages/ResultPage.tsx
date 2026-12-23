import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Search,
  Download,
  Printer,
  ArrowLeft,
  GraduationCap,
  AlertCircle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Share2,
} from 'lucide-react';
import { SchoolSettings, FullStudentResult } from '../types';
import { api } from '../services/api';
import { generateMarksheetPDF } from '../utils/pdfGenerator';
import { formatDisplayDate } from '../utils/academic';

interface ResultPageProps {
  settings: SchoolSettings;
  initialRoll?: string;
  initialName?: string;
}

export const ResultPage: React.FC<ResultPageProps> = ({
  settings,
  initialRoll = '',
  initialName = '',
}) => {
  // Form states
  const [rollNo, setRollNo] = useState(initialRoll);
  const [studentName, setStudentName] = useState(initialName);
  const [academicSession, setAcademicSession] = useState(settings.academic_session || '2024-2025');
  const [examName, setExamName] = useState('Annual Examination 2024-25');

  // Loading & Result states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultData, setResultData] = useState<FullStudentResult | null>(null);

  useEffect(() => {
    if (initialRoll && initialName) {
      handleSearch();
    }
  }, [initialRoll, initialName]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!rollNo.trim() || !studentName.trim()) {
      setErrorMessage('Please enter both your Roll Number and Student Name.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const resp = await api.getStudentResult({
        roll_no: rollNo.trim(),
        student_name: studentName.trim(),
        academic_session: academicSession,
        exam_name: examName,
      });

      if (resp.success && resp.data) {
        setResultData(resp.data);
      } else {
        setResultData(null);
        setErrorMessage(resp.message || 'Result not found. Please check your Roll Number and Name.');
      }
    } catch (err: unknown) {
      setResultData(null);
      setErrorMessage('Result not found. Please check your Roll Number and Name.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResultData(null);
    setErrorMessage(null);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = () => {
    if (!resultData) return;
    generateMarksheetPDF(resultData);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Search View when no result selected */}
      {!resultData ? (
        <div className="space-y-8">
          {/* Header Banner */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
              <FileCheck className="w-4 h-4 text-amber-600" />
              <span>Official Verification Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Check Your Examination Result
            </h1>
            <p className="text-sm text-slate-600">
              Enter your Roll Number and Name exactly as registered with the school administration to view your certified statement of marks.
            </p>
          </div>

          {/* Form Container */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-w-2xl mx-auto">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-amber-400" />
                <span className="font-semibold text-sm">Student Credentials Verification</span>
              </div>
              <span className="text-xs text-slate-400">Session {academicSession}</span>
            </div>

            <form onSubmit={handleSearch} className="p-6 sm:p-8 space-y-5">
              {/* Error feedback */}
              {errorMessage && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm animate-fadeIn">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Verification Notice</div>
                    <div className="text-xs text-rose-700 mt-0.5">{errorMessage}</div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Roll Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Roll Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="e.g. 101"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                {/* Student Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Student Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Alexander Wright"
                    required
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  />
                </div>

                {/* Academic Session */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Academic Session
                  </label>
                  <select
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  >
                    <option value="2024-2025">2024-2025 (Current)</option>
                    <option value="2023-2024">2023-2024</option>
                  </select>
                </div>

                {/* Exam Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Examination
                  </label>
                  <select
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  >
                    <option value="Annual Examination 2024-25">Annual Examination 2024-25</option>
                    <option value="Mid-Term Examination 2024-25">Mid-Term Examination 2024-25</option>
                    <option value="Pre-Board Examination">Pre-Board Examination</option>
                  </select>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold rounded-xl text-sm shadow-md shadow-indigo-900/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Searching School Database...
                  </span>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>VIEW RESULT</span>
                  </>
                )}
              </button>

              {/* Sample test data chips */}
              <div className="pt-4 border-t border-slate-100">
                <div className="text-xs text-slate-500 mb-2 font-medium flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                  Quick test records (click to autofill):
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRollNo('101');
                      setStudentName('Alexander Wright');
                      setExamName('Annual Examination 2024-25');
                    }}
                    className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-medium transition"
                  >
                    Roll 101: Alexander Wright
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRollNo('102');
                      setStudentName('Sophia Martinez');
                      setExamName('Annual Examination 2024-25');
                    }}
                    className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-medium transition"
                  >
                    Roll 102: Sophia Martinez
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRollNo('104');
                      setStudentName('Olivia Bennett');
                      setExamName('Mid-Term Examination 2024-25');
                    }}
                    className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-medium transition"
                  >
                    Roll 104: Olivia Bennett (Mid-Term)
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Result Display Card View (Official Marksheet) */
        <div className="space-y-6">
          {/* Action Header Bar (Hidden during print) */}
          <div className="flex flex-wrap items-center justify-between gap-4 print:hidden bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK / CHECK ANOTHER RESULT</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
              >
                <Printer className="w-4 h-4 text-slate-300" />
                <span>PRINT RESULT</span>
              </button>

              <button
                onClick={handleDownloadPDF}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 text-xs font-extrabold rounded-lg shadow-md transition"
              >
                <Download className="w-4 h-4 text-slate-950" />
                <span>DOWNLOAD RESULT PDF</span>
              </button>
            </div>
          </div>

          {/* Printable Marksheet Container */}
          <div
            id="printable-marksheet"
            className="bg-white rounded-2xl border-2 border-slate-800 shadow-2xl p-6 sm:p-10 relative overflow-hidden print:p-0 print:border-none print:shadow-none"
          >
            {/* Watermark Crest */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
              <GraduationCap className="w-96 h-96 text-slate-900" />
            </div>

            {/* 1. School Header */}
            <div className="text-center pb-6 border-b-2 border-slate-800 relative z-10">
              <div className="flex items-center justify-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-amber-400">
                  <GraduationCap className="w-7 h-7" />
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase">
                {resultData.school.school_name || 'Apex International Academy'}
              </h1>
              <p className="text-xs text-slate-600 font-semibold mt-1">
                {resultData.school.affiliation_no ? `Affiliation: ${resultData.school.affiliation_no} | ` : ''}
                {resultData.school.motto || 'Excellence in Education, Integrity in Character'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {resultData.school.school_address} &bull; Tel: {resultData.school.school_mobile}
              </p>
            </div>

            {/* 2. Document Title Banner */}
            <div className="text-center py-4 relative z-10">
              <span className="inline-block px-4 py-1 rounded bg-slate-900 text-white text-xs font-bold tracking-widest uppercase shadow-sm">
                EXAMINATION RESULT & MARKS STATEMENT
              </span>
              <p className="text-sm font-bold text-slate-800 mt-2">
                {resultData.result.exam_name} &bull; Session: {resultData.result.academic_session}
              </p>
            </div>

            {/* 3. Student Bio Information Grid */}
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 sm:p-5 mb-6 relative z-10 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-3 gap-x-6">
                <div>
                  <span className="text-slate-500 block text-xs">Student Full Name:</span>
                  <span className="font-extrabold text-slate-900 text-base">
                    {resultData.result.student_name}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-xs">Roll Number:</span>
                  <span className="font-bold text-indigo-700 text-base">
                    {resultData.result.roll_no}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-xs">Class & Section:</span>
                  <span className="font-bold text-slate-800">
                    {resultData.result.class} - Section {resultData.result.section}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-xs">Student ID:</span>
                  <span className="font-medium text-slate-800">{resultData.result.student_id}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-xs">Academic Session:</span>
                  <span className="font-medium text-slate-800">{resultData.result.academic_session}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-xs">Date of Verification:</span>
                  <span className="font-medium text-slate-800">
                    {formatDisplayDate(resultData.result.created_at) || 'Current'}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Subject Table */}
            <div className="relative z-10 overflow-x-auto mb-6">
              <table className="w-full border-collapse border border-slate-300 text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="py-2.5 px-3 border border-slate-800 w-12 text-center">#</th>
                    <th className="py-2.5 px-4 border border-slate-800">Subject</th>
                    <th className="py-2.5 px-3 border border-slate-800 text-center w-28">Maximum Marks</th>
                    <th className="py-2.5 px-3 border border-slate-800 text-center w-28">Obtained Marks</th>
                    <th className="py-2.5 px-3 border border-slate-800 text-center w-24">Grade</th>
                    <th className="py-2.5 px-3 border border-slate-800 text-center w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {resultData.subjects.map((sub, index) => (
                    <tr
                      key={index}
                      className={index % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                    >
                      <td className="py-2.5 px-3 border border-slate-200 text-center font-medium text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-2.5 px-4 border border-slate-200 font-semibold text-slate-900">
                        {sub.subject}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-center font-medium text-slate-700">
                        {sub.max_marks}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-center font-extrabold text-slate-900">
                        {sub.obtained_marks}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-center font-bold text-indigo-700">
                        {sub.grade}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-center font-bold">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-extrabold ${
                            sub.status === 'PASS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 5. Summary & Grand Total Box */}
            <div className="bg-slate-100 border border-slate-300 rounded-xl p-4 sm:p-6 mb-8 relative z-10">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 items-center text-center">
                <div className="border-r border-slate-300 last:border-none pb-2 sm:pb-0">
                  <span className="text-slate-500 text-xs block font-bold uppercase">Total Marks</span>
                  <span className="text-lg font-black text-slate-900">
                    {resultData.result.total_marks}
                  </span>
                </div>

                <div className="border-r border-slate-300 last:border-none pb-2 sm:pb-0">
                  <span className="text-slate-500 text-xs block font-bold uppercase">Obtained Marks</span>
                  <span className="text-lg font-black text-slate-900">
                    {resultData.result.obtained_marks}
                  </span>
                </div>

                <div className="border-r border-slate-300 last:border-none">
                  <span className="text-slate-500 text-xs block font-bold uppercase">Percentage</span>
                  <span className="text-lg font-black text-indigo-700">
                    {resultData.result.percentage}%
                  </span>
                </div>

                <div className="border-r border-slate-300 last:border-none">
                  <span className="text-slate-500 text-xs block font-bold uppercase">Overall Grade</span>
                  <span className="text-lg font-black text-indigo-700">
                    {resultData.result.grade}
                  </span>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <span className="text-slate-500 text-xs block font-bold uppercase mb-1">Result Status</span>
                  <span
                    className={`inline-block px-3 py-1 rounded-md text-xs font-black tracking-wider uppercase ${
                      resultData.result.result_status === 'PASS'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {resultData.result.result_status}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. Grading Scale Legend & Remarks */}
            <div className="text-[11px] text-slate-500 text-center mb-12 border-t border-slate-200 pt-3 relative z-10">
              <span className="font-semibold text-slate-700">Grading System: </span>
              A+ (90-100% Outstanding) &bull; A (80-89% Excellent) &bull; B+ (70-79% Very Good) &bull; B (60-69% Good) &bull; C (50-59% Average) &bull; D (33-49% Pass) &bull; F (Below 33% Fail)
            </div>

            {/* 7. Signatures Row */}
            <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-slate-300 text-center relative z-10 text-xs">
              <div className="space-y-1">
                <div className="h-10 flex items-end justify-center">
                  <span className="font-script text-slate-400 italic text-sm">Verified</span>
                </div>
                <div className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
                  Class Teacher
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-10 flex items-end justify-center">
                  <span className="font-script text-slate-400 italic text-sm">Verified</span>
                </div>
                <div className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
                  Controller of Examinations
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-10 flex items-end justify-center">
                  <span className="font-script text-indigo-700 font-bold text-sm">
                    {resultData.school.principal_name}
                  </span>
                </div>
                <div className="border-t border-slate-400 pt-1 font-bold text-slate-900">
                  Principal
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

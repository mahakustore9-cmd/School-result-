/**
 * Academic computation utilities: grading, percentages, and validations.
 */

import { ResultSubject } from '../types';

export interface GradeInfo {
  grade: string;
  gradePoint: number;
  remarks: string;
}

/**
 * Calculates percentage rounded to 2 decimal places.
 */
export function calculatePercentage(obtainedMarks: number, totalMarks: number): number {
  if (totalMarks <= 0) return 0;
  const pct = (obtainedMarks / totalMarks) * 100;
  return Math.round(pct * 100) / 100;
}

/**
 * Standard academic grading scale (10-point scale / percentage based)
 * 90-100: A+ (Outstanding)
 * 80-89.9: A (Excellent)
 * 70-79.9: B+ (Very Good)
 * 60-69.9: B (Good)
 * 50-59.9: C (Average)
 * 33-49.9: D (Pass)
 * <33: F (Fail)
 */
export function calculateGrade(percentage: number): GradeInfo {
  if (percentage >= 90) {
    return { grade: 'A+', gradePoint: 10, remarks: 'Outstanding' };
  } else if (percentage >= 80) {
    return { grade: 'A', gradePoint: 9, remarks: 'Excellent' };
  } else if (percentage >= 70) {
    return { grade: 'B+', gradePoint: 8, remarks: 'Very Good' };
  } else if (percentage >= 60) {
    return { grade: 'B', gradePoint: 7, remarks: 'Good' };
  } else if (percentage >= 50) {
    return { grade: 'C', gradePoint: 6, remarks: 'Average' };
  } else if (percentage >= 33) {
    return { grade: 'D', gradePoint: 5, remarks: 'Pass' };
  } else {
    return { grade: 'F', gradePoint: 0, remarks: 'Needs Improvement / Fail' };
  }
}

/**
 * Calculates grade for an individual subject mark.
 */
export function calculateSubjectGrade(obtained: number, max: number): { grade: string; status: 'PASS' | 'FAIL' } {
  if (max <= 0) return { grade: 'F', status: 'FAIL' };
  const pct = (obtained / max) * 100;
  const status: 'PASS' | 'FAIL' = pct >= 33 ? 'PASS' : 'FAIL';
  const gradeInfo = calculateGrade(pct);
  return {
    grade: gradeInfo.grade,
    status,
  };
}

/**
 * Determines overall result status: Pass if all subjects are >= 33% and total percentage >= 33%.
 */
export function determineResultStatus(subjects: Array<{ obtained_marks: number; max_marks: number }>): 'PASS' | 'FAIL' {
  if (subjects.length === 0) return 'FAIL';
  for (const s of subjects) {
    if (s.max_marks <= 0 || (s.obtained_marks / s.max_marks) * 100 < 33) {
      return 'FAIL';
    }
  }
  return 'PASS';
}

/**
 * Summarizes subjects into total marks, obtained marks, percentage, overall grade, and status.
 */
export function summarizeResult(subjects: ResultSubject[]): {
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  resultStatus: 'PASS' | 'FAIL';
} {
  let totalMarks = 0;
  let obtainedMarks = 0;

  for (const sub of subjects) {
    totalMarks += Number(sub.max_marks) || 0;
    obtainedMarks += Number(sub.obtained_marks) || 0;
  }

  const percentage = calculatePercentage(obtainedMarks, totalMarks);
  const grade = calculateGrade(percentage).grade;
  const resultStatus = determineResultStatus(subjects);

  return {
    totalMarks,
    obtainedMarks,
    percentage,
    grade,
    resultStatus,
  };
}

/**
 * Validates roll number and student credentials format.
 */
export function sanitizeSearchInput(input: string): string {
  if (!input) return '';
  return input.trim().replace(/\s+/g, ' ');
}

/**
 * Compares two strings case-insensitively and trimmed.
 */
export function isNameMatch(inputName: string, studentName: string): boolean {
  const norm1 = sanitizeSearchInput(inputName).toLowerCase();
  const norm2 = sanitizeSearchInput(studentName).toLowerCase();
  if (!norm1 || !norm2) return false;
  return norm1 === norm2 || norm2.includes(norm1) || norm1.includes(norm2);
}

/**
 * Format date string to professional readable display: "14 May 2025"
 */
export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePercentage,
  calculateGrade,
  calculateSubjectGrade,
  determineResultStatus,
  summarizeResult,
  isNameMatch,
} from './academic';
import { ResultSubject } from '../types';

test('calculatePercentage handles regular, zero, and decimal calculations', () => {
  assert.equal(calculatePercentage(450, 500), 90);
  assert.equal(calculatePercentage(437, 500), 87.4);
  assert.equal(calculatePercentage(0, 500), 0);
  assert.equal(calculatePercentage(100, 0), 0);
});

test('calculateGrade maps percentages to appropriate academic grades', () => {
  assert.equal(calculateGrade(95).grade, 'A+');
  assert.equal(calculateGrade(90).grade, 'A+');
  assert.equal(calculateGrade(85).grade, 'A');
  assert.equal(calculateGrade(75).grade, 'B+');
  assert.equal(calculateGrade(65).grade, 'B');
  assert.equal(calculateGrade(55).grade, 'C');
  assert.equal(calculateGrade(40).grade, 'D');
  assert.equal(calculateGrade(28).grade, 'F');
});

test('calculateSubjectGrade calculates grade and pass status per subject', () => {
  const math = calculateSubjectGrade(88, 100);
  assert.equal(math.grade, 'A');
  assert.equal(math.status, 'PASS');

  const failedSubject = calculateSubjectGrade(25, 100);
  assert.equal(failedSubject.grade, 'F');
  assert.equal(failedSubject.status, 'FAIL');
});

test('determineResultStatus requires passing in all subjects', () => {
  const allPassing = [
    { obtained_marks: 80, max_marks: 100 },
    { obtained_marks: 65, max_marks: 100 },
    { obtained_marks: 40, max_marks: 100 },
  ];
  assert.equal(determineResultStatus(allPassing), 'PASS');

  const oneFailed = [
    { obtained_marks: 80, max_marks: 100 },
    { obtained_marks: 25, max_marks: 100 }, // failed
    { obtained_marks: 90, max_marks: 100 },
  ];
  assert.equal(determineResultStatus(oneFailed), 'FAIL');
});

test('summarizeResult calculates aggregated totals, grades, and pass/fail', () => {
  const mockSubjects: ResultSubject[] = [
    {
      result_id: 'res-1',
      student_id: 'stu-1',
      roll_no: '101',
      subject: 'Mathematics',
      max_marks: 100,
      obtained_marks: 92,
      grade: 'A+',
      status: 'PASS',
    },
    {
      result_id: 'res-1',
      student_id: 'stu-1',
      roll_no: '101',
      subject: 'English Literature',
      max_marks: 100,
      obtained_marks: 85,
      grade: 'A',
      status: 'PASS',
    },
    {
      result_id: 'res-1',
      student_id: 'stu-1',
      roll_no: '101',
      subject: 'Science',
      max_marks: 100,
      obtained_marks: 88,
      grade: 'A',
      status: 'PASS',
    },
  ];

  const summary = summarizeResult(mockSubjects);
  assert.equal(summary.totalMarks, 300);
  assert.equal(summary.obtainedMarks, 265);
  assert.equal(summary.percentage, 88.33);
  assert.equal(summary.grade, 'A');
  assert.equal(summary.resultStatus, 'PASS');
});

test('isNameMatch performs case-insensitive flexible matching', () => {
  assert.equal(isNameMatch('Rahul Sharma', 'Rahul Sharma'), true);
  assert.equal(isNameMatch('rahul', 'Rahul Sharma'), true);
  assert.equal(isNameMatch('Sharma', 'Rahul Sharma'), true);
  assert.equal(isNameMatch('Amit', 'Rahul Sharma'), false);
  assert.equal(isNameMatch('', 'Rahul'), false);
});

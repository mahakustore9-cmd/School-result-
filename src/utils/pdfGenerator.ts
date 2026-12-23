/**
 * Professional Examination Marksheet PDF Generator using jsPDF
 */

import { jsPDF } from 'jspdf';
import { FullStudentResult } from '../types';
import { formatDisplayDate } from './academic';

export function generateMarksheetPDF(data: FullStudentResult): void {
  const { result, subjects, school } = data;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // 1. Double Outer Border (Formal Certificate Style)
  doc.setDrawColor(30, 41, 59); // Slate-800
  doc.setLineWidth(1.2);
  doc.rect(margin, margin, pageWidth - margin * 2, pageHeight - margin * 2);

  doc.setDrawColor(71, 85, 105); // Slate-600
  doc.setLineWidth(0.3);
  doc.rect(margin + 2, margin + 2, pageWidth - (margin + 2) * 2, pageHeight - (margin + 2) * 2);

  // 2. School Header
  let y = margin + 12;

  // School Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text(school.school_name || 'APEX INTERNATIONAL ACADEMY', pageWidth / 2, y, { align: 'center' });

  // Affiliation & Motto
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const subTitle = school.affiliation_no ? `Affiliation No: ${school.affiliation_no}` : (school.motto || 'Excellence in Education, Integrity in Character');
  doc.text(subTitle, pageWidth / 2, y, { align: 'center' });

  // Address & Contact
  y += 4.5;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const addressLine = `${school.school_address || ''} | Tel: ${school.school_mobile || ''}`;
  doc.text(addressLine, pageWidth / 2, y, { align: 'center' });

  // Horizontal Accent Rule
  y += 4;
  doc.setDrawColor(203, 213, 225); // Slate-300
  doc.setLineWidth(0.5);
  doc.line(margin + 6, y, pageWidth - margin - 6, y);

  // 3. Document Title Badge
  y += 8;
  doc.setFillColor(241, 245, 249); // Slate-100
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(pageWidth / 2 - 50, y - 5, 100, 8.5, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('OFFICIAL EXAMINATION RESULT REPORT', pageWidth / 2, y + 0.8, { align: 'center' });

  y += 8;
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`${result.exam_name} | Session: ${result.academic_session}`, pageWidth / 2, y, { align: 'center' });

  // 4. Student Information Grid
  y += 6;
  const infoBoxX = margin + 6;
  const infoBoxWidth = pageWidth - (margin + 6) * 2;
  const infoBoxHeight = 24;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(infoBoxX, y, infoBoxWidth, infoBoxHeight, 'FD');

  doc.setFontSize(9);
  const col1X = infoBoxX + 4;
  const col2X = infoBoxX + 90;

  // Row 1
  let infoY = y + 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Student Name:', col1X, infoY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(result.student_name.toUpperCase(), col1X + 28, infoY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Roll Number:', col2X, infoY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(result.roll_no, col2X + 25, infoY);

  // Row 2
  infoY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Class & Section:', col1X, infoY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`${result.class} - Section ${result.section}`, col1X + 28, infoY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Student ID:', col2X, infoY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(result.student_id, col2X + 25, infoY);

  // Row 3
  infoY += 6;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Date of Issue:', col1X, infoY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(formatDisplayDate(result.created_at) || 'Current Session', col1X + 28, infoY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Exam Status:', col2X, infoY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(result.result_status === 'PASS' ? 22 : 220, result.result_status === 'PASS' ? 101 : 38, result.result_status === 'PASS' ? 52 : 38);
  doc.text(result.result_status, col2X + 25, infoY);

  // 5. Subject Marks Table
  y += infoBoxHeight + 6;
  const tableX = margin + 6;
  const tableWidth = pageWidth - (margin + 6) * 2;
  const headerHeight = 7.5;
  const rowHeight = 7;

  // Table Header
  doc.setFillColor(30, 41, 59); // Dark header
  doc.rect(tableX, y, tableWidth, headerHeight, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);

  const colSnoX = tableX + 4;
  const colSubX = tableX + 16;
  const colMaxX = tableX + 90;
  const colObtX = tableX + 118;
  const colGrdX = tableX + 144;
  const colStsX = tableX + 164;

  doc.text('S.No.', colSnoX, y + 5);
  doc.text('Subject Title', colSubX, y + 5);
  doc.text('Max Marks', colMaxX, y + 5, { align: 'center' });
  doc.text('Obtained', colObtX, y + 5, { align: 'center' });
  doc.text('Grade', colGrdX, y + 5, { align: 'center' });
  doc.text('Status', colStsX, y + 5, { align: 'center' });

  y += headerHeight;

  // Table Rows
  subjects.forEach((sub, idx) => {
    // Alternating row background
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(tableX, y, tableWidth, rowHeight, 'F');
    }

    // Row borders
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(tableX, y + rowHeight, tableX + tableWidth, y + rowHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    doc.text(String(idx + 1), colSnoX, y + 4.8);
    doc.text(sub.subject, colSubX, y + 4.8);
    doc.text(String(sub.max_marks), colMaxX, y + 4.8, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.text(String(sub.obtained_marks), colObtX, y + 4.8, { align: 'center' });
    doc.text(sub.grade, colGrdX, y + 4.8, { align: 'center' });

    // Status Pass/Fail badge text
    if (sub.status === 'PASS') {
      doc.setTextColor(22, 101, 52); // green
    } else {
      doc.setTextColor(220, 38, 38); // red
    }
    doc.text(sub.status, colStsX, y + 4.8, { align: 'center' });

    y += rowHeight;
  });

  // Table Outer Box
  const totalTableHeight = headerHeight + subjects.length * rowHeight;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.4);
  doc.rect(tableX, y - totalTableHeight, tableWidth, totalTableHeight);

  // 6. Grand Total & Summary Box
  y += 4;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.rect(tableX, y, tableWidth, 18, 'FD');

  const sumY = y + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  doc.text('Total Marks:', tableX + 8, sumY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${result.obtained_marks} / ${result.total_marks}`, tableX + 32, sumY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Percentage:', tableX + 75, sumY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${result.percentage}%`, tableX + 98, sumY);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Grade:', tableX + 125, sumY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(result.grade, tableX + 140, sumY);

  // Overall Result Status badge
  const statusBoxX = tableX + 155;
  const isPass = result.result_status === 'PASS';
  doc.setFillColor(isPass ? 220 : 254, isPass ? 252 : 226, isPass ? 231 : 226);
  doc.setDrawColor(isPass ? 34 : 239, isPass ? 197 : 68, isPass ? 94 : 68);
  doc.roundedRect(statusBoxX, y + 3, 22, 12, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(isPass ? 22 : 185, isPass ? 101 : 28, isPass ? 52 : 28);
  doc.text(result.result_status, statusBoxX + 11, y + 10.5, { align: 'center' });

  // 7. Grading Scale Legend
  y += 24;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const legend = 'Grading Scale: A+ (90-100%) | A (80-89%) | B+ (70-79%) | B (60-69%) | C (50-59%) | D (33-49%) | F (Below 33% - Fail)';
  doc.text(legend, pageWidth / 2, y, { align: 'center' });

  // 8. Signatures Block
  y = pageHeight - margin - 22;
  const sigLineLength = 40;

  // Class Teacher
  const sig1X = margin + 12;
  doc.setDrawColor(148, 163, 184);
  doc.line(sig1X, y, sig1X + sigLineLength, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Class Teacher', sig1X + sigLineLength / 2, y + 4.5, { align: 'center' });

  // Controller of Examinations
  const sig2X = pageWidth / 2 - sigLineLength / 2;
  doc.line(sig2X, y, sig2X + sigLineLength, y);
  doc.text('Exam Controller', sig2X + sigLineLength / 2, y + 4.5, { align: 'center' });

  // Principal
  const sig3X = pageWidth - margin - 12 - sigLineLength;
  doc.line(sig3X, y, sig3X + sigLineLength, y);
  doc.setFont('helvetica', 'bold');
  doc.text(school.principal_name ? `Principal: ${school.principal_name}` : 'Principal / Head of Institution', sig3X + sigLineLength / 2, y + 4.5, { align: 'center' });

  // Footer Disclaimer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'This is a computer-generated official marksheet verified against school records. For any discrepancies, contact school administration.',
    pageWidth / 2,
    pageHeight - margin - 5,
    { align: 'center' }
  );

  // Save the PDF
  const cleanStudentName = result.student_name.replace(/[^a-zA-Z0-9]/g, '_');
  const cleanRoll = result.roll_no.replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Result_${cleanStudentName}_Roll_${cleanRoll}.pdf`);
}

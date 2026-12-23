/**
 * School Result & Information Portal Type Definitions
 */

export interface SchoolSettings {
  school_name: string;
  school_logo: string;
  school_address: string;
  school_mobile: string;
  school_email: string;
  school_website: string;
  principal_name: string;
  academic_session: string;
  motto?: string;
  affiliation_no?: string;
  established_year?: string;
}

export interface Student {
  student_id: string;
  roll_no: string;
  student_name: string;
  father_name: string;
  mother_name: string;
  class: string;
  section: string;
  mobile: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
  updated_at: string;
}

export interface ResultSubject {
  result_id: string;
  student_id: string;
  roll_no: string;
  subject: string;
  max_marks: number;
  obtained_marks: number;
  grade: string;
  status: 'PASS' | 'FAIL';
}

export interface Result {
  result_id: string;
  student_id: string;
  roll_no: string;
  student_name: string;
  class: string;
  section: string;
  academic_session: string;
  exam_name: string;
  total_marks: number;
  obtained_marks: number;
  percentage: number;
  grade: string;
  result_status: 'PASS' | 'FAIL';
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface FullStudentResult {
  result: Result;
  subjects: ResultSubject[];
  school: SchoolSettings;
}

export interface TimetableEntry {
  timetable_id: string;
  academic_session: string;
  class: string;
  section: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period_1: string;
  period_2: string;
  period_3: string;
  period_4: string;
  period_5: string;
  period_6: string;
  period_7: string;
  updated_at: string;
}

export interface Notice {
  notice_id: string;
  title: string;
  description: string;
  notice_date: string;
  important: boolean;
  attachment_url?: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  admin_id: string;
  username: string;
  name: string;
  status: 'ACTIVE' | 'SUSPENDED';
  created_at: string;
  last_login?: string;
}

export interface ActivityLog {
  log_id: string;
  admin_id: string;
  action: string;
  module: 'AUTH' | 'STUDENTS' | 'RESULTS' | 'TIMETABLE' | 'NOTICES' | 'SETTINGS';
  record_id?: string;
  timestamp: string;
  details: string;
}

export interface DashboardStats {
  totalStudents: number;
  publishedResults: number;
  totalNotices: number;
  importantNotices: number;
  timetableClasses: number;
  recentResults: Result[];
  recentNotices: Notice[];
  recentActivity: ActivityLog[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface ResultSearchParams {
  roll_no: string;
  student_name: string;
  academic_session: string;
  exam_name: string;
}

/**
 * School Management System API Client
 * Seamlessly interfaces with Google Apps Script Web App API and provides
 * client-side caching, offline fallback, and local simulation.
 */

import {
  ApiResponse,
  SchoolSettings,
  Student,
  Result,
  ResultSubject,
  TimetableEntry,
  Notice,
  ActivityLog,
  AdminUser,
  DashboardStats,
  FullStudentResult,
  ResultSearchParams,
} from '../types';

import {
  DEFAULT_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_RESULTS,
  INITIAL_SUBJECTS,
  INITIAL_TIMETABLE,
  INITIAL_NOTICES,
  INITIAL_ACTIVITY,
} from './mockStorage';

import {
  calculatePercentage,
  calculateGrade,
  calculateSubjectGrade,
  determineResultStatus,
  isNameMatch,
} from '../utils/academic';

const APPS_SCRIPT_STORAGE_KEY = 'school_apps_script_url';
const ADMIN_TOKEN_KEY = 'school_admin_token';
const ADMIN_USER_KEY = 'school_admin_user';

// Local storage tables keys
const LS_SETTINGS = 'school_data_settings';
const LS_STUDENTS = 'school_data_students';
const LS_RESULTS = 'school_data_results';
const LS_SUBJECTS = 'school_data_subjects';
const LS_TIMETABLE = 'school_data_timetable';
const LS_NOTICES = 'school_data_notices';
const LS_ACTIVITY = 'school_data_activity';

class ApiService {
  private customUrl: string = '';

  constructor() {
    this.customUrl = localStorage.getItem(APPS_SCRIPT_STORAGE_KEY) || (import.meta.env.VITE_APPS_SCRIPT_URL as string) || '';
    this.initLocalStorageIfEmpty();
  }

  public getAppsScriptUrl(): string {
    return this.customUrl;
  }

  public setAppsScriptUrl(url: string): void {
    this.customUrl = url.trim();
    if (this.customUrl) {
      localStorage.setItem(APPS_SCRIPT_STORAGE_KEY, this.customUrl);
    } else {
      localStorage.removeItem(APPS_SCRIPT_STORAGE_KEY);
    }
  }

  public getStoredToken(): string | null {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  }

  public getStoredAdmin(): AdminUser | null {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  public setAdminSession(token: string, user: AdminUser): void {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  }

  public clearAdminSession(): void {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  }

  private initLocalStorageIfEmpty(): void {
    if (!localStorage.getItem(LS_SETTINGS)) {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
    if (!localStorage.getItem(LS_STUDENTS)) {
      localStorage.setItem(LS_STUDENTS, JSON.stringify(INITIAL_STUDENTS));
    }
    if (!localStorage.getItem(LS_RESULTS)) {
      localStorage.setItem(LS_RESULTS, JSON.stringify(INITIAL_RESULTS));
    }
    if (!localStorage.getItem(LS_SUBJECTS)) {
      localStorage.setItem(LS_SUBJECTS, JSON.stringify(INITIAL_SUBJECTS));
    }
    if (!localStorage.getItem(LS_TIMETABLE)) {
      localStorage.setItem(LS_TIMETABLE, JSON.stringify(INITIAL_TIMETABLE));
    }
    if (!localStorage.getItem(LS_NOTICES)) {
      localStorage.setItem(LS_NOTICES, JSON.stringify(INITIAL_NOTICES));
    }
    if (!localStorage.getItem(LS_ACTIVITY)) {
      localStorage.setItem(LS_ACTIVITY, JSON.stringify(INITIAL_ACTIVITY));
    }
  }

  /**
   * Dispatches a remote request to the Google Apps Script Web App.
   * Uses text/plain to bypass CORS preflight since Google Apps Script redirects.
   */
  private async callRemoteApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<ApiResponse<T>> {
    const url = this.getAppsScriptUrl();
    if (!url) {
      throw new Error('No Apps Script Web App URL configured.');
    }

    const token = this.getStoredToken() || '';
    const bodyData = {
      action,
      data: payload,
      token,
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(bodyData),
    });

    if (!response.ok) {
      throw new Error(`Google Apps Script responded with HTTP ${response.status}`);
    }

    const json = (await response.json()) as ApiResponse<T>;
    return json;
  }

  /**
   * Tests connection to a Google Apps Script Web App URL.
   */
  public async testAppsScriptConnection(testUrl: string): Promise<ApiResponse<{ timestamp: string }>> {
    try {
      const endpoint = testUrl.trim();
      const fetchUrl = `${endpoint}${endpoint.includes('?') ? '&' : '?'}action=ping`;
      const res = await fetch(fetchUrl);
      if (!res.ok) {
        return { success: false, message: `Server returned HTTP ${res.status}` };
      }
      const data = await res.json();
      return data;
    } catch (e: unknown) {
      const err = e as Error;
      return { success: false, message: `Connection failed: ${err.message}. Ensure deployment access is set to 'Anyone'.` };
    }
  }

  // ==========================================
  // SETTINGS
  // ==========================================
  public async getSettings(): Promise<ApiResponse<SchoolSettings>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<SchoolSettings>('getSettings');
      } catch (e) {
        console.warn('Apps Script getSettings call failed, using local store:', e);
      }
    }
    const settings = JSON.parse(localStorage.getItem(LS_SETTINGS) || JSON.stringify(DEFAULT_SETTINGS));
    return { success: true, message: 'Settings retrieved', data: settings };
  }

  public async updateSettings(newSettings: Partial<SchoolSettings>): Promise<ApiResponse<SchoolSettings>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<SchoolSettings>('updateSettings', newSettings);
      } catch (e) {
        console.warn('Apps Script updateSettings failed, using local store:', e);
      }
    }
    const current = JSON.parse(localStorage.getItem(LS_SETTINGS) || JSON.stringify(DEFAULT_SETTINGS));
    const merged = { ...current, ...newSettings };
    localStorage.setItem(LS_SETTINGS, JSON.stringify(merged));
    this.logLocalActivity('UPDATE_SETTINGS', 'SETTINGS', 'ALL', 'Updated school settings');
    return { success: true, message: 'Settings updated successfully', data: merged };
  }

  // ==========================================
  // NOTICES
  // ==========================================
  public async getPublicNotices(): Promise<ApiResponse<Notice[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Notice[]>('getNotices');
      } catch (e) {
        console.warn('Apps Script getNotices failed, using local store:', e);
      }
    }
    const notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    const published = notices
      .filter((n) => n.published)
      .sort((a, b) => new Date(b.notice_date).getTime() - new Date(a.notice_date).getTime());
    return { success: true, message: 'Notices retrieved', data: published };
  }

  public async getAllNotices(): Promise<ApiResponse<Notice[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Notice[]>('getAllNotices');
      } catch (e) {
        console.warn('Apps Script getAllNotices failed, using local store:', e);
      }
    }
    const notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    return { success: true, message: 'All notices retrieved', data: notices };
  }

  public async addNotice(noticeData: Omit<Notice, 'notice_id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<Notice>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Notice>('addNotice', noticeData as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script addNotice failed, using local store:', e);
      }
    }
    const notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    const now = new Date().toISOString();
    const newNotice: Notice = {
      ...noticeData,
      notice_id: `NOT-${Date.now().toString().slice(-6)}`,
      created_at: now,
      updated_at: now,
    };
    notices.unshift(newNotice);
    localStorage.setItem(LS_NOTICES, JSON.stringify(notices));
    this.logLocalActivity('ADD_NOTICE', 'NOTICES', newNotice.notice_id, `Published notice: ${newNotice.title}`);
    return { success: true, message: 'Notice added successfully', data: newNotice };
  }

  public async updateNotice(noticeData: Partial<Notice> & { notice_id: string }): Promise<ApiResponse<Notice>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Notice>('updateNotice', noticeData as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script updateNotice failed, using local store:', e);
      }
    }
    const notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    const idx = notices.findIndex((n) => n.notice_id === noticeData.notice_id);
    if (idx === -1) return { success: false, message: 'Notice not found' };

    notices[idx] = { ...notices[idx], ...noticeData, updated_at: new Date().toISOString() };
    localStorage.setItem(LS_NOTICES, JSON.stringify(notices));
    this.logLocalActivity('UPDATE_NOTICE', 'NOTICES', noticeData.notice_id, `Updated notice: ${notices[idx].title}`);
    return { success: true, message: 'Notice updated successfully', data: notices[idx] };
  }

  public async deleteNotice(notice_id: string): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<void>('deleteNotice', { notice_id });
      } catch (e) {
        console.warn('Apps Script deleteNotice failed, using local store:', e);
      }
    }
    let notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    notices = notices.filter((n) => n.notice_id !== notice_id);
    localStorage.setItem(LS_NOTICES, JSON.stringify(notices));
    this.logLocalActivity('DELETE_NOTICE', 'NOTICES', notice_id, `Deleted notice ID ${notice_id}`);
    return { success: true, message: 'Notice deleted successfully' };
  }

  // ==========================================
  // TIMETABLE
  // ==========================================
  public async getTimetable(className?: string, section?: string, session?: string): Promise<ApiResponse<TimetableEntry[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<TimetableEntry[]>('getTimetable', {
          class: className,
          section,
          academic_session: session,
        });
      } catch (e) {
        console.warn('Apps Script getTimetable failed, using local store:', e);
      }
    }
    const timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    const filtered = timetable.filter((item) => {
      if (className && item.class.toLowerCase() !== className.toLowerCase()) return false;
      if (section && item.section.toLowerCase() !== section.toLowerCase()) return false;
      if (session && item.academic_session.toLowerCase() !== session.toLowerCase()) return false;
      return true;
    });

    const dayOrder: Record<string, number> = {
      Monday: 1,
      Tuesday: 2,
      Wednesday: 3,
      Thursday: 4,
      Friday: 5,
      Saturday: 6,
    };
    filtered.sort((a, b) => (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99));

    return { success: true, message: 'Timetable retrieved', data: filtered };
  }

  public async getAllTimetable(): Promise<ApiResponse<TimetableEntry[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<TimetableEntry[]>('getAllTimetable');
      } catch (e) {
        console.warn('Apps Script getAllTimetable failed, using local store:', e);
      }
    }
    const timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    return { success: true, message: 'All timetable entries', data: timetable };
  }

  public async addTimetable(data: Omit<TimetableEntry, 'timetable_id' | 'updated_at'>): Promise<ApiResponse<TimetableEntry>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<TimetableEntry>('addTimetable', data as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script addTimetable failed, using local store:', e);
      }
    }
    const timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    const newEntry: TimetableEntry = {
      ...data,
      timetable_id: `TT-${Date.now().toString().slice(-6)}`,
      updated_at: new Date().toISOString(),
    };
    timetable.push(newEntry);
    localStorage.setItem(LS_TIMETABLE, JSON.stringify(timetable));
    this.logLocalActivity('ADD_TIMETABLE', 'TIMETABLE', newEntry.timetable_id, `Created timetable for ${data.class} ${data.section} (${data.day})`);
    return { success: true, message: 'Timetable added successfully', data: newEntry };
  }

  public async updateTimetable(data: Partial<TimetableEntry> & { timetable_id: string }): Promise<ApiResponse<TimetableEntry>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<TimetableEntry>('updateTimetable', data as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script updateTimetable failed, using local store:', e);
      }
    }
    const timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    const idx = timetable.findIndex((t) => t.timetable_id === data.timetable_id);
    if (idx === -1) return { success: false, message: 'Timetable entry not found' };

    timetable[idx] = { ...timetable[idx], ...data, updated_at: new Date().toISOString() };
    localStorage.setItem(LS_TIMETABLE, JSON.stringify(timetable));
    this.logLocalActivity('UPDATE_TIMETABLE', 'TIMETABLE', data.timetable_id, `Updated timetable for ${timetable[idx].class} ${timetable[idx].section}`);
    return { success: true, message: 'Timetable updated successfully', data: timetable[idx] };
  }

  public async deleteTimetable(timetable_id: string): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<void>('deleteTimetable', { timetable_id });
      } catch (e) {
        console.warn('Apps Script deleteTimetable failed, using local store:', e);
      }
    }
    let timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    timetable = timetable.filter((t) => t.timetable_id !== timetable_id);
    localStorage.setItem(LS_TIMETABLE, JSON.stringify(timetable));
    this.logLocalActivity('DELETE_TIMETABLE', 'TIMETABLE', timetable_id, `Deleted timetable entry ${timetable_id}`);
    return { success: true, message: 'Timetable deleted successfully' };
  }

  // ==========================================
  // STUDENT RESULT SEARCH (STRICT & SECURE)
  // ==========================================
  public async getStudentResult(params: ResultSearchParams): Promise<ApiResponse<FullStudentResult>> {
    if (!params.roll_no || !params.student_name) {
      return { success: false, message: 'Roll Number and Student Name are both required.' };
    }

    if (this.customUrl) {
      try {
        return await this.callRemoteApi<FullStudentResult>('getStudentResult', params as unknown as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script getStudentResult failed, checking local store:', e);
      }
    }

    const results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    const subjectsList: ResultSubject[] = JSON.parse(localStorage.getItem(LS_SUBJECTS) || '[]');
    const settings: SchoolSettings = JSON.parse(localStorage.getItem(LS_SETTINGS) || JSON.stringify(DEFAULT_SETTINGS));

    const rollQuery = params.roll_no.trim();
    const sessionQuery = params.academic_session?.trim();
    const examQuery = params.exam_name?.trim();

    const matchedResult = results.find((r) => {
      // Must be published!
      if (!r.published) return false;
      // Match roll number
      if (r.roll_no.toLowerCase() !== rollQuery.toLowerCase()) return false;
      // Match academic session if provided
      if (sessionQuery && r.academic_session.toLowerCase() !== sessionQuery.toLowerCase()) return false;
      // Match exam name if provided
      if (examQuery && r.exam_name.toLowerCase() !== examQuery.toLowerCase()) return false;
      // Verify student name
      return isNameMatch(params.student_name, r.student_name);
    });

    if (!matchedResult) {
      return {
        success: false,
        message: 'Result not found. Please check your Roll Number and Name.',
      };
    }

    // Filter ONLY subjects belonging to this result
    const matchingSubjects = subjectsList.filter((s) => s.result_id === matchedResult.result_id);

    return {
      success: true,
      message: 'Result found',
      data: {
        result: matchedResult,
        subjects: matchingSubjects,
        school: settings,
      },
    };
  }

  // ==========================================
  // ADMIN AUTHENTICATION
  // ==========================================
  public async adminLogin(username: string, pass: string): Promise<ApiResponse<{ token: string; user: AdminUser }>> {
    if (this.customUrl) {
      try {
        const resp = await this.callRemoteApi<{ token: string; user: AdminUser }>('adminLogin', {
          username,
          password: pass,
        });
        if (resp.success && resp.data) {
          this.setAdminSession(resp.data.token, resp.data.user);
        }
        return resp;
      } catch (e) {
        console.warn('Apps Script adminLogin failed, checking local store:', e);
      }
    }

    // Local admin authentication
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = pass.trim();

    if (cleanUser === 'admin' && (cleanPass === 'School@2025' || cleanPass === 'admin123')) {
      const mockAdmin: AdminUser = {
        admin_id: 'ADM-001',
        username: 'admin',
        name: 'Administrator',
        status: 'ACTIVE',
        created_at: '2025-01-01T00:00:00Z',
        last_login: new Date().toISOString(),
      };
      const token = `adm_tok_${Date.now()}`;
      this.setAdminSession(token, mockAdmin);
      this.logLocalActivity('LOGIN', 'AUTH', mockAdmin.admin_id, 'Admin logged in');
      return { success: true, message: 'Authentication successful', data: { token, user: mockAdmin } };
    }

    return { success: false, message: 'Invalid credentials. Default is admin / School@2025' };
  }

  public async adminLogout(): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        await this.callRemoteApi<void>('adminLogout');
      } catch {}
    }
    const admin = this.getStoredAdmin();
    if (admin) {
      this.logLocalActivity('LOGOUT', 'AUTH', admin.admin_id, 'Admin logged out');
    }
    this.clearAdminSession();
    return { success: true, message: 'Logged out successfully' };
  }

  // ==========================================
  // DASHBOARD
  // ==========================================
  public async getDashboard(): Promise<ApiResponse<DashboardStats>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<DashboardStats>('getDashboard');
      } catch (e) {
        console.warn('Apps Script getDashboard failed, using local store:', e);
      }
    }

    const students: Student[] = JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]');
    const results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    const notices: Notice[] = JSON.parse(localStorage.getItem(LS_NOTICES) || '[]');
    const timetable: TimetableEntry[] = JSON.parse(localStorage.getItem(LS_TIMETABLE) || '[]');
    const activity: ActivityLog[] = JSON.parse(localStorage.getItem(LS_ACTIVITY) || '[]');

    const publishedResults = results.filter((r) => r.published).length;
    const importantNotices = notices.filter((n) => n.important).length;
    const classes = new Set(timetable.map((t) => t.class));

    return {
      success: true,
      message: 'Dashboard retrieved',
      data: {
        totalStudents: students.length,
        publishedResults,
        totalNotices: notices.length,
        importantNotices,
        timetableClasses: classes.size,
        recentResults: results.slice(-5).reverse(),
        recentNotices: notices.slice(-5),
        recentActivity: activity.slice(0, 8),
      },
    };
  }

  // ==========================================
  // STUDENT MANAGEMENT
  // ==========================================
  public async searchStudents(params?: { query?: string; class?: string; section?: string }): Promise<ApiResponse<Student[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Student[]>('searchStudents', params as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script searchStudents failed, using local store:', e);
      }
    }

    const students: Student[] = JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]');
    let list = [...students];

    if (params?.class) {
      list = list.filter((s) => s.class.toLowerCase() === params.class!.toLowerCase());
    }
    if (params?.section) {
      list = list.filter((s) => s.section.toLowerCase() === params.section!.toLowerCase());
    }
    if (params?.query) {
      const q = params.query.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.student_name.toLowerCase().includes(q) ||
          s.roll_no.toLowerCase().includes(q) ||
          s.father_name.toLowerCase().includes(q) ||
          s.mobile.includes(q)
      );
    }

    return { success: true, message: 'Students retrieved', data: list };
  }

  public async addStudent(data: Omit<Student, 'student_id' | 'created_at' | 'updated_at'>): Promise<ApiResponse<Student>> {
    if (!data.roll_no || !data.student_name || !data.class || !data.section) {
      return { success: false, message: 'Roll Number, Student Name, Class, and Section are mandatory.' };
    }

    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Student>('addStudent', data as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script addStudent failed, using local store:', e);
      }
    }

    const students: Student[] = JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]');
    const duplicate = students.some(
      (s) => s.roll_no.toLowerCase() === data.roll_no.toLowerCase() && s.class.toLowerCase() === data.class.toLowerCase()
    );

    if (duplicate) {
      return {
        success: false,
        message: `Duplicate record: A student with Roll No ${data.roll_no} already exists in ${data.class}.`,
      };
    }

    const now = new Date().toISOString();
    const newStudent: Student = {
      ...data,
      student_id: `STU-${Date.now().toString().slice(-6)}`,
      created_at: now,
      updated_at: now,
    };
    students.push(newStudent);
    localStorage.setItem(LS_STUDENTS, JSON.stringify(students));
    this.logLocalActivity('ADD_STUDENT', 'STUDENTS', newStudent.student_id, `Added student: ${newStudent.student_name} (Roll ${newStudent.roll_no})`);
    return { success: true, message: 'Student registered successfully', data: newStudent };
  }

  public async updateStudent(data: Partial<Student> & { student_id: string }): Promise<ApiResponse<Student>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Student>('updateStudent', data as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script updateStudent failed, using local store:', e);
      }
    }

    const students: Student[] = JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]');
    const idx = students.findIndex((s) => s.student_id === data.student_id);
    if (idx === -1) return { success: false, message: 'Student not found' };

    students[idx] = { ...students[idx], ...data, updated_at: new Date().toISOString() };
    localStorage.setItem(LS_STUDENTS, JSON.stringify(students));
    this.logLocalActivity('UPDATE_STUDENT', 'STUDENTS', data.student_id, `Updated student: ${students[idx].student_name}`);
    return { success: true, message: 'Student details updated successfully', data: students[idx] };
  }

  public async deleteStudent(student_id: string): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<void>('deleteStudent', { student_id });
      } catch (e) {
        console.warn('Apps Script deleteStudent failed, using local store:', e);
      }
    }

    let students: Student[] = JSON.parse(localStorage.getItem(LS_STUDENTS) || '[]');
    students = students.filter((s) => s.student_id !== student_id);
    localStorage.setItem(LS_STUDENTS, JSON.stringify(students));
    this.logLocalActivity('DELETE_STUDENT', 'STUDENTS', student_id, `Deleted student ID ${student_id}`);
    return { success: true, message: 'Student removed successfully' };
  }

  // ==========================================
  // RESULT MANAGEMENT
  // ==========================================
  public async getResults(params?: { class?: string; exam_name?: string }): Promise<ApiResponse<Result[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Result[]>('getResults', params as Record<string, unknown>);
      } catch (e) {
        console.warn('Apps Script getResults failed, using local store:', e);
      }
    }

    const results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    let list = [...results];
    if (params?.class) {
      list = list.filter((r) => r.class.toLowerCase() === params.class!.toLowerCase());
    }
    if (params?.exam_name) {
      list = list.filter((r) => r.exam_name.toLowerCase() === params.exam_name!.toLowerCase());
    }
    return { success: true, message: 'Results retrieved', data: list.reverse() };
  }

  public async addResult(data: {
    student: Student;
    exam_name: string;
    academic_session: string;
    subjects: Array<{ subject: string; max_marks: number; obtained_marks: number }>;
    published: boolean;
  }): Promise<ApiResponse<Result>> {
    if (!data.student || !data.exam_name || !data.subjects || data.subjects.length === 0) {
      return { success: false, message: 'Student, Exam, and Subject Marks are mandatory.' };
    }

    if (this.customUrl) {
      try {
        return await this.callRemoteApi<Result>('addResult', {
          student_id: data.student.student_id,
          roll_no: data.student.roll_no,
          student_name: data.student.student_name,
          class: data.student.class,
          section: data.student.section,
          academic_session: data.academic_session,
          exam_name: data.exam_name,
          subjects: data.subjects,
          published: data.published,
        });
      } catch (e) {
        console.warn('Apps Script addResult failed, using local store:', e);
      }
    }

    let totalMarks = 0;
    let obtainedMarks = 0;
    for (const s of data.subjects) {
      totalMarks += Number(s.max_marks) || 100;
      obtainedMarks += Number(s.obtained_marks) || 0;
    }

    const percentage = calculatePercentage(obtainedMarks, totalMarks);
    const grade = calculateGrade(percentage).grade;
    const resultStatus = determineResultStatus(data.subjects);

    const resultId = `RES-${Date.now().toString().slice(-7)}`;
    const now = new Date().toISOString();

    const newResult: Result = {
      result_id: resultId,
      student_id: data.student.student_id,
      roll_no: data.student.roll_no,
      student_name: data.student.student_name,
      class: data.student.class,
      section: data.student.section,
      academic_session: data.academic_session,
      exam_name: data.exam_name,
      total_marks: totalMarks,
      obtained_marks: obtainedMarks,
      percentage,
      grade,
      result_status: resultStatus,
      published: data.published,
      created_at: now,
      updated_at: now,
    };

    const results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    results.push(newResult);
    localStorage.setItem(LS_RESULTS, JSON.stringify(results));

    // Append subjects
    const allSubjects: ResultSubject[] = JSON.parse(localStorage.getItem(LS_SUBJECTS) || '[]');
    for (const sb of data.subjects) {
      const subMax = Number(sb.max_marks) || 100;
      const subObt = Number(sb.obtained_marks) || 0;
      const subGrade = calculateSubjectGrade(subObt, subMax);
      allSubjects.push({
        result_id: resultId,
        student_id: data.student.student_id,
        roll_no: data.student.roll_no,
        subject: sb.subject,
        max_marks: subMax,
        obtained_marks: subObt,
        grade: subGrade.grade,
        status: subGrade.status,
      });
    }
    localStorage.setItem(LS_SUBJECTS, JSON.stringify(allSubjects));

    this.logLocalActivity('ADD_RESULT', 'RESULTS', resultId, `Created result for ${data.student.student_name} (${percentage}% - ${grade})`);
    return { success: true, message: 'Result created successfully', data: newResult };
  }

  public async deleteResult(result_id: string): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<void>('deleteResult', { result_id });
      } catch (e) {
        console.warn('Apps Script deleteResult failed, using local store:', e);
      }
    }

    let results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    results = results.filter((r) => r.result_id !== result_id);
    localStorage.setItem(LS_RESULTS, JSON.stringify(results));

    let subjects: ResultSubject[] = JSON.parse(localStorage.getItem(LS_SUBJECTS) || '[]');
    subjects = subjects.filter((s) => s.result_id !== result_id);
    localStorage.setItem(LS_SUBJECTS, JSON.stringify(subjects));

    this.logLocalActivity('DELETE_RESULT', 'RESULTS', result_id, `Deleted result ID ${result_id}`);
    return { success: true, message: 'Result deleted successfully' };
  }

  public async publishResult(result_id: string, published: boolean): Promise<ApiResponse<void>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<void>('publishResult', { result_id, published });
      } catch (e) {
        console.warn('Apps Script publishResult failed, using local store:', e);
      }
    }

    const results: Result[] = JSON.parse(localStorage.getItem(LS_RESULTS) || '[]');
    const idx = results.findIndex((r) => r.result_id === result_id);
    if (idx === -1) return { success: false, message: 'Result not found' };

    results[idx].published = published;
    results[idx].updated_at = new Date().toISOString();
    localStorage.setItem(LS_RESULTS, JSON.stringify(results));

    this.logLocalActivity('PUBLISH_RESULT', 'RESULTS', result_id, `${published ? 'Published' : 'Unpublished'} result ${result_id}`);
    return { success: true, message: `Result ${published ? 'published' : 'unpublished'} successfully` };
  }

  public async getActivityLogs(): Promise<ApiResponse<ActivityLog[]>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<ActivityLog[]>('getActivityLogs');
      } catch (e) {
        console.warn('Apps Script getActivityLogs failed, using local store:', e);
      }
    }
    const logs: ActivityLog[] = JSON.parse(localStorage.getItem(LS_ACTIVITY) || '[]');
    return { success: true, message: 'Activity logs retrieved', data: logs };
  }

  // ==========================================
  // BULK & BACKUP OPERATIONS
  // ==========================================
  public async createBackup(): Promise<ApiResponse<{ backupName: string; backupUrl: string; timestamp: string }>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<{ backupName: string; backupUrl: string; timestamp: string }>('createBackup');
      } catch (e) {
        console.warn('Apps Script createBackup failed:', e);
      }
    }
    const timestamp = new Date().toISOString();
    this.logLocalActivity('SETTINGS', 'SETTINGS', 'BACKUP', 'Manual database snapshot created');
    return {
      success: true,
      message: 'Local snapshot created successfully',
      data: {
        backupName: `LOCAL_BACKUP_${Date.now()}`,
        backupUrl: window.location.href,
        timestamp,
      },
    };
  }

  public async bulkAddStudents(
    students: Array<Omit<Student, 'student_id' | 'created_at' | 'updated_at'>>
  ): Promise<ApiResponse<{ inserted: number; skipped: number; failed: number; errors: string[] }>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<{ inserted: number; skipped: number; failed: number; errors: string[] }>(
          'bulkAddStudents',
          { students } as Record<string, unknown>
        );
      } catch (e) {
        console.warn('Apps Script bulkAddStudents failed, using local store:', e);
      }
    }
    let inserted = 0;
    const errors: string[] = [];
    for (const s of students) {
      const resp = await this.addStudent(s);
      if (resp.success) {
        inserted++;
      } else {
        errors.push(`${s.student_name} (${s.roll_no}): ${resp.message}`);
      }
    }
    return {
      success: errors.length === 0,
      message: errors.length === 0 ? 'Batch students added' : 'Some students could not be added',
      data: { inserted, skipped: 0, failed: errors.length, errors },
    };
  }

  public async generateResultPdf(params: {
    result_id?: string;
    roll_no?: string;
    student_name?: string;
    academic_session?: string;
    exam_name?: string;
  }): Promise<ApiResponse<{ pdfBase64?: string; filename: string; html: string }>> {
    if (this.customUrl) {
      try {
        return await this.callRemoteApi<{ pdfBase64?: string; filename: string; html: string }>(
          'generateResultPdf',
          params as Record<string, unknown>
        );
      } catch (e) {
        console.warn('Apps Script generateResultPdf failed:', e);
      }
    }
    return {
      success: false,
      message: 'Backend PDF service unavailable in offline standalone mode. Use browser Print/PDF.',
    };
  }

  private logLocalActivity(
    action: string,
    module: 'AUTH' | 'STUDENTS' | 'RESULTS' | 'TIMETABLE' | 'NOTICES' | 'SETTINGS',
    recordId: string,
    details: string
  ): void {
    const logs: ActivityLog[] = JSON.parse(localStorage.getItem(LS_ACTIVITY) || '[]');
    const admin = this.getStoredAdmin();
    const newLog: ActivityLog = {
      log_id: `LOG-${Date.now().toString().slice(-6)}`,
      admin_id: admin?.admin_id || 'ADM-001',
      action,
      module,
      record_id: recordId,
      timestamp: new Date().toISOString(),
      details,
    };
    logs.unshift(newLog);
    if (logs.length > 100) logs.length = 100;
    localStorage.setItem(LS_ACTIVITY, JSON.stringify(logs));
  }
}

export const api = new ApiService();

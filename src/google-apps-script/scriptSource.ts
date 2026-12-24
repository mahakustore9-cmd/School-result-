/**
 * Complete Google Apps Script (Code.gs) source code.
 * Exported as a string for in-app viewing, copying, and download in SetupGuide.
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * ============================================================================
 * APEX SCHOOL MANAGEMENT & RESULT SYSTEM - GOOGLE APPS SCRIPT BACKEND
 * ============================================================================
 * Production-ready Web App API and automatic spreadsheet database initializer.
 * Optimized for ~700 Students, High Concurrency, Fast Response, & Zero Slop.
 * 
 * INSTRUCTIONS:
 * 1. Open your Google Spreadsheet (e.g. at sheets.google.com).
 * 2. In top menu, click Extensions -> Apps Script.
 * 3. Delete any placeholder code and paste this ENTIRE file into Code.gs.
 * 4. Select "setupSchoolSystem" from the functions dropdown at the top and click "Run".
 *    (Click "Review Permissions" -> Choose your account -> "Advanced" -> "Go to Apex School Database" -> "Allow").
 * 5. Click "Deploy" -> "New deployment":
 *    - Click the Gear icon -> Select "Web app"
 *    - Description: "School System Production API"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone" (Critical so public students can search results without Google login!)
 * 6. Copy the Web App URL and paste it into the School Portal Admin Settings.
 * ============================================================================
 */

// SPREADSHEET CONFIGURATION:
// Leave blank if script is inside Google Sheet (Extensions -> Apps Script).
// If using a standalone script (script.google.com), paste your Google Sheet ID or URL here:
var SPREADSHEET_ID = "";

// Configuration Constants
var DEFAULT_ADMIN_USER = "admin";
var DEFAULT_ADMIN_PASS = "School@2025";
var TOKEN_EXPIRY_HOURS = 24;
var LOCK_TIMEOUT_MS = 10000; // 10 seconds concurrency lock timeout

// Request-level memory cache (prevents duplicate SpreadsheetApp calls within one execution)
var _REQ_CACHE = {
  ss: null,
  sheets: {},
  settings: null,
  activeSession: null
};

/**
 * Safe spreadsheet accessor: works for both container-bound and standalone scripts.
 * Memoized per execution to prevent repeated openById/getActive calls.
 */
function getSpreadsheet() {
  if (_REQ_CACHE.ss) return _REQ_CACHE.ss;
  if (SPREADSHEET_ID && SPREADSHEET_ID.trim() !== "") {
    var raw = SPREADSHEET_ID.trim();
    if (raw.indexOf("https://") === 0) {
      _REQ_CACHE.ss = SpreadsheetApp.openByUrl(raw);
    } else {
      _REQ_CACHE.ss = SpreadsheetApp.openById(raw);
    }
    return _REQ_CACHE.ss;
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error(
      "No active spreadsheet found!\\n" +
      "Please either:\\n" +
      "1. Open your Google Sheet, click Extensions -> Apps Script, and paste this code there.\\n" +
      "OR\\n" +
      "2. Paste your Google Sheet ID or URL into the SPREADSHEET_ID variable at line 24 of Code.gs."
    );
  }
  _REQ_CACHE.ss = ss;
  return ss;
}

/**
 * Memoized sheet lookup per execution.
 */
function getSheet(sheetName) {
  if (_REQ_CACHE.sheets[sheetName]) return _REQ_CACHE.sheets[sheetName];
  var ss = getSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  _REQ_CACHE.sheets[sheetName] = sheet;
  return sheet;
}

/**
 * ----------------------------------------------------------------------------
 * CONCURRENCY CONTROL (LockService)
 * ----------------------------------------------------------------------------
 * Wraps write operations with script lock protection to prevent race conditions.
 */
function withLock(callback) {
  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    acquired = lock.tryLock(LOCK_TIMEOUT_MS);
  } catch (e) {
    acquired = false;
  }

  if (!acquired) {
    return jsonError("Server is currently busy processing another request. Please try again in a few moments.");
  }

  try {
    return callback();
  } catch (err) {
    return jsonError("Operation failed: " + err.message);
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

/**
 * ----------------------------------------------------------------------------
 * CACHE HELPERS (CacheService)
 * ----------------------------------------------------------------------------
 * Fast in-memory / distributed caching for relatively static data (Settings, Notices, Timetable).
 */
function getCacheValue(key) {
  try {
    var cache = CacheService.getScriptCache();
    var val = cache.get(key);
    if (val) return JSON.parse(val);
  } catch (e) {}
  return null;
}

function setCacheValue(key, data, seconds) {
  try {
    var cache = CacheService.getScriptCache();
    var jsonStr = JSON.stringify(data);
    if (jsonStr.length < 95000) { // Keep within Apps Script 100KB limit
      cache.put(key, jsonStr, seconds || 600);
    }
  } catch (e) {}
}

function clearCache(keys) {
  try {
    var cache = CacheService.getScriptCache();
    if (Array.isArray(keys)) {
      cache.removeAll(keys);
    } else {
      cache.remove(keys);
    }
  } catch (e) {}
}

/**
 * ----------------------------------------------------------------------------
 * 1. AUTOMATIC DATABASE SETUP & FORMATTING FUNCTION
 * ----------------------------------------------------------------------------
 * Creates all 8 tables, applies dark professional headers, column widths,
 * freezing, alternating bands, validations, filters, and seed data.
 * Safe to re-run: will NEVER overwrite or corrupt existing production data.
 */
function setupSchoolSystem() {
  Logger.log("Starting Apex School System Setup...");
  var ss = getSpreadsheet();
  Logger.log("Spreadsheet connected: " + ss.getName());
  
  var sheetsDefinition = [
    {
      name: "SETTINGS",
      headers: ["KEY", "VALUE", "DESCRIPTION"],
      widths: [200, 350, 300]
    },
    {
      name: "STUDENTS",
      headers: [
        "student_id", "roll_no", "student_name", "father_name", 
        "mother_name", "class", "section", "mobile", "status", 
        "created_at", "updated_at"
      ],
      widths: [130, 100, 200, 180, 180, 110, 80, 130, 100, 160, 160]
    },
    {
      name: "RESULTS",
      headers: [
        "result_id", "student_id", "roll_no", "student_name", 
        "class", "section", "academic_session", "exam_name", 
        "total_marks", "obtained_marks", "percentage", "grade", 
        "result_status", "published", "created_at", "updated_at"
      ],
      widths: [140, 130, 90, 180, 100, 80, 130, 180, 100, 110, 100, 80, 110, 100, 160, 160]
    },
    {
      name: "RESULT_SUBJECTS",
      headers: [
        "result_id", "student_id", "roll_no", "subject", 
        "max_marks", "obtained_marks", "grade", "status"
      ],
      widths: [140, 130, 90, 180, 100, 110, 80, 100]
    },
    {
      name: "TIMETABLE",
      headers: [
        "timetable_id", "academic_session", "class", "section", "day",
        "period_1", "period_2", "period_3", "period_4", 
        "period_5", "period_6", "period_7", "updated_at"
      ],
      widths: [130, 120, 100, 80, 110, 130, 130, 130, 130, 130, 130, 130, 160]
    },
    {
      name: "NOTICES",
      headers: [
        "notice_id", "title", "description", "notice_date", 
        "important", "attachment_url", "published", "created_at", "updated_at"
      ],
      widths: [130, 240, 360, 120, 100, 240, 100, 160, 160]
    },
    {
      name: "ADMINS",
      headers: [
        "admin_id", "username", "password_hash", "name", 
        "status", "created_at", "last_login"
      ],
      widths: [130, 140, 220, 180, 100, 160, 160]
    },
    {
      name: "ACTIVITY_LOG",
      headers: [
        "log_id", "admin_id", "action", "module", 
        "record_id", "timestamp", "details"
      ],
      widths: [130, 130, 160, 130, 140, 180, 320]
    }
  ];

  for (var i = 0; i < sheetsDefinition.length; i++) {
    var def = sheetsDefinition[i];
    var sheet = ss.getSheetByName(def.name);
    var isNew = false;
    
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
      isNew = true;
    }
    
    // Check if headers exist
    var existingHeaders = [];
    if (!isNew && sheet.getLastRow() >= 1 && sheet.getLastColumn() >= 1) {
      var numCols = Math.min(sheet.getLastColumn(), def.headers.length);
      existingHeaders = sheet.getRange(1, 1, 1, numCols).getValues()[0];
    }
    
    var needHeaders = existingHeaders.length === 0 || existingHeaders[0] === "";
    if (needHeaders) {
      // Ensure enough columns exist
      if (sheet.getMaxColumns() < def.headers.length) {
        sheet.insertColumnsAfter(sheet.getMaxColumns(), def.headers.length - sheet.getMaxColumns());
      }
      sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    }
    
    // Freeze top row
    try {
      sheet.setFrozenRows(1);
    } catch (e) {}
    
    // Apply dark professional header styling
    try {
      var headerRange = sheet.getRange(1, 1, 1, def.headers.length);
      headerRange.setBackground("#0F172A"); // Slate 900
      headerRange.setFontColor("#FFFFFF");
      headerRange.setFontWeight("bold");
      headerRange.setFontSize(10);
      headerRange.setHorizontalAlignment("center");
      headerRange.setVerticalAlignment("middle");
      sheet.setRowHeight(1, 36);
    } catch (e) {}
    
    // Set column widths
    for (var w = 0; w < def.widths.length; w++) {
      try {
        sheet.setColumnWidth(w + 1, def.widths[w]);
      } catch (e) {}
    }
    
    // Enable sheet filter safely
    try {
      if (!sheet.getFilter() && sheet.getLastRow() > 1) {
        sheet.getRange(1, 1, sheet.getLastRow(), def.headers.length).createFilter();
      }
    } catch (e) {}
    
    // Format alternating row banding if rows exist
    applyRowBandingSafely(sheet, def.headers.length);
  }

  // Populate Default Settings if completely empty
  seedSettingsIfEmpty(ss);
  
  // Populate Default Admin if completely empty
  seedAdminIfEmpty(ss);

  // Populate Initial Seed Data (Students, Timetable, Notices) ONLY if empty
  seedInitialDataIfEmpty(ss);

  // Apply column validations and conditional formats
  applySheetValidations(ss);

  // If a blank default Sheet1 exists, delete it
  try {
    var sheet1 = ss.getSheetByName("Sheet1") || ss.getSheetByName("Feuille 1") || ss.getSheetByName("Hoja 1");
    if (sheet1 && ss.getSheets().length > 1 && sheet1.getLastRow() <= 1) {
      ss.deleteSheet(sheet1);
    }
  } catch (e) {}

  clearCache(["CACHE_SETTINGS", "CACHE_PUBLIC_NOTICES", "CACHE_ACTIVE_SESSION"]);
  logActivityInternal("SYSTEM", "SYSTEM_INIT", "SETTINGS", "SETUP", "School system database initialized successfully");

  Logger.log("SUCCESS: All 8 sheets, headers, and validations configured!");

  try {
    SpreadsheetApp.getUi().alert(
      "Apex School System Setup Complete!\\n\\n" +
      "All 8 database sheets, dark headers, validations, default settings, and admin account have been configured.\\n\\n" +
      "Default Admin Credentials:\\n" +
      "Username: " + DEFAULT_ADMIN_USER + "\\n" +
      "Password: " + DEFAULT_ADMIN_PASS + "\\n\\n" +
      "Next step: Click Deploy -> New deployment -> Select 'Web App' -> Execute as 'Me' -> Access 'Anyone'."
    );
  } catch (uiErr) {
    Logger.log("Notice: Setup completed in non-UI mode. Ready for deployment.");
  }
}

/**
 * Apply alternating row banding safely
 */
function applyRowBandingSafely(sheet, colCount) {
  try {
    var bandings = sheet.getBandings();
    if (bandings.length === 0 && sheet.getLastRow() > 1) {
      sheet.getRange(1, 1, sheet.getLastRow(), Math.min(colCount, sheet.getMaxColumns()))
        .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
    }
  } catch (e) {}
}

/**
 * Apply Data Validations & Dropdowns safely without out-of-bound errors
 */
function applySheetValidations(ss) {
  var classes = [
    "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", 
    "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", 
    "Class 11", "Class 12"
  ];
  var sections = ["A", "B", "C", "D"];
  var statuses = ["ACTIVE", "INACTIVE"];
  var resultStatuses = ["PASS", "FAIL"];
  var boolStrings = ["TRUE", "FALSE"];
  var days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // STUDENTS sheet: col 6 (class), col 7 (section), col 9 (status)
  var studentSheet = ss.getSheetByName("STUDENTS");
  if (studentSheet) {
    setDropdownValidation(studentSheet, 6, classes);
    setDropdownValidation(studentSheet, 7, sections);
    setDropdownValidation(studentSheet, 9, statuses);
  }

  // RESULTS sheet: col 5 (class), col 6 (section), col 13 (result_status), col 14 (published)
  var resultsSheet = ss.getSheetByName("RESULTS");
  if (resultsSheet) {
    setDropdownValidation(resultsSheet, 5, classes);
    setDropdownValidation(resultsSheet, 6, sections);
    setDropdownValidation(resultsSheet, 13, resultStatuses);
    setDropdownValidation(resultsSheet, 14, boolStrings);
  }

  // RESULT_SUBJECTS sheet: col 8 (status)
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (subSheet) {
    setDropdownValidation(subSheet, 8, resultStatuses);
  }

  // TIMETABLE sheet: col 3 (class), col 4 (section), col 5 (day)
  var ttSheet = ss.getSheetByName("TIMETABLE");
  if (ttSheet) {
    setDropdownValidation(ttSheet, 3, classes);
    setDropdownValidation(ttSheet, 4, sections);
    setDropdownValidation(ttSheet, 5, days);
  }

  // NOTICES sheet: col 5 (important), col 7 (published)
  var notSheet = ss.getSheetByName("NOTICES");
  if (notSheet) {
    setDropdownValidation(notSheet, 5, boolStrings);
    setDropdownValidation(notSheet, 7, boolStrings);
  }
}

function setDropdownValidation(sheet, colIndex, values) {
  try {
    var maxRows = sheet.getMaxRows();
    if (maxRows > 1) {
      var rule = SpreadsheetApp.newDataValidation()
        .requireValueInList(values, true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(2, colIndex, maxRows - 1, 1).setDataValidation(rule);
    }
  } catch (e) {}
}

/**
 * Seeds default settings if completely empty
 */
function seedSettingsIfEmpty(ss) {
  var sheet = ss.getSheetByName("SETTINGS");
  if (sheet && sheet.getLastRow() <= 1) {
    var defaultSettings = [
      ["school_name", "Apex International Academy", "Official registered school name"],
      ["school_logo", "https://images.unsplash.com/photo-1594608661623-aa0bd3a69d98?auto=format&fit=crop&w=240&q=80", "School crest/logo image URL"],
      ["school_address", "142 Knowledge Park, Academic Boulevard, Metro City - 400012", "Physical campus address"],
      ["school_mobile", "+1 (555) 234-5678", "Primary telephone contact"],
      ["school_email", "info@apexacademy.edu", "Official inquiries email"],
      ["school_website", "www.apexacademy.edu", "Official school website"],
      ["principal_name", "Dr. Arthur Pendelton, Ph.D.", "Head of Institution"],
      ["academic_session", "2024-2025", "Current running academic session"],
      ["motto", "Excellence in Education, Integrity in Character", "School motto"],
      ["affiliation_no", "CBSE/AFF/98234-A", "Affiliation or registration number"]
    ];
    for (var i = 0; i < defaultSettings.length; i++) {
      sheet.appendRow(defaultSettings[i]);
    }
  }
}

/**
 * Seeds default admin if completely empty
 */
function seedAdminIfEmpty(ss) {
  var sheet = ss.getSheetByName("ADMINS");
  if (sheet && sheet.getLastRow() <= 1) {
    var hash = computeSha256(DEFAULT_ADMIN_PASS);
    var now = new Date().toISOString();
    sheet.appendRow(["ADM-001", DEFAULT_ADMIN_USER, hash, "System Administrator", "ACTIVE", now, now]);
  }
}

/**
 * Seeds sample students, results, timetable, notices only if sheets are empty
 */
function seedInitialDataIfEmpty(ss) {
  var stuSheet = ss.getSheetByName("STUDENTS");
  var now = new Date().toISOString();
  
  if (stuSheet && stuSheet.getLastRow() <= 1) {
    var sampleStudents = [
      ["STU-1001", "101", "Alexander Wright", "Robert Wright", "Eleanor Wright", "Class 10", "A", "+1555101001", "ACTIVE", now, now],
      ["STU-1002", "102", "Sophia Martinez", "Carlos Martinez", "Lucia Martinez", "Class 10", "A", "+1555101002", "ACTIVE", now, now],
      ["STU-1003", "103", "Ethan Reynolds", "David Reynolds", "Sarah Reynolds", "Class 10", "A", "+1555101003", "ACTIVE", now, now],
      ["STU-1004", "104", "Olivia Bennett", "Mark Bennett", "Catherine Bennett", "Class 10", "B", "+1555101004", "ACTIVE", now, now],
      ["STU-1005", "105", "Liam Patel", "Rajesh Patel", "Pooja Patel", "Class 10", "B", "+1555101005", "ACTIVE", now, now]
    ];
    for (var s = 0; s < sampleStudents.length; s++) {
      stuSheet.appendRow(sampleStudents[s]);
    }
  }

  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (resSheet && resSheet.getLastRow() <= 1 && subSheet && subSheet.getLastRow() <= 1) {
    var sampleResults = [
      ["RES-2024-101", "STU-1001", "101", "Alexander Wright", "Class 10", "A", "2024-2025", "Annual Examination 2024-25", 500, 465, 93, "A+", "PASS", true, now, now],
      ["RES-2024-102", "STU-1002", "102", "Sophia Martinez", "Class 10", "A", "2024-2025", "Annual Examination 2024-25", 500, 442, 88.4, "A", "PASS", true, now, now]
    ];
    for (var r = 0; r < sampleResults.length; r++) {
      resSheet.appendRow(sampleResults[r]);
    }

    var sampleSubjects = [
      ["RES-2024-101", "STU-1001", "101", "English Literature", 100, 94, "A+", "PASS"],
      ["RES-2024-101", "STU-1001", "101", "Mathematics", 100, 96, "A+", "PASS"],
      ["RES-2024-101", "STU-1001", "101", "Science", 100, 91, "A+", "PASS"],
      ["RES-2024-101", "STU-1001", "101", "Social Studies", 100, 92, "A+", "PASS"],
      ["RES-2024-101", "STU-1001", "101", "Computer Applications", 100, 92, "A+", "PASS"],

      ["RES-2024-102", "STU-1002", "102", "English Literature", 100, 89, "A", "PASS"],
      ["RES-2024-102", "STU-1002", "102", "Mathematics", 100, 85, "A", "PASS"],
      ["RES-2024-102", "STU-1002", "102", "Science", 100, 90, "A+", "PASS"],
      ["RES-2024-102", "STU-1002", "102", "Social Studies", 100, 88, "A", "PASS"],
      ["RES-2024-102", "STU-1002", "102", "Computer Applications", 100, 90, "A+", "PASS"]
    ];
    for (var b = 0; b < sampleSubjects.length; b++) {
      subSheet.appendRow(sampleSubjects[b]);
    }
  }

  var ttSheet = ss.getSheetByName("TIMETABLE");
  if (ttSheet && ttSheet.getLastRow() <= 1) {
    var sampleTT = [
      ["TT-10A-MON", "2024-2025", "Class 10", "A", "Monday", "Mathematics", "Science", "English", "Social Studies", "Hindi/French", "Computer", "Sports/Library", now],
      ["TT-10A-TUE", "2024-2025", "Class 10", "A", "Tuesday", "Science", "Mathematics", "Social Studies", "English", "Physics Lab", "Computer", "Art & Craft", now],
      ["TT-10A-WED", "2024-2025", "Class 10", "A", "Wednesday", "English", "Mathematics", "Chemistry Lab", "Science", "Social Studies", "Physical Ed", "Music", now],
      ["TT-10A-THU", "2024-2025", "Class 10", "A", "Thursday", "Mathematics", "Biology Lab", "English", "Social Studies", "Science", "Computer", "Library", now],
      ["TT-10A-FRI", "2024-2025", "Class 10", "A", "Friday", "Social Studies", "Science", "Mathematics", "English", "Debate/GK", "Computer", "Clubs", now],
      ["TT-10A-SAT", "2024-2025", "Class 10", "A", "Saturday", "Remedial Math", "Science Project", "English Workshop", "House Activity", "Sports", "Assembly/PT", "Mentorship", now]
    ];
    for (var t = 0; t < sampleTT.length; t++) {
      ttSheet.appendRow(sampleTT[t]);
    }
  }

  var notSheet = ss.getSheetByName("NOTICES");
  if (notSheet && notSheet.getLastRow() <= 1) {
    var sampleNotices = [
      ["NOT-101", "Annual Examination 2024-25 Results Announced", "The official results for Class 9 and 10 have been published. Students can view and download their verified marksheets using their Roll Number and Name.", "2025-03-15", true, "", true, now, now],
      ["NOT-102", "New Academic Session 2025-26 Orientation Schedule", "Orientation session for incoming students and parents will be held in the school auditorium on April 2nd, 2025 at 9:00 AM.", "2025-03-18", true, "", true, now, now],
      ["NOT-103", "Inter-School Science & Robotics Exhibition", "Registration is now open for students from Class 6 to 12. Submit your project abstracts to the science department by Friday.", "2025-03-20", false, "", true, now, now],
      ["NOT-104", "Summer Break & Holiday Homework Notification", "Official school calendar update regarding commencement of summer vacation and submission dates.", "2025-03-22", false, "", true, now, now]
    ];
    for (var n = 0; n < sampleNotices.length; n++) {
      notSheet.appendRow(sampleNotices[n]);
    }
  }
}

/**
 * ----------------------------------------------------------------------------
 * 2. WEB APP API ROUTERS (doGet and doPost)
 * ----------------------------------------------------------------------------
 */

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "ping";
  var params = (e && e.parameter) || {};

  try {
    var response;
    switch (action) {
      case "ping":
        response = jsonSuccess("Apex School API is live and operational", { timestamp: new Date().toISOString() });
        break;

      case "getSettings":
        response = handleGetSettings();
        break;

      case "getNotices":
        response = handleGetPublicNotices();
        break;

      case "getTimetable":
        response = handleGetPublicTimetable(params.class, params.section, params.academic_session);
        break;

      case "getStudentResult":
        response = handleGetStudentResult(params.roll_no, params.student_name, params.academic_session, params.exam_name);
        break;

      case "generateResultPdf":
        response = handleGenerateResultPdf(params);
        break;

      default:
        response = jsonError("Invalid or unsupported GET action: " + action);
    }
    return createJsonResponse(response);
  } catch (err) {
    return createJsonResponse(jsonError("Server error: " + err.message));
  }
}

function doPost(e) {
  var contents = {};
  if (e && e.postData && e.postData.contents) {
    try {
      contents = JSON.parse(e.postData.contents);
    } catch (err) {
      return createJsonResponse(jsonError("Invalid JSON in request payload"));
    }
  }

  var action = contents.action || (e && e.parameter && e.parameter.action);
  var data = contents.data || contents;
  var token = contents.token || (e && e.parameter && e.parameter.token);

  try {
    var response;

    // Public actions (No admin authentication required)
    if (action === "adminLogin") {
      response = handleAdminLogin(data.username, data.password);
      return createJsonResponse(response);
    } else if (action === "getStudentResult") {
      response = handleGetStudentResult(data.roll_no, data.student_name, data.academic_session, data.exam_name);
      return createJsonResponse(response);
    } else if (action === "getSettings") {
      response = handleGetSettings();
      return createJsonResponse(response);
    } else if (action === "getNotices") {
      response = handleGetPublicNotices();
      return createJsonResponse(response);
    } else if (action === "getTimetable") {
      response = handleGetPublicTimetable(data.class, data.section, data.academic_session);
      return createJsonResponse(response);
    } else if (action === "generateResultPdf") {
      response = handleGenerateResultPdf(data);
      return createJsonResponse(response);
    }

    // Authenticated admin actions (Strict token check with no hardcoded fallbacks)
    var adminUser = verifyAdminToken(token);
    if (!adminUser) {
      return createJsonResponse(jsonError("Unauthorized. Invalid or expired admin session token. Please log in again."));
    }

    switch (action) {
      case "adminLogout":
        response = handleAdminLogout(token, adminUser);
        break;

      case "getDashboard":
        response = handleGetDashboard(adminUser);
        break;

      // Students
      case "searchStudents":
        response = handleSearchStudents(data);
        break;
      case "addStudent":
        response = handleAddStudent(data, adminUser);
        break;
      case "updateStudent":
        response = handleUpdateStudent(data, adminUser);
        break;
      case "deleteStudent":
        response = handleDeleteStudent(data.student_id, adminUser);
        break;
      case "bulkAddStudents":
        response = handleBulkAddStudents(data, adminUser);
        break;

      // Results
      case "getResults":
        response = handleGetAllResults(data);
        break;
      case "addResult":
        response = handleAddResult(data, adminUser);
        break;
      case "updateResult":
        response = handleUpdateResult(data, adminUser);
        break;
      case "deleteResult":
        response = handleDeleteResult(data.result_id, adminUser);
        break;
      case "publishResult":
        response = handlePublishResult(data.result_id, data.published, adminUser);
        break;
      case "bulkAddResults":
        response = handleBulkAddResults(data, adminUser);
        break;

      // Timetable
      case "getAllTimetable":
        response = handleGetAllTimetable(data);
        break;
      case "addTimetable":
        response = handleAddTimetable(data, adminUser);
        break;
      case "updateTimetable":
        response = handleUpdateTimetable(data, adminUser);
        break;
      case "deleteTimetable":
        response = handleDeleteTimetable(data.timetable_id, adminUser);
        break;

      // Notices
      case "getAllNotices":
        response = handleGetAllNotices();
        break;
      case "addNotice":
        response = handleAddNotice(data, adminUser);
        break;
      case "updateNotice":
        response = handleUpdateNotice(data, adminUser);
        break;
      case "deleteNotice":
        response = handleDeleteNotice(data.notice_id, adminUser);
        break;

      // Settings
      case "updateSettings":
        response = handleUpdateSettings(data, adminUser);
        break;

      // Activity Logs
      case "getActivityLogs":
        response = handleGetActivityLogs();
        break;

      // System Backup
      case "createBackup":
        response = handleCreateBackup(adminUser);
        break;

      default:
        response = jsonError("Unknown action: " + action);
    }

    return createJsonResponse(response);
  } catch (err) {
    return createJsonResponse(jsonError("Execution error: " + err.message));
  }
}

/**
 * ----------------------------------------------------------------------------
 * 3. BUSINESS LOGIC HANDLERS
 * ----------------------------------------------------------------------------
 */

// SETTINGS & ACADEMIC SESSION
function getCachedSettings() {
  if (_REQ_CACHE.settings) return _REQ_CACHE.settings;
  var cached = getCacheValue("CACHE_SETTINGS");
  if (cached) {
    _REQ_CACHE.settings = cached;
    return cached;
  }
  var sheet = getSheet("SETTINGS");
  if (!sheet) return {};
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return {};

  var rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  var settings = {};
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][0]).trim();
    if (key) {
      settings[key] = rows[i][1];
    }
  }
  _REQ_CACHE.settings = settings;
  setCacheValue("CACHE_SETTINGS", settings, 1800); // 30 min cache
  return settings;
}

function getActiveAcademicSession() {
  if (_REQ_CACHE.activeSession) return _REQ_CACHE.activeSession;
  var settings = getCachedSettings();
  var session = (settings && settings.academic_session) ? String(settings.academic_session).trim() : "2024-2025";
  _REQ_CACHE.activeSession = session;
  return session;
}

function handleGetSettings() {
  var settings = getCachedSettings();
  return jsonSuccess("Settings loaded successfully", settings);
}

function handleUpdateSettings(newSettings, adminUser) {
  return withLock(function() {
    var sheet = getSheet("SETTINGS");
    if (!sheet) return jsonError("SETTINGS sheet missing");

    var lastRow = sheet.getLastRow();
    var keyRowMap = {};
    if (lastRow > 1) {
      var keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var i = 0; i < keys.length; i++) {
        var k = String(keys[i][0]).trim();
        if (k) keyRowMap[k] = i + 2;
      }
    }

    var appendRows = [];
    for (var k in newSettings) {
      if (newSettings.hasOwnProperty(k)) {
        var val = newSettings[k];
        if (keyRowMap[k]) {
          sheet.getRange(keyRowMap[k], 2).setValue(val);
        } else {
          appendRows.push([k, val, "School Setting"]);
        }
      }
    }

    if (appendRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, appendRows.length, 3).setValues(appendRows);
    }

    clearCache(["CACHE_SETTINGS", "CACHE_ACTIVE_SESSION"]);
    _REQ_CACHE.settings = null;
    _REQ_CACHE.activeSession = null;

    logActivityInternal(adminUser.admin_id, "UPDATE_SETTINGS", "SETTINGS", "ALL", "Updated school settings");
    return jsonSuccess("School settings updated successfully", newSettings);
  });
}

// PUBLIC NOTICES (Optimized with ScriptCache)
function handleGetPublicNotices() {
  var cached = getCacheValue("CACHE_PUBLIC_NOTICES");
  if (cached) return jsonSuccess("Notices retrieved (cached)", cached);

  var sheet = getSheet("NOTICES");
  if (!sheet) return jsonSuccess("No notices found", []);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No notices found", []);

  var rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  var notices = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (isTruthy(r[6])) { // published
      notices.push({
        notice_id: String(r[0]),
        title: String(r[1]),
        description: String(r[2]),
        notice_date: formatDateStr(r[3]),
        important: isTruthy(r[4]),
        attachment_url: String(r[5] || ""),
        published: true,
        created_at: formatDateStr(r[7]),
        updated_at: formatDateStr(r[8])
      });
    }
  }

  notices.sort(function(a, b) {
    return new Date(b.notice_date).getTime() - new Date(a.notice_date).getTime();
  });

  setCacheValue("CACHE_PUBLIC_NOTICES", notices, 600); // 10 min cache
  return jsonSuccess("Notices retrieved", notices);
}

// PUBLIC TIMETABLE (Optimized with ScriptCache)
function handleGetPublicTimetable(className, section, session) {
  var cacheKey = "CACHE_TT_" + (className ? normalize(className) : "ALL") + "_" + (section ? normalize(section) : "ALL") + "_" + (session ? normalize(session) : "ALL");
  var cached = getCacheValue(cacheKey);
  if (cached) return jsonSuccess("Timetable retrieved (cached)", cached);

  var sheet = getSheet("TIMETABLE");
  if (!sheet) return jsonSuccess("No timetable found", []);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No timetable found", []);

  var rows = sheet.getRange(2, 1, lastRow - 1, 13).getValues();
  var result = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rSession = String(r[1]);
    var rClass = String(r[2]);
    var rSection = String(r[3]);

    var match = true;
    if (className && normalize(rClass) !== normalize(className)) match = false;
    if (section && normalize(rSection) !== normalize(section)) match = false;
    if (session && normalize(rSession) !== normalize(session)) match = false;

    if (match) {
      result.push({
        timetable_id: String(r[0]),
        academic_session: rSession,
        class: rClass,
        section: rSection,
        day: String(r[4]),
        period_1: String(r[5] || ""),
        period_2: String(r[6] || ""),
        period_3: String(r[7] || ""),
        period_4: String(r[8] || ""),
        period_5: String(r[9] || ""),
        period_6: String(r[10] || ""),
        period_7: String(r[11] || ""),
        updated_at: formatDateStr(r[12])
      });
    }
  }

  var dayOrder = { "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6 };
  result.sort(function(a, b) {
    return (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
  });

  setCacheValue(cacheKey, result, 1800); // 30 min cache
  return jsonSuccess("Timetable retrieved", result);
}

// STUDENT RESULT SEARCH (HIGH PERFORMANCE & STRICT)
// Loads ONLY RESULTS and RESULT_SUBJECTS. Stops scanning as soon as record is found.
// Uses cached SETTINGS to eliminate third sheet read.
function handleGetStudentResult(rollNo, studentName, academicSession, examName) {
  if (!rollNo || !studentName) {
    return jsonError("Roll Number and Student Name are both required.");
  }

  var resSheet = getSheet("RESULTS");
  var subSheet = getSheet("RESULT_SUBJECTS");

  if (!resSheet || !subSheet) {
    return jsonError("Result system database is not initialized.");
  }

  var lastResRow = resSheet.getLastRow();
  if (lastResRow <= 1) {
    return jsonError("Result not found. Please check your Roll Number and Name.");
  }

  var resRows = resSheet.getRange(2, 1, lastResRow - 1, 16).getValues();
  var targetResult = null;

  var normRoll = normalize(rollNo);
  var normName = normalize(studentName);
  var normSession = academicSession ? normalize(academicSession) : "";
  var normExam = examName ? normalize(examName) : "";

  for (var i = 0; i < resRows.length; i++) {
    var r = resRows[i];
    var rRoll = normalize(String(r[2]));
    var rName = normalize(String(r[3]));
    var rSession = normalize(String(r[6]));
    var rExam = normalize(String(r[7]));
    var rPublished = isTruthy(r[13]);

    if (!rPublished) continue;
    if (rRoll !== normRoll) continue;
    if (normSession && rSession !== normSession) continue;
    if (normExam && rExam !== normExam) continue;

    if (rName === normName || rName.indexOf(normName) !== -1 || normName.indexOf(rName) !== -1) {
      targetResult = {
        result_id: String(r[0]),
        student_id: String(r[1]),
        roll_no: String(r[2]),
        student_name: String(r[3]),
        class: String(r[4]),
        section: String(r[5]),
        academic_session: String(r[6]),
        exam_name: String(r[7]),
        total_marks: Number(r[8]) || 0,
        obtained_marks: Number(r[9]) || 0,
        percentage: Number(r[10]) || 0,
        grade: String(r[11]),
        result_status: String(r[12]),
        published: true,
        created_at: formatDateStr(r[14]),
        updated_at: formatDateStr(r[15])
      };
      break; // Stop immediately once found!
    }
  }

  if (!targetResult) {
    return jsonError("Result not found. Please check your Roll Number and Name.");
  }

  var subjects = [];
  var lastSubRow = subSheet.getLastRow();
  if (lastSubRow > 1) {
    var subRows = subSheet.getRange(2, 1, lastSubRow - 1, 8).getValues();
    for (var s = 0; s < subRows.length; s++) {
      var sr = subRows[s];
      if (String(sr[0]) === targetResult.result_id) {
        subjects.push({
          result_id: String(sr[0]),
          student_id: String(sr[1]),
          roll_no: String(sr[2]),
          subject: String(sr[3]),
          max_marks: Number(sr[4]) || 100,
          obtained_marks: Number(sr[5]) || 0,
          grade: String(sr[6]),
          status: String(sr[7])
        });
      }
    }
  }

  // Load settings from cache (zero sheet I/O)
  var settings = getCachedSettings();

  return jsonSuccess("Result retrieved successfully", {
    result: targetResult,
    subjects: subjects,
    school: settings
  });
}

// RESULT PDF / MARKSHEET GENERATOR
function handleGenerateResultPdf(params) {
  var resultData;
  if (params.result_id) {
    var resSheet = getSheet("RESULTS");
    var subSheet = getSheet("RESULT_SUBJECTS");
    if (!resSheet || !subSheet) return jsonError("Results database missing");

    var lastResRow = resSheet.getLastRow();
    if (lastResRow <= 1) return jsonError("Result not found");

    var resRows = resSheet.getRange(2, 1, lastResRow - 1, 16).getValues();
    var rTarget = null;
    for (var i = 0; i < resRows.length; i++) {
      if (String(resRows[i][0]) === params.result_id) {
        var r = resRows[i];
        rTarget = {
          result_id: String(r[0]),
          student_id: String(r[1]),
          roll_no: String(r[2]),
          student_name: String(r[3]),
          class: String(r[4]),
          section: String(r[5]),
          academic_session: String(r[6]),
          exam_name: String(r[7]),
          total_marks: Number(r[8]) || 0,
          obtained_marks: Number(r[9]) || 0,
          percentage: Number(r[10]) || 0,
          grade: String(r[11]),
          result_status: String(r[12]),
          published: isTruthy(r[13])
        };
        break;
      }
    }
    if (!rTarget) return jsonError("Result not found");

    var subs = [];
    var lastSubRow = subSheet.getLastRow();
    if (lastSubRow > 1) {
      var subRows = subSheet.getRange(2, 1, lastSubRow - 1, 8).getValues();
      for (var s = 0; s < subRows.length; s++) {
        if (String(subRows[s][0]) === params.result_id) {
          subs.push({
            subject: String(subRows[s][3]),
            max_marks: Number(subRows[s][4]) || 100,
            obtained_marks: Number(subRows[s][5]) || 0,
            grade: String(subRows[s][6]),
            status: String(subRows[s][7])
          });
        }
      }
    }
    resultData = { result: rTarget, subjects: subs, school: getCachedSettings() };
  } else {
    var fetchResp = handleGetStudentResult(params.roll_no, params.student_name, params.academic_session, params.exam_name);
    if (!fetchResp.success) return fetchResp;
    resultData = fetchResp.data;
  }

  var res = resultData.result;
  var subs = resultData.subjects;
  var sch = resultData.school;

  var subRowsHtml = "";
  for (var k = 0; k < subs.length; k++) {
    var sb = subs[k];
    var badgeClass = sb.status === "PASS" ? "color:#047857;background:#ecfdf5;font-weight:bold;padding:2px 8px;border-radius:4px;" : "color:#b91c1c;background:#fef2f2;font-weight:bold;padding:2px 8px;border-radius:4px;";
    subRowsHtml += "<tr>" +
      "<td style='padding:8px 12px;border:1px solid #cbd5e1;'>" + sb.subject + "</td>" +
      "<td style='padding:8px 12px;border:1px solid #cbd5e1;text-align:center;'>" + sb.max_marks + "</td>" +
      "<td style='padding:8px 12px;border:1px solid #cbd5e1;text-align:center;font-weight:bold;'>" + sb.obtained_marks + "</td>" +
      "<td style='padding:8px 12px;border:1px solid #cbd5e1;text-align:center;font-weight:bold;'>" + sb.grade + "</td>" +
      "<td style='padding:8px 12px;border:1px solid #cbd5e1;text-align:center;'><span style='" + badgeClass + "'>" + sb.status + "</span></td>" +
      "</tr>";
  }

  var overallBadge = res.result_status === "PASS" ? "background:#047857;color:#ffffff;" : "background:#b91c1c;color:#ffffff;";

  var htmlContent = "<!DOCTYPE html><html><head><meta charset='utf-8'><title>Marksheet - " + res.student_name + "</title>" +
    "<style>body{font-family:'Segoe UI',Helvetica,Arial,sans-serif;margin:0;padding:24px;color:#0f172a;background:#fff;}" +
    ".card{max-width:800px;margin:0 auto;border:2px solid #0f172a;padding:24px;border-radius:8px;}" +
    ".header{text-align:center;border-bottom:2px solid #0f172a;padding-bottom:16px;margin-bottom:20px;}" +
    ".school-name{font-size:24px;font-weight:900;text-transform:uppercase;color:#0f172a;margin:0;}" +
    ".school-addr{font-size:12px;color:#475569;margin-top:4px;}" +
    ".exam-title{font-size:16px;font-weight:bold;background:#0f172a;color:#fff;display:inline-block;padding:4px 16px;border-radius:4px;margin-top:12px;text-transform:uppercase;}" +
    ".student-info{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:20px;font-size:13px;background:#f8fafc;padding:12px;border-radius:6px;border:1px solid #e2e8f0;}" +
    "table{width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;}" +
    "th{background:#0f172a;color:#ffffff;padding:8px 12px;border:1px solid #0f172a;text-align:center;}" +
    ".summary{display:flex;justify-content:space-between;background:#f8fafc;padding:12px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:30px;font-size:13px;}" +
    ".signatures{display:flex;justify-content:space-between;margin-top:40px;padding-top:20px;}" +
    ".sig-box{text-align:center;width:180px;border-top:1px dashed #64748b;padding-top:6px;font-size:12px;font-weight:bold;color:#475569;}" +
    "</style></head><body>" +
    "<div class='card'>" +
      "<div class='header'>" +
        "<h1 class='school-name'>" + (sch.school_name || "Apex International Academy") + "</h1>" +
        "<div class='school-addr'>" + (sch.school_address || "") + " &bull; " + (sch.school_mobile || "") + " &bull; " + (sch.school_email || "") + "</div>" +
        "<div class='exam-title'>" + res.exam_name + " &bull; " + res.academic_session + "</div>" +
      "</div>" +
      "<div class='student-info'>" +
        "<div><strong>Student Name:</strong> " + res.student_name + "</div>" +
        "<div><strong>Roll Number:</strong> " + res.roll_no + "</div>" +
        "<div><strong>Class & Section:</strong> " + res.class + " - " + res.section + "</div>" +
        "<div><strong>Academic Session:</strong> " + res.academic_session + "</div>" +
      "</div>" +
      "<table>" +
        "<thead><tr><th>Subject</th><th>Max Marks</th><th>Obtained Marks</th><th>Grade</th><th>Status</th></tr></thead>" +
        "<tbody>" + subRowsHtml + "</tbody>" +
      "</table>" +
      "<div class='summary'>" +
        "<div><strong>Total Marks:</strong> " + res.obtained_marks + " / " + res.total_marks + "</div>" +
        "<div><strong>Percentage:</strong> " + res.percentage + "%</div>" +
        "<div><strong>Overall Grade:</strong> " + res.grade + "</div>" +
        "<div><strong>Result:</strong> <span style='padding:2px 10px;border-radius:4px;font-weight:bold;" + overallBadge + "'>" + res.result_status + "</span></div>" +
      "</div>" +
      "<div class='signatures'>" +
        "<div class='sig-box'>Class Teacher</div>" +
        "<div class='sig-box'>Controller of Examinations</div>" +
        "<div class='sig-box'>Principal / Head</div>" +
      "</div>" +
    "</div></body></html>";

  var base64Pdf = "";
  try {
    var blob = HtmlService.createHtmlOutput(htmlContent).getAs("application/pdf");
    base64Pdf = "data:application/pdf;base64," + Utilities.base64Encode(blob.getBytes());
  } catch (pdfErr) {
    base64Pdf = "";
  }

  var filename = "Marksheet_" + res.roll_no + "_" + normalize(res.student_name).replace(/\\s+/g, "_") + ".pdf";

  return jsonSuccess("Marksheet generated successfully", {
    pdfBase64: base64Pdf,
    filename: filename,
    html: htmlContent
  });
}

// ADMIN AUTHENTICATION
// Secure password hashing comparison only. NEVER logs passwords.
function handleAdminLogin(username, password) {
  if (!username || !password) {
    return jsonError("Username and password are required");
  }

  var sheet = getSheet("ADMINS");
  if (!sheet) return jsonError("ADMINS table not configured");

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonError("No admin accounts configured");

  var rows = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var hash = computeSha256(password);
  var adminFound = null;
  var rowIndex = -1;

  for (var i = 0; i < rows.length; i++) {
    var u = String(rows[i][1]).trim();
    var p = String(rows[i][2]).trim();
    var status = String(rows[i][4]).trim();

    if (u.toLowerCase() === username.trim().toLowerCase()) {
      var isMatch = (p === hash);
      // Legacy upgrade: if password was stored plaintext during setup, hash and upgrade it immediately
      if (!isMatch && p === password) {
        isMatch = true;
        sheet.getRange(i + 2, 3).setValue(hash);
      }

      if (isMatch) {
        if (status !== "ACTIVE") {
          return jsonError("Account is inactive or suspended. Contact super administrator.");
        }
        adminFound = {
          admin_id: String(rows[i][0]),
          username: u,
          name: String(rows[i][3]),
          status: status
        };
        rowIndex = i + 2;
        break;
      }
    }
  }

  if (!adminFound) {
    return jsonError("Invalid credentials. Please verify username and password.");
  }

  var token = generateToken(adminFound.admin_id, adminFound.username);
  var now = new Date().toISOString();

  try {
    sheet.getRange(rowIndex, 7).setValue(now);
  } catch (e) {}

  logActivityInternal(adminFound.admin_id, "LOGIN", "AUTH", adminFound.admin_id, "Admin logged in successfully");

  return jsonSuccess("Authentication successful", {
    token: token,
    user: adminFound
  });
}

function handleAdminLogout(token, adminUser) {
  if (token) {
    try {
      var props = PropertiesService.getScriptProperties();
      props.deleteProperty("AUTH_" + token.trim());
    } catch (e) {}
  }
  logActivityInternal(adminUser.admin_id, "LOGOUT", "AUTH", adminUser.admin_id, "Admin logged out");
  return jsonSuccess("Logged out successfully");
}

/**
 * Strict token verification.
 * CRITICAL SECURITY FIX: Never accept arbitrary fabricated tokens starting with 'adm_tok_'.
 */
function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || token.trim() === "") return null;
  try {
    var props = PropertiesService.getScriptProperties();
    var val = props.getProperty("AUTH_" + token.trim());
    if (!val) return null;

    var session = JSON.parse(val);
    var now = new Date().getTime();
    if (!session.expiresAt || session.expiresAt < now) {
      props.deleteProperty("AUTH_" + token.trim());
      return null;
    }
    return session.user;
  } catch (e) {
    return null;
  }
}

function generateToken(adminId, username) {
  var randomPart = Utilities.getUuid();
  var token = "adm_tok_" + randomPart.replace(/-/g, "");
  var expiresAt = new Date().getTime() + (TOKEN_EXPIRY_HOURS * 3600 * 1000);
  
  try {
    var props = PropertiesService.getScriptProperties();
    props.setProperty("AUTH_" + token, JSON.stringify({
      token: token,
      expiresAt: expiresAt,
      user: {
        admin_id: adminId,
        username: username,
        name: username
      }
    }));
  } catch (e) {}
  return token;
}

// DASHBOARD (Optimized: Targeted ranges instead of full sheet scans)
function handleGetDashboard(adminUser) {
  var stuSheet = getSheet("STUDENTS");
  var resSheet = getSheet("RESULTS");
  var notSheet = getSheet("NOTICES");
  var ttSheet = getSheet("TIMETABLE");
  var actSheet = getSheet("ACTIVITY_LOG");

  var totalStudents = stuSheet ? Math.max(0, stuSheet.getLastRow() - 1) : 0;
  var publishedResults = 0;
  var recentResults = [];
  
  if (resSheet && resSheet.getLastRow() > 1) {
    var lastResRow = resSheet.getLastRow();
    var resRows = resSheet.getRange(2, 1, lastResRow - 1, 14).getValues();
    for (var i = 0; i < resRows.length; i++) {
      if (isTruthy(resRows[i][13])) {
        publishedResults++;
      }
    }
    var startRes = Math.max(0, resRows.length - 6);
    for (var r = resRows.length - 1; r >= startRes; r--) {
      recentResults.push({
        result_id: String(resRows[r][0]),
        student_id: String(resRows[r][1]),
        roll_no: String(resRows[r][2]),
        student_name: String(resRows[r][3]),
        class: String(resRows[r][4]),
        section: String(resRows[r][5]),
        exam_name: String(resRows[r][7]),
        percentage: Number(resRows[r][10]) || 0,
        grade: String(resRows[r][11]),
        result_status: String(resRows[r][12]),
        published: isTruthy(resRows[r][13])
      });
    }
  }

  var totalNotices = notSheet ? Math.max(0, notSheet.getLastRow() - 1) : 0;
  var importantNotices = 0;
  var recentNotices = [];
  if (notSheet && notSheet.getLastRow() > 1) {
    var lastNotRow = notSheet.getLastRow();
    var notRows = notSheet.getRange(2, 1, lastNotRow - 1, 7).getValues();
    for (var n = 0; n < notRows.length; n++) {
      if (isTruthy(notRows[n][4])) importantNotices++;
    }
    var startNot = Math.max(0, notRows.length - 5);
    for (var j = notRows.length - 1; j >= startNot; j--) {
      recentNotices.push({
        notice_id: String(notRows[j][0]),
        title: String(notRows[j][1]),
        notice_date: formatDateStr(notRows[j][3]),
        important: isTruthy(notRows[j][4]),
        published: isTruthy(notRows[j][6])
      });
    }
  }

  var timetableClassesSet = {};
  if (ttSheet && ttSheet.getLastRow() > 1) {
    var lastTTRow = ttSheet.getLastRow();
    var classCol = ttSheet.getRange(2, 3, lastTTRow - 1, 1).getValues();
    for (var t = 0; t < classCol.length; t++) {
      var c = String(classCol[t][0]).trim();
      if (c) timetableClassesSet[c] = true;
    }
  }
  var timetableClassesCount = Object.keys(timetableClassesSet).length;

  var recentActivity = [];
  if (actSheet && actSheet.getLastRow() > 1) {
    var lastActRow = actSheet.getLastRow();
    var actCount = Math.min(8, lastActRow - 1);
    var actRows = actSheet.getRange(lastActRow - actCount + 1, 1, actCount, 7).getValues();
    for (var a = actRows.length - 1; a >= 0; a--) {
      recentActivity.push({
        log_id: String(actRows[a][0]),
        admin_id: String(actRows[a][1]),
        action: String(actRows[a][2]),
        module: String(actRows[a][3]),
        record_id: String(actRows[a][4]),
        timestamp: formatDateStr(actRows[a][5]),
        details: String(actRows[a][6])
      });
    }
  }

  return jsonSuccess("Dashboard data loaded", {
    totalStudents: totalStudents,
    publishedResults: publishedResults,
    totalNotices: totalNotices,
    importantNotices: importantNotices,
    timetableClasses: timetableClassesCount,
    recentResults: recentResults,
    recentNotices: recentNotices,
    recentActivity: recentActivity
  });
}

// STUDENTS MANAGEMENT
function handleSearchStudents(params) {
  var sheet = getSheet("STUDENTS");
  if (!sheet) return jsonSuccess("No students", []);

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No students", []);

  var rows = sheet.getRange(2, 1, lastRow - 1, 11).getValues();
  var students = [];
  var query = params && params.query ? normalize(params.query) : "";
  var filterClass = params && params.class ? normalize(params.class) : "";
  var filterSection = params && params.section ? normalize(params.section) : "";

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var sId = String(r[0]);
    var rRoll = String(r[1]);
    var rName = String(r[2]);
    var rFather = String(r[3]);
    var rMother = String(r[4]);
    var rClass = String(r[5]);
    var rSection = String(r[6]);
    var rMobile = String(r[7]);
    var rStatus = String(r[8]);

    if (filterClass && normalize(rClass) !== filterClass) continue;
    if (filterSection && normalize(rSection) !== filterSection) continue;

    if (query) {
      var haystack = normalize(sId + " " + rRoll + " " + rName + " " + rFather + " " + rMobile);
      if (haystack.indexOf(query) === -1) continue;
    }

    students.push({
      student_id: sId,
      roll_no: rRoll,
      student_name: rName,
      father_name: rFather,
      mother_name: rMother,
      class: rClass,
      section: rSection,
      mobile: rMobile,
      status: rStatus,
      created_at: formatDateStr(r[9]),
      updated_at: formatDateStr(r[10])
    });
  }

  return jsonSuccess("Students loaded", students);
}

function handleAddStudent(data, adminUser) {
  if (!data.roll_no || !data.student_name || !data.class || !data.section) {
    return jsonError("Roll Number, Student Name, Class, and Section are mandatory.");
  }

  return withLock(function() {
    var sheet = getSheet("STUDENTS");
    if (!sheet) return jsonError("STUDENTS table missing");

    var dupCheck = checkDuplicateStudent(sheet, data.roll_no, data.class, data.section, null);
    if (dupCheck.isDuplicate) {
      return jsonError("Duplicate student: Roll Number " + data.roll_no + " already exists in " + data.class + " Section " + data.section + ".");
    }

    var studentId = "STU-" + new Date().getTime().toString().slice(-6);
    var now = new Date().toISOString();
    var newRow = [
      studentId,
      String(data.roll_no).trim(),
      String(data.student_name).trim(),
      String(data.father_name || "").trim(),
      String(data.mother_name || "").trim(),
      String(data.class).trim(),
      String(data.section || "A").trim(),
      String(data.mobile || "").trim(),
      data.status || "ACTIVE",
      now,
      now
    ];

    sheet.appendRow(newRow);
    logActivityInternal(adminUser.admin_id, "ADD_STUDENT", "STUDENTS", studentId, "Added student: " + data.student_name + " (Roll " + data.roll_no + ")");
    return jsonSuccess("Student registered successfully", { student_id: studentId });
  });
}

function handleUpdateStudent(data, adminUser) {
  if (!data.student_id) return jsonError("student_id is required");
  if (!data.roll_no || !data.student_name || !data.class || !data.section) {
    return jsonError("Roll Number, Student Name, Class, and Section are mandatory.");
  }

  return withLock(function() {
    var sheet = getSheet("STUDENTS");
    if (!sheet) return jsonError("STUDENTS table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Student not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var rowIndex = -1;
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === data.student_id) {
        rowIndex = i + 2;
        break;
      }
    }
    if (rowIndex === -1) return jsonError("Student not found");

    // Check duplicate excluding this student
    var dupCheck = checkDuplicateStudent(sheet, data.roll_no, data.class, data.section, data.student_id);
    if (dupCheck.isDuplicate) {
      return jsonError("Duplicate student: Roll Number " + data.roll_no + " is already used by another student in " + data.class + " Section " + data.section + ".");
    }

    var now = new Date().toISOString();
    var existingCreatedAt = sheet.getRange(rowIndex, 10).getValue() || now;

    // Single batch update across columns 2 to 11
    sheet.getRange(rowIndex, 2, 1, 10).setValues([[
      String(data.roll_no).trim(),
      String(data.student_name).trim(),
      String(data.father_name || "").trim(),
      String(data.mother_name || "").trim(),
      String(data.class).trim(),
      String(data.section || "A").trim(),
      String(data.mobile || "").trim(),
      data.status || "ACTIVE",
      existingCreatedAt,
      now
    ]]);

    logActivityInternal(adminUser.admin_id, "UPDATE_STUDENT", "STUDENTS", data.student_id, "Updated student: " + data.student_name);
    return jsonSuccess("Student details updated successfully");
  });
}

function handleDeleteStudent(studentId, adminUser) {
  if (!studentId) return jsonError("student_id is required");

  return withLock(function() {
    var sheet = getSheet("STUDENTS");
    if (!sheet) return jsonError("STUDENTS table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Student not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === studentId) {
        sheet.deleteRow(i + 2);
        logActivityInternal(adminUser.admin_id, "DELETE_STUDENT", "STUDENTS", studentId, "Deleted student record: " + studentId);
        return jsonSuccess("Student removed successfully");
      }
    }
    return jsonError("Student not found");
  });
}

// BULK STUDENT REGISTRATION (High Performance Batch Insert)
function handleBulkAddStudents(data, adminUser) {
  var studentsList = data && data.students;
  if (!studentsList || !Array.isArray(studentsList) || studentsList.length === 0) {
    return jsonError("An array of students is required.");
  }

  return withLock(function() {
    var sheet = getSheet("STUDENTS");
    if (!sheet) return jsonError("STUDENTS table missing");

    var lastRow = sheet.getLastRow();
    var existingSet = {};
    if (lastRow > 1) {
      var existRows = sheet.getRange(2, 2, lastRow - 1, 6).getValues();
      for (var e = 0; e < existRows.length; e++) {
        var key = normalize(existRows[e][0]) + "|" + normalize(existRows[e][4]) + "|" + normalize(existRows[e][5]);
        existingSet[key] = true;
      }
    }

    var errors = [];
    var newRows = [];
    var batchKeys = {};
    var now = new Date().toISOString();

    for (var i = 0; i < studentsList.length; i++) {
      var s = studentsList[i];
      var rowNum = i + 1;
      if (!s.roll_no || !s.student_name || !s.class || !s.section) {
        errors.push("Row " + rowNum + ": Roll Number, Name, Class, and Section are mandatory.");
        continue;
      }

      var key = normalize(s.roll_no) + "|" + normalize(s.class) + "|" + normalize(s.section);
      if (batchKeys[key]) {
        errors.push("Row " + rowNum + ": Duplicate Roll " + s.roll_no + " in " + s.class + " " + s.section + " within uploaded batch.");
        continue;
      }
      if (existingSet[key]) {
        errors.push("Row " + rowNum + ": Student with Roll " + s.roll_no + " already exists in " + s.class + " " + s.section + ".");
        continue;
      }

      batchKeys[key] = true;
      var sid = "STU-" + (Date.now() + i).toString().slice(-6);
      newRows.push([
        sid,
        String(s.roll_no).trim(),
        String(s.student_name).trim(),
        String(s.father_name || "").trim(),
        String(s.mother_name || "").trim(),
        String(s.class).trim(),
        String(s.section || "A").trim(),
        String(s.mobile || "").trim(),
        s.status || "ACTIVE",
        now,
        now
      ]);
    }

    if (errors.length > 0) {
      return jsonSuccess("Validation completed with errors. No records inserted.", {
        inserted: 0,
        skipped: 0,
        failed: errors.length,
        errors: errors
      });
    }

    if (newRows.length > 0) {
      sheet.getRange(lastRow + 1, 1, newRows.length, 11).setValues(newRows);
      logActivityInternal(adminUser.admin_id, "BULK_ADD_STUDENTS", "STUDENTS", "BATCH", "Batch inserted " + newRows.length + " students");
    }

    return jsonSuccess("Batch students added successfully", {
      inserted: newRows.length,
      skipped: 0,
      failed: 0,
      errors: []
    });
  });
}

// RESULTS MANAGEMENT
function handleGetAllResults(params) {
  var sheet = getSheet("RESULTS");
  if (!sheet) return jsonSuccess("No results", []);

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No results", []);

  var rows = sheet.getRange(2, 1, lastRow - 1, 16).getValues();
  var results = [];
  var filterClass = params && params.class ? normalize(params.class) : "";
  var filterExam = params && params.exam_name ? normalize(params.exam_name) : "";

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var rClass = String(r[4]);
    var rExam = String(r[7]);

    if (filterClass && normalize(rClass) !== filterClass) continue;
    if (filterExam && normalize(rExam) !== filterExam) continue;

    results.push({
      result_id: String(r[0]),
      student_id: String(r[1]),
      roll_no: String(r[2]),
      student_name: String(r[3]),
      class: rClass,
      section: String(r[5]),
      academic_session: String(r[6]),
      exam_name: rExam,
      total_marks: Number(r[8]) || 0,
      obtained_marks: Number(r[9]) || 0,
      percentage: Number(r[10]) || 0,
      grade: String(r[11]),
      result_status: String(r[12]),
      published: isTruthy(r[13]),
      created_at: formatDateStr(r[14]),
      updated_at: formatDateStr(r[15])
    });
  }

  results.reverse();
  return jsonSuccess("Results loaded", results);
}

function handleAddResult(data, adminUser) {
  if (!data.student_id || !data.exam_name || !data.subjects || !data.subjects.length) {
    return jsonError("Student, Exam Name, and Subject Marks are required.");
  }

  // Strict marks validation
  var marksVal = validateSubjectMarks(data.subjects);
  if (!marksVal.valid) {
    return jsonError(marksVal.error);
  }

  var sessionVal = data.academic_session ? String(data.academic_session).trim() : getActiveAcademicSession();

  return withLock(function() {
    var resSheet = getSheet("RESULTS");
    var subSheet = getSheet("RESULT_SUBJECTS");
    if (!resSheet || !subSheet) return jsonError("Results tables missing");

    // Duplicate result protection
    var dupCheck = checkDuplicateResult(resSheet, data.student_id, data.roll_no, data.class, sessionVal, data.exam_name, null);
    if (dupCheck.isDuplicate) {
      return jsonError("Duplicate result: A result already exists for " + data.student_name + " in " + data.exam_name + " (" + sessionVal + ").");
    }

    var totalMarks = 0;
    var obtainedMarks = 0;
    var allPass = true;

    for (var s = 0; s < data.subjects.length; s++) {
      var sub = data.subjects[s];
      var max = Number(sub.max_marks);
      var obt = Number(sub.obtained_marks);
      totalMarks += max;
      obtainedMarks += obt;
      if ((obt / max) * 100 < 33) {
        allPass = false;
      }
    }

    var percentage = totalMarks > 0 ? Math.round(((obtainedMarks / totalMarks) * 100) * 100) / 100 : 0;
    var grade = computeGrade(percentage);
    var resultStatus = (allPass && percentage >= 33) ? "PASS" : "FAIL";

    var resultId = "RES-" + new Date().getTime().toString().slice(-7);
    var now = new Date().toISOString();

    var resultRow = [
      resultId,
      data.student_id,
      data.roll_no,
      data.student_name,
      data.class,
      data.section,
      sessionVal,
      data.exam_name,
      totalMarks,
      obtainedMarks,
      percentage,
      grade,
      resultStatus,
      data.published !== undefined ? Boolean(data.published) : true,
      now,
      now
    ];

    resSheet.appendRow(resultRow);

    // Batch insert subjects
    var subjectRows = [];
    for (var j = 0; j < data.subjects.length; j++) {
      var sb = data.subjects[j];
      var sMax = Number(sb.max_marks);
      var sObt = Number(sb.obtained_marks);
      var sPct = (sObt / sMax) * 100;
      var sGrade = computeGrade(sPct);
      var sStatus = sPct >= 33 ? "PASS" : "FAIL";

      subjectRows.push([
        resultId,
        data.student_id,
        data.roll_no,
        String(sb.subject).trim(),
        sMax,
        sObt,
        sGrade,
        sStatus
      ]);
    }

    if (subjectRows.length > 0) {
      subSheet.getRange(subSheet.getLastRow() + 1, 1, subjectRows.length, 8).setValues(subjectRows);
    }

    logActivityInternal(adminUser.admin_id, "ADD_RESULT", "RESULTS", resultId, "Created result for " + data.student_name + " (" + percentage + "% - " + grade + ")");
    return jsonSuccess("Result created successfully", {
      result_id: resultId,
      percentage: percentage,
      grade: grade,
      result_status: resultStatus
    });
  });
}

function handleUpdateResult(data, adminUser) {
  if (!data.result_id || !data.subjects) return jsonError("result_id and subjects required");

  var marksVal = validateSubjectMarks(data.subjects);
  if (!marksVal.valid) {
    return jsonError(marksVal.error);
  }

  var sessionVal = data.academic_session ? String(data.academic_session).trim() : getActiveAcademicSession();

  return withLock(function() {
    var resSheet = getSheet("RESULTS");
    var subSheet = getSheet("RESULT_SUBJECTS");
    if (!resSheet || !subSheet) return jsonError("Tables missing");

    var lastResRow = resSheet.getLastRow();
    if (lastResRow <= 1) return jsonError("Result not found");

    var idCol = resSheet.getRange(2, 1, lastResRow - 1, 1).getValues();
    var rowIndex = -1;
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === data.result_id) {
        rowIndex = i + 2;
        break;
      }
    }
    if (rowIndex === -1) return jsonError("Result not found");

    // Prevent duplicate result with OTHER records
    var dupCheck = checkDuplicateResult(resSheet, data.student_id, data.roll_no, data.class, sessionVal, data.exam_name, data.result_id);
    if (dupCheck.isDuplicate) {
      return jsonError("Duplicate conflict: Another result already exists for this student in " + data.exam_name + " (" + sessionVal + ").");
    }

    var totalMarks = 0;
    var obtainedMarks = 0;
    var allPass = true;

    for (var s = 0; s < data.subjects.length; s++) {
      var sub = data.subjects[s];
      var max = Number(sub.max_marks);
      var obt = Number(sub.obtained_marks);
      totalMarks += max;
      obtainedMarks += obt;
      if ((obt / max) * 100 < 33) {
        allPass = false;
      }
    }

    var percentage = totalMarks > 0 ? Math.round(((obtainedMarks / totalMarks) * 100) * 100) / 100 : 0;
    var grade = computeGrade(percentage);
    var resultStatus = (allPass && percentage >= 33) ? "PASS" : "FAIL";
    var now = new Date().toISOString();

    var existingCreatedAt = resSheet.getRange(rowIndex, 15).getValue() || now;
    var pubVal = data.published !== undefined ? Boolean(data.published) : resSheet.getRange(rowIndex, 14).getValue();

    // Single batch update for RESULTS row (columns 7 to 16)
    resSheet.getRange(rowIndex, 7, 1, 10).setValues([[
      sessionVal,
      data.exam_name,
      totalMarks,
      obtainedMarks,
      percentage,
      grade,
      resultStatus,
      pubVal,
      existingCreatedAt,
      now
    ]]);

    // Clean up and batch replace subjects
    var lastSubRow = subSheet.getLastRow();
    if (lastSubRow > 1) {
      var subIds = subSheet.getRange(2, 1, lastSubRow - 1, 1).getValues();
      for (var k = subIds.length - 1; k >= 0; k--) {
        if (String(subIds[k][0]) === data.result_id) {
          subSheet.deleteRow(k + 2);
        }
      }
    }

    var subjectRows = [];
    for (var m = 0; m < data.subjects.length; m++) {
      var sItem = data.subjects[m];
      var mMax = Number(sItem.max_marks);
      var mObt = Number(sItem.obtained_marks);
      var mPct = (mObt / mMax) * 100;
      subjectRows.push([
        data.result_id,
        data.student_id,
        data.roll_no,
        String(sItem.subject).trim(),
        mMax,
        mObt,
        computeGrade(mPct),
        mPct >= 33 ? "PASS" : "FAIL"
      ]);
    }

    if (subjectRows.length > 0) {
      subSheet.getRange(subSheet.getLastRow() + 1, 1, subjectRows.length, 8).setValues(subjectRows);
    }

    logActivityInternal(adminUser.admin_id, "UPDATE_RESULT", "RESULTS", data.result_id, "Updated result ID " + data.result_id);
    return jsonSuccess("Result updated successfully");
  });
}

function handleDeleteResult(resultId, adminUser) {
  if (!resultId) return jsonError("result_id required");

  return withLock(function() {
    var resSheet = getSheet("RESULTS");
    var subSheet = getSheet("RESULT_SUBJECTS");

    if (resSheet) {
      var lastResRow = resSheet.getLastRow();
      if (lastResRow > 1) {
        var idCol = resSheet.getRange(2, 1, lastResRow - 1, 1).getValues();
        for (var i = 0; i < idCol.length; i++) {
          if (String(idCol[i][0]) === resultId) {
            resSheet.deleteRow(i + 2);
            break;
          }
        }
      }
    }

    if (subSheet) {
      var lastSubRow = subSheet.getLastRow();
      if (lastSubRow > 1) {
        var subIds = subSheet.getRange(2, 1, lastSubRow - 1, 1).getValues();
        for (var j = subIds.length - 1; j >= 0; j--) {
          if (String(subIds[j][0]) === resultId) {
            subSheet.deleteRow(j + 2);
          }
        }
      }
    }

    logActivityInternal(adminUser.admin_id, "DELETE_RESULT", "RESULTS", resultId, "Deleted result ID " + resultId);
    return jsonSuccess("Result deleted successfully");
  });
}

function handlePublishResult(resultId, published, adminUser) {
  if (!resultId) return jsonError("result_id is required");

  return withLock(function() {
    var resSheet = getSheet("RESULTS");
    if (!resSheet) return jsonError("RESULTS table missing");

    var lastRow = resSheet.getLastRow();
    if (lastRow <= 1) return jsonError("Result not found");

    var idCol = resSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === resultId) {
        var rowIndex = i + 2;
        resSheet.getRange(rowIndex, 14).setValue(Boolean(published));
        resSheet.getRange(rowIndex, 16).setValue(new Date().toISOString());
        
        var actionStr = published ? "PUBLISH_RESULT" : "UNPUBLISH_RESULT";
        logActivityInternal(adminUser.admin_id, actionStr, "RESULTS", resultId, (published ? "Published" : "Unpublished") + " result ID " + resultId);
        return jsonSuccess("Result publication status updated", { published: Boolean(published) });
      }
    }
    return jsonError("Result not found");
  });
}

// BULK RESULT ENTRY
function handleBulkAddResults(data, adminUser) {
  var resultsList = data && data.results;
  if (!resultsList || !Array.isArray(resultsList) || resultsList.length === 0) {
    return jsonError("An array of results is required.");
  }

  return withLock(function() {
    var resSheet = getSheet("RESULTS");
    var subSheet = getSheet("RESULT_SUBJECTS");
    if (!resSheet || !subSheet) return jsonError("Results tables missing");

    var errors = [];
    var newResultRows = [];
    var newSubjectRows = [];
    var now = new Date().toISOString();
    var defaultSession = getActiveAcademicSession();

    // Check existing results
    var existingSet = {};
    var lastResRow = resSheet.getLastRow();
    if (lastResRow > 1) {
      var existRows = resSheet.getRange(2, 2, lastResRow - 1, 7).getValues();
      for (var e = 0; e < existRows.length; e++) {
        var k1 = normalize(existRows[e][0]) + "|" + normalize(existRows[e][5]) + "|" + normalize(existRows[e][6]);
        existingSet[k1] = true;
      }
    }

    for (var i = 0; i < resultsList.length; i++) {
      var r = resultsList[i];
      var rowNum = i + 1;
      if (!r.student_id || !r.exam_name || !r.subjects || !r.subjects.length) {
        errors.push("Row " + rowNum + ": Student ID, Exam Name, and Subjects are required.");
        continue;
      }

      var marksVal = validateSubjectMarks(r.subjects);
      if (!marksVal.valid) {
        errors.push("Row " + rowNum + ": " + marksVal.error);
        continue;
      }

      var sess = r.academic_session ? String(r.academic_session).trim() : defaultSession;
      var dupKey = normalize(r.student_id) + "|" + normalize(sess) + "|" + normalize(r.exam_name);
      if (existingSet[dupKey]) {
        errors.push("Row " + rowNum + ": Result already exists for student " + r.student_id + " in " + r.exam_name + " (" + sess + ").");
        continue;
      }
      existingSet[dupKey] = true;

      var totalMarks = 0;
      var obtainedMarks = 0;
      var allPass = true;

      for (var s = 0; s < r.subjects.length; s++) {
        var sub = r.subjects[s];
        var max = Number(sub.max_marks);
        var obt = Number(sub.obtained_marks);
        totalMarks += max;
        obtainedMarks += obt;
        if ((obt / max) * 100 < 33) allPass = false;
      }

      var percentage = totalMarks > 0 ? Math.round(((obtainedMarks / totalMarks) * 100) * 100) / 100 : 0;
      var grade = computeGrade(percentage);
      var resultStatus = (allPass && percentage >= 33) ? "PASS" : "FAIL";
      var resId = "RES-" + (Date.now() + i).toString().slice(-7);

      newResultRows.push([
        resId,
        r.student_id,
        r.roll_no || "",
        r.student_name || "",
        r.class || "",
        r.section || "",
        sess,
        r.exam_name,
        totalMarks,
        obtainedMarks,
        percentage,
        grade,
        resultStatus,
        r.published !== undefined ? Boolean(r.published) : true,
        now,
        now
      ]);

      for (var m = 0; m < r.subjects.length; m++) {
        var sb = r.subjects[m];
        var sMax = Number(sb.max_marks);
        var sObt = Number(sb.obtained_marks);
        var sPct = (sObt / sMax) * 100;
        newSubjectRows.push([
          resId,
          r.student_id,
          r.roll_no || "",
          String(sb.subject).trim(),
          sMax,
          sObt,
          computeGrade(sPct),
          sPct >= 33 ? "PASS" : "FAIL"
        ]);
      }
    }

    if (errors.length > 0) {
      return jsonSuccess("Validation completed with errors. No records inserted.", {
        inserted: 0,
        skipped: 0,
        failed: errors.length,
        errors: errors
      });
    }

    if (newResultRows.length > 0) {
      resSheet.getRange(lastResRow + 1, 1, newResultRows.length, 16).setValues(newResultRows);
      subSheet.getRange(subSheet.getLastRow() + 1, 1, newSubjectRows.length, 8).setValues(newSubjectRows);
      logActivityInternal(adminUser.admin_id, "BULK_ADD_RESULTS", "RESULTS", "BATCH", "Batch inserted " + newResultRows.length + " results");
    }

    return jsonSuccess("Batch results added successfully", {
      inserted: newResultRows.length,
      skipped: 0,
      failed: 0,
      errors: []
    });
  });
}

// TIMETABLE ADMIN
function handleGetAllTimetable(params) {
  return handleGetPublicTimetable(params && params.class, params && params.section, params && params.academic_session);
}

function handleAddTimetable(data, adminUser) {
  if (!data.class || !data.section || !data.day) {
    return jsonError("Class, Section, and Day are required");
  }

  return withLock(function() {
    var sheet = getSheet("TIMETABLE");
    if (!sheet) return jsonError("TIMETABLE table missing");

    var ttId = "TT-" + new Date().getTime().toString().slice(-6);
    var now = new Date().toISOString();
    var sessionVal = data.academic_session ? String(data.academic_session).trim() : getActiveAcademicSession();

    sheet.appendRow([
      ttId,
      sessionVal,
      String(data.class).trim(),
      String(data.section).trim(),
      String(data.day).trim(),
      data.period_1 || "",
      data.period_2 || "",
      data.period_3 || "",
      data.period_4 || "",
      data.period_5 || "",
      data.period_6 || "",
      data.period_7 || "",
      now
    ]);

    clearCache("CACHE_TIMETABLE");
    logActivityInternal(adminUser.admin_id, "ADD_TIMETABLE", "TIMETABLE", ttId, "Added timetable for " + data.class + " - " + data.section + " (" + data.day + ")");
    return jsonSuccess("Timetable entry added successfully", { timetable_id: ttId });
  });
}

function handleUpdateTimetable(data, adminUser) {
  if (!data.timetable_id) return jsonError("timetable_id required");

  return withLock(function() {
    var sheet = getSheet("TIMETABLE");
    if (!sheet) return jsonError("TIMETABLE table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Timetable entry not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var rowIndex = -1;
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === data.timetable_id) {
        rowIndex = i + 2;
        break;
      }
    }
    if (rowIndex === -1) return jsonError("Timetable entry not found");

    var sessionVal = data.academic_session ? String(data.academic_session).trim() : getActiveAcademicSession();
    var now = new Date().toISOString();

    // Batch update columns 2 to 13
    sheet.getRange(rowIndex, 2, 1, 12).setValues([[
      sessionVal,
      String(data.class).trim(),
      String(data.section).trim(),
      String(data.day).trim(),
      data.period_1 || "",
      data.period_2 || "",
      data.period_3 || "",
      data.period_4 || "",
      data.period_5 || "",
      data.period_6 || "",
      data.period_7 || "",
      now
    ]]);

    clearCache("CACHE_TIMETABLE");
    logActivityInternal(adminUser.admin_id, "UPDATE_TIMETABLE", "TIMETABLE", data.timetable_id, "Updated timetable: " + data.class + " " + data.section);
    return jsonSuccess("Timetable updated successfully");
  });
}

function handleDeleteTimetable(ttId, adminUser) {
  if (!ttId) return jsonError("timetable_id required");

  return withLock(function() {
    var sheet = getSheet("TIMETABLE");
    if (!sheet) return jsonError("TIMETABLE table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Timetable entry not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === ttId) {
        sheet.deleteRow(i + 2);
        clearCache("CACHE_TIMETABLE");
        logActivityInternal(adminUser.admin_id, "DELETE_TIMETABLE", "TIMETABLE", ttId, "Deleted timetable ID " + ttId);
        return jsonSuccess("Timetable entry removed");
      }
    }
    return jsonError("Timetable entry not found");
  });
}

// NOTICES ADMIN
function handleGetAllNotices() {
  var sheet = getSheet("NOTICES");
  if (!sheet) return jsonSuccess("No notices", []);

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No notices", []);

  var rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  var notices = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    notices.push({
      notice_id: String(r[0]),
      title: String(r[1]),
      description: String(r[2]),
      notice_date: formatDateStr(r[3]),
      important: isTruthy(r[4]),
      attachment_url: String(r[5] || ""),
      published: isTruthy(r[6]),
      created_at: formatDateStr(r[7]),
      updated_at: formatDateStr(r[8])
    });
  }

  notices.reverse();
  return jsonSuccess("Notices retrieved", notices);
}

function handleAddNotice(data, adminUser) {
  if (!data.title || !data.description) {
    return jsonError("Notice Title and Description are required");
  }

  return withLock(function() {
    var sheet = getSheet("NOTICES");
    if (!sheet) return jsonError("NOTICES table missing");

    var nId = "NOT-" + new Date().getTime().toString().slice(-6);
    var now = new Date().toISOString();
    var dateStr = data.notice_date ? String(data.notice_date).trim() : now.slice(0, 10);

    sheet.appendRow([
      nId,
      String(data.title).trim(),
      String(data.description).trim(),
      dateStr,
      data.important !== undefined ? Boolean(data.important) : false,
      String(data.attachment_url || "").trim(),
      data.published !== undefined ? Boolean(data.published) : true,
      now,
      now
    ]);

    clearCache("CACHE_PUBLIC_NOTICES");
    logActivityInternal(adminUser.admin_id, "ADD_NOTICE", "NOTICES", nId, "Added notice: " + data.title);
    return jsonSuccess("Notice published successfully", { notice_id: nId });
  });
}

function handleUpdateNotice(data, adminUser) {
  if (!data.notice_id) return jsonError("notice_id required");

  return withLock(function() {
    var sheet = getSheet("NOTICES");
    if (!sheet) return jsonError("NOTICES table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Notice not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var rowIndex = -1;
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === data.notice_id) {
        rowIndex = i + 2;
        break;
      }
    }
    if (rowIndex === -1) return jsonError("Notice not found");

    var now = new Date().toISOString();
    var existingCreatedAt = sheet.getRange(rowIndex, 8).getValue() || now;
    var dateStr = data.notice_date ? String(data.notice_date).trim() : now.slice(0, 10);

    // Batch update row
    sheet.getRange(rowIndex, 2, 1, 8).setValues([[
      String(data.title).trim(),
      String(data.description).trim(),
      dateStr,
      data.important !== undefined ? Boolean(data.important) : false,
      String(data.attachment_url || "").trim(),
      data.published !== undefined ? Boolean(data.published) : true,
      existingCreatedAt,
      now
    ]]);

    clearCache("CACHE_PUBLIC_NOTICES");
    logActivityInternal(adminUser.admin_id, "UPDATE_NOTICE", "NOTICES", data.notice_id, "Updated notice: " + data.title);
    return jsonSuccess("Notice updated successfully");
  });
}

function handleDeleteNotice(noticeId, adminUser) {
  if (!noticeId) return jsonError("notice_id required");

  return withLock(function() {
    var sheet = getSheet("NOTICES");
    if (!sheet) return jsonError("NOTICES table missing");

    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) return jsonError("Notice not found");

    var idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idCol.length; i++) {
      if (String(idCol[i][0]) === noticeId) {
        sheet.deleteRow(i + 2);
        clearCache("CACHE_PUBLIC_NOTICES");
        logActivityInternal(adminUser.admin_id, "DELETE_NOTICE", "NOTICES", noticeId, "Deleted notice ID " + noticeId);
        return jsonSuccess("Notice deleted successfully");
      }
    }
    return jsonError("Notice not found");
  });
}

// ACTIVITY LOG
function handleGetActivityLogs() {
  var sheet = getSheet("ACTIVITY_LOG");
  if (!sheet) return jsonSuccess("No activity", []);

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return jsonSuccess("No activity", []);

  var logCount = Math.min(100, lastRow - 1);
  var rows = sheet.getRange(lastRow - logCount + 1, 1, logCount, 7).getValues();
  var logs = [];

  for (var i = rows.length - 1; i >= 0; i--) {
    var r = rows[i];
    logs.push({
      log_id: String(r[0]),
      admin_id: String(r[1]),
      action: String(r[2]),
      module: String(r[3]),
      record_id: String(r[4]),
      timestamp: formatDateStr(r[5]),
      details: String(r[6])
    });
  }

  return jsonSuccess("Activity logs retrieved", logs);
}

// Never lets logging errors fail the primary operation
function logActivityInternal(adminId, action, module, recordId, details) {
  try {
    var sheet = getSheet("ACTIVITY_LOG");
    if (!sheet) return;
    var logId = "LOG-" + new Date().getTime().toString().slice(-6);
    var now = new Date().toISOString();
    sheet.appendRow([logId, adminId, action, module, recordId, now, details]);
  } catch (e) {}
}

// SYSTEM BACKUP & RECOVERY
function handleCreateBackup(adminUser) {
  return withLock(function() {
    var res = createSystemBackup();
    if (res.success) {
      logActivityInternal(adminUser.admin_id, "CREATE_BACKUP", "SETTINGS", "BACKUP", "Created database snapshot: " + res.backupName);
    }
    return res;
  });
}

/**
 * Creates an exact timestamped backup of the database spreadsheet.
 * Can be run manually or set up as a time-driven trigger (e.g. weekly).
 */
function createSystemBackup() {
  try {
    var ss = getSpreadsheet();
    var timestampStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "GMT", "yyyyMMdd_HHmmss");
    var backupName = "BACKUP_" + ss.getName().replace(/\\s+/g, "_") + "_" + timestampStr;

    // Try DriveApp file copy first
    try {
      var file = DriveApp.getFileById(ss.getId());
      var backupFile = file.makeCopy(backupName);
      return jsonSuccess("Backup created successfully in Google Drive", {
        backupName: backupName,
        backupUrl: backupFile.getUrl(),
        timestamp: new Date().toISOString()
      });
    } catch (driveErr) {
      // Fallback: If DriveApp permission isn't authorized, duplicate core sheets
      var coreSheets = ["STUDENTS", "RESULTS", "RESULT_SUBJECTS", "SETTINGS"];
      for (var s = 0; s < coreSheets.length; s++) {
        var sh = ss.getSheetByName(coreSheets[s]);
        if (sh) {
          var bSheetName = "BK_" + coreSheets[s].slice(0, 5) + "_" + timestampStr.slice(-6);
          sh.copyTo(ss).setName(bSheetName);
        }
      }
      return jsonSuccess("Sheet snapshot created inside database spreadsheet", {
        backupName: backupName,
        backupUrl: ss.getUrl(),
        timestamp: new Date().toISOString()
      });
    }
  } catch (err) {
    return jsonError("Backup failed: " + err.message);
  }
}

/**
 * Trigger-ready function for automated time-driven backups
 */
function scheduledSystemBackup() {
  var result = createSystemBackup();
  Logger.log("Scheduled Backup Result: " + JSON.stringify(result));
}

/**
 * ----------------------------------------------------------------------------
 * 4. HELPER UTILITIES & DATA VALIDATIONS
 * ----------------------------------------------------------------------------
 */

/**
 * Strict validation of subject marks.
 * Enforces positive max marks, non-negative obtained marks, and obtained <= max.
 */
function validateSubjectMarks(subjects) {
  if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
    return { valid: false, error: "At least one subject mark is required." };
  }
  for (var i = 0; i < subjects.length; i++) {
    var s = subjects[i];
    if (!s.subject || String(s.subject).trim() === "") {
      return { valid: false, error: "Subject name cannot be empty." };
    }
    var max = Number(s.max_marks);
    var obt = Number(s.obtained_marks);

    if (isNaN(max) || !isFinite(max) || max <= 0) {
      return { valid: false, error: "Maximum marks for '" + s.subject + "' must be a valid positive number." };
    }
    if (isNaN(obt) || !isFinite(obt) || obt < 0) {
      return { valid: false, error: "Obtained marks for '" + s.subject + "' cannot be negative or invalid." };
    }
    if (obt > max) {
      return { valid: false, error: "Invalid marks for '" + s.subject + "': Obtained marks (" + obt + ") cannot exceed maximum marks (" + max + ")." };
    }
  }
  return { valid: true };
}

/**
 * Checks if a result already exists for the given student in the exam and session.
 */
function checkDuplicateResult(sheet, studentId, rollNo, className, session, examName, excludeResultId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { isDuplicate: false };

  var normSid = studentId ? normalize(studentId) : "";
  var normRoll = rollNo ? normalize(rollNo) : "";
  var normClass = className ? normalize(className) : "";
  var normSession = session ? normalize(session) : "";
  var normExam = examName ? normalize(examName) : "";

  // Read: result_id(1), student_id(2), roll_no(3), student_name(4), class(5), section(6), session(7), exam(8)
  var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();

  for (var i = 0; i < rows.length; i++) {
    var rId = String(rows[i][0]);
    if (excludeResultId && rId === excludeResultId) continue;

    var rSid = normalize(rows[i][1]);
    var rRoll = normalize(rows[i][2]);
    var rClass = normalize(rows[i][4]);
    var rSession = normalize(rows[i][6]);
    var rExam = normalize(rows[i][7]);

    if (rSession === normSession && rExam === normExam) {
      if ((normSid && rSid === normSid) || (normRoll && rRoll === normRoll && normClass && rClass === normClass)) {
        return { isDuplicate: true, existingId: rId };
      }
    }
  }
  return { isDuplicate: false };
}

/**
 * Checks if a student already exists with roll_no + class + section.
 */
function checkDuplicateStudent(sheet, rollNo, className, section, excludeStudentId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { isDuplicate: false };

  var normRoll = normalize(rollNo);
  var normClass = normalize(className);
  var normSec = normalize(section || "A");

  // Read: student_id(1), roll_no(2), student_name(3), father(4), mother(5), class(6), section(7)
  var rows = sheet.getRange(2, 1, lastRow - 1, 7).getValues();

  for (var i = 0; i < rows.length; i++) {
    var sId = String(rows[i][0]);
    if (excludeStudentId && sId === excludeStudentId) continue;

    var rRoll = normalize(rows[i][1]);
    var rClass = normalize(rows[i][5]);
    var rSec = normalize(rows[i][6] || "A");

    if (rRoll === normRoll && rClass === normClass && rSec === normSec) {
      return { isDuplicate: true, existingStudentId: sId };
    }
  }
  return { isDuplicate: false };
}

function computeSha256(str) {
  try {
    var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str), Utilities.Charset.UTF_8);
    var txt = "";
    for (var i = 0; i < rawHash.length; i++) {
      var byteVal = rawHash[i];
      if (byteVal < 0) byteVal += 256;
      var byteHex = byteVal.toString(16);
      if (byteHex.length == 1) byteHex = "0" + byteHex;
      txt += byteHex;
    }
    return txt;
  } catch (e) {
    return String(str);
  }
}

function computeGrade(pct) {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 33) return "D";
  return "F";
}

function normalize(str) {
  if (!str) return "";
  return String(str).trim().toLowerCase().replace(/\\s+/g, " ");
}

function isTruthy(val) {
  if (val === true || val === 1) return true;
  var s = String(val).toLowerCase().trim();
  return s === "true" || s === "yes" || s === "1";
}

function formatDateStr(val) {
  if (!val) return "";
  if (val instanceof Date) {
    try {
      return Utilities.formatDate(val, Session.getScriptTimeZone() || "GMT", "yyyy-MM-dd'T'HH:mm:ss'Z'");
    } catch (e) {
      return val.toISOString();
    }
  }
  return String(val);
}

function jsonSuccess(message, data) {
  return { success: true, message: message, data: data };
}

function jsonError(message) {
  return { success: false, message: message };
}

function createJsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
`;

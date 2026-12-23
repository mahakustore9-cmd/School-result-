/**
 * ============================================================================
 * APEX SCHOOL MANAGEMENT & RESULT SYSTEM - GOOGLE APPS SCRIPT BACKEND
 * ============================================================================
 * Production-ready Web App API and automatic spreadsheet database initializer.
 * 
 * INSTRUCTIONS:
 * 1. Open your Google Spreadsheet.
 * 2. In top menu, click Extensions -> Apps Script.
 * 3. Replace all existing code with this file.
 * 4. Run setupSchoolSystem() from the dropdown to initialize sheets & formatting.
 * 5. Click Deploy -> New deployment -> Select type: Web App.
 *    - Description: "School Result System V1"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 6. Copy the Web App URL and paste it into your school portal's Admin Settings.
 * ============================================================================
 */

// Configuration Constants
var DEFAULT_ADMIN_USER = "admin";
var DEFAULT_ADMIN_PASS = "School@2025"; // Admin can change this or set custom hash
var TOKEN_EXPIRY_HOURS = 24;

/**
 * ----------------------------------------------------------------------------
 * 1. AUTOMATIC DATABASE SETUP & FORMATTING FUNCTION
 * ----------------------------------------------------------------------------
 * Creates all 8 tables, applies dark professional headers, column widths,
 * freezing, alternating bands, validations, filters, and seed data.
 */
function setupSchoolSystem() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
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
    if (!isNew && sheet.getLastRow() >= 1) {
      existingHeaders = sheet.getRange(1, 1, 1, Math.min(sheet.getLastColumn(), def.headers.length)).getValues()[0];
    }
    
    var needHeaders = existingHeaders.length === 0 || existingHeaders[0] === "";
    if (needHeaders) {
      sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    }
    
    // Freeze top row
    sheet.setFrozenRows(1);
    
    // Apply dark professional header styling
    var headerRange = sheet.getRange(1, 1, 1, def.headers.length);
    headerRange.setBackground("#0F172A"); // Slate 900
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    headerRange.setFontFamily("Segoe UI");
    headerRange.setFontSize(10);
    headerRange.setHorizontalAlignment("center");
    headerRange.setVerticalAlignment("middle");
    sheet.setRowHeight(1, 36);
    
    // Set column widths
    for (var w = 0; w < def.widths.length; w++) {
      sheet.setColumnWidth(w + 1, def.widths[w]);
    }
    
    // Enable sheet filter if none exists
    if (!sheet.getFilter() && sheet.getLastRow() > 0) {
      try {
        sheet.getRange(1, 1, Math.max(2, sheet.getLastRow()), def.headers.length).createFilter();
      } catch (e) {
        // Ignore filter conflict
      }
    }
    
    // Format alternating row banding if not present
    applyRowBanding(sheet, def.headers.length);
  }

  // Populate Default Settings if empty
  seedSettingsIfEmpty(ss);
  
  // Populate Default Admin if empty
  seedAdminIfEmpty(ss);

  // Populate Initial Seed Data (Students, Timetable, Notices)
  seedInitialDataIfEmpty(ss);

  // Apply column validations and conditional formats
  applySheetValidations(ss);

  logActivityInternal(ss, "SYSTEM", "SYSTEM_INIT", "SETTINGS", "SETUP", "School system database initialized successfully");

  SpreadsheetApp.getUi().alert(
    "Apex School System Setup Complete!\n\n" +
    "All 8 sheets, dark headers, validations, default settings, and admin account have been configured.\n\n" +
    "Default Admin Credentials:\n" +
    "Username: " + DEFAULT_ADMIN_USER + "\n" +
    "Password: " + DEFAULT_ADMIN_PASS + "\n\n" +
    "Next step: Click Deploy -> New deployment -> Select 'Web App' -> Execute as 'Me' -> Access 'Anyone'."
  );
}

/**
 * Apply alternating row banding
 */
function applyRowBanding(sheet, colCount) {
  var bandings = sheet.getBandings();
  if (bandings.length === 0) {
    try {
      sheet.getRange(1, 1, Math.max(20, sheet.getLastRow()), colCount)
        .applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
    } catch(e) {}
  }
}

/**
 * Apply Data Validations & Dropdowns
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

  // STUDENTS sheet validations
  var studentSheet = ss.getSheetByName("STUDENTS");
  if (studentSheet) {
    setDropdownValidation(studentSheet, "F2:F2000", classes); // class
    setDropdownValidation(studentSheet, "G2:G2000", sections); // section
    setDropdownValidation(studentSheet, "I2:I2000", statuses); // status
  }

  // RESULTS sheet validations
  var resultsSheet = ss.getSheetByName("RESULTS");
  if (resultsSheet) {
    setDropdownValidation(resultsSheet, "E2:E2000", classes);
    setDropdownValidation(resultsSheet, "F2:F2000", sections);
    setDropdownValidation(resultsSheet, "M2:M2000", resultStatuses);
    setDropdownValidation(resultsSheet, "N2:N2000", boolStrings);
  }

  // RESULT_SUBJECTS sheet validations
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (subSheet) {
    setDropdownValidation(subSheet, "H2:H2000", resultStatuses);
  }

  // TIMETABLE sheet validations
  var ttSheet = ss.getSheetByName("TIMETABLE");
  if (ttSheet) {
    setDropdownValidation(ttSheet, "C2:C1000", classes);
    setDropdownValidation(ttSheet, "D2:D1000", sections);
    setDropdownValidation(ttSheet, "E2:E1000", days);
  }

  // NOTICES sheet validations
  var notSheet = ss.getSheetByName("NOTICES");
  if (notSheet) {
    setDropdownValidation(notSheet, "E2:E1000", boolStrings);
    setDropdownValidation(notSheet, "G2:G1000", boolStrings);
  }
}

function setDropdownValidation(sheet, a1Notation, values) {
  try {
    var rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(values, true)
      .setAllowInvalid(false)
      .build();
    sheet.getRange(a1Notation).setDataValidation(rule);
  } catch (e) {}
}

/**
 * Seeds default settings
 */
function seedSettingsIfEmpty(ss) {
  var sheet = ss.getSheetByName("SETTINGS");
  if (sheet.getLastRow() <= 1) {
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
    sheet.getRange(2, 1, defaultSettings.length, 3).setValues(defaultSettings);
  }
}

/**
 * Seeds default admin
 */
function seedAdminIfEmpty(ss) {
  var sheet = ss.getSheetByName("ADMINS");
  if (sheet.getLastRow() <= 1) {
    var hash = computeSha256(DEFAULT_ADMIN_PASS);
    var now = new Date().toISOString();
    var defaultAdmin = [
      ["ADM-001", DEFAULT_ADMIN_USER, hash, "System Administrator", "ACTIVE", now, now]
    ];
    sheet.getRange(2, 1, 1, 7).setValues(defaultAdmin);
  }
}

/**
 * Seeds sample students, results, timetable, notices
 */
function seedInitialDataIfEmpty(ss) {
  var stuSheet = ss.getSheetByName("STUDENTS");
  var now = new Date().toISOString();
  
  if (stuSheet.getLastRow() <= 1) {
    var sampleStudents = [
      ["STU-1001", "101", "Alexander Wright", "Robert Wright", "Eleanor Wright", "Class 10", "A", "+1555101001", "ACTIVE", now, now],
      ["STU-1002", "102", "Sophia Martinez", "Carlos Martinez", "Lucia Martinez", "Class 10", "A", "+1555101002", "ACTIVE", now, now],
      ["STU-1003", "103", "Ethan Reynolds", "David Reynolds", "Sarah Reynolds", "Class 10", "A", "+1555101003", "ACTIVE", now, now],
      ["STU-1004", "104", "Olivia Bennett", "Mark Bennett", "Catherine Bennett", "Class 10", "B", "+1555101004", "ACTIVE", now, now],
      ["STU-1005", "105", "Liam Patel", "Rajesh Patel", "Pooja Patel", "Class 10", "B", "+1555101005", "ACTIVE", now, now]
    ];
    stuSheet.getRange(2, 1, sampleStudents.length, 11).setValues(sampleStudents);
  }

  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (resSheet.getLastRow() <= 1) {
    var sampleResults = [
      ["RES-2024-101", "STU-1001", "101", "Alexander Wright", "Class 10", "A", "2024-2025", "Annual Examination 2024-25", 500, 465, 93, "A+", "PASS", true, now, now],
      ["RES-2024-102", "STU-1002", "102", "Sophia Martinez", "Class 10", "A", "2024-2025", "Annual Examination 2024-25", 500, 442, 88.4, "A", "PASS", true, now, now]
    ];
    resSheet.getRange(2, 1, sampleResults.length, 16).setValues(sampleResults);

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
    subSheet.getRange(2, 1, sampleSubjects.length, 8).setValues(sampleSubjects);
  }

  var ttSheet = ss.getSheetByName("TIMETABLE");
  if (ttSheet.getLastRow() <= 1) {
    var sampleTT = [
      ["TT-10A-MON", "2024-2025", "Class 10", "A", "Monday", "Mathematics", "Science", "English", "Social Studies", "Hindi/French", "Computer", "Sports/Library", now],
      ["TT-10A-TUE", "2024-2025", "Class 10", "A", "Tuesday", "Science", "Mathematics", "Social Studies", "English", "Physics Lab", "Computer", "Art & Craft", now],
      ["TT-10A-WED", "2024-2025", "Class 10", "A", "Wednesday", "English", "Mathematics", "Chemistry Lab", "Science", "Social Studies", "Physical Ed", "Music", now],
      ["TT-10A-THU", "2024-2025", "Class 10", "A", "Thursday", "Mathematics", "Biology Lab", "English", "Social Studies", "Science", "Computer", "Library", now],
      ["TT-10A-FRI", "2024-2025", "Class 10", "A", "Friday", "Social Studies", "Science", "Mathematics", "English", "Debate/GK", "Computer", "Clubs", now],
      ["TT-10A-SAT", "2024-2025", "Class 10", "A", "Saturday", "Remedial Math", "Science Project", "English Workshop", "House Activity", "Sports", "Assembly/PT", "Mentorship", now]
    ];
    ttSheet.getRange(2, 1, sampleTT.length, 13).setValues(sampleTT);
  }

  var notSheet = ss.getSheetByName("NOTICES");
  if (notSheet.getLastRow() <= 1) {
    var sampleNotices = [
      ["NOT-101", "Annual Examination 2024-25 Results Announced", "The official results for Class 9 and 10 have been published. Students can view and download their verified marksheets using their Roll Number and Name.", "2025-03-15", true, "", true, now, now],
      ["NOT-102", "New Academic Session 2025-26 Orientation Schedule", "Orientation session for incoming students and parents will be held in the school auditorium on April 2nd, 2025 at 9:00 AM.", "2025-03-18", true, "", true, now, now],
      ["NOT-103", "Inter-School Science & Robotics Exhibition", "Registration is now open for students from Class 6 to 12. Submit your project abstracts to the science department by Friday.", "2025-03-20", false, "", true, now, now],
      ["NOT-104", "Summer Break & Holiday Homework Notification", "Official school calendar update regarding commencement of summer vacation and submission dates.", "2025-03-22", false, "", true, now, now]
    ];
    notSheet.getRange(2, 1, sampleNotices.length, 9).setValues(sampleNotices);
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

    // Public actions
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
    }

    // Authenticated admin actions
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

// SETTINGS
function handleGetSettings() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("SETTINGS");
  if (!sheet) return jsonError("SETTINGS sheet missing");

  var rows = sheet.getDataRange().getValues();
  var settings = {};
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0]).trim();
    var val = rows[i][1];
    if (key) {
      settings[key] = val;
    }
  }
  return jsonSuccess("Settings loaded successfully", settings);
}

function handleUpdateSettings(newSettings, adminUser) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("SETTINGS");
  if (!sheet) return jsonError("SETTINGS sheet missing");

  var rows = sheet.getDataRange().getValues();
  var keyRowMap = {};
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0]).trim();
    if (key) {
      keyRowMap[key] = i + 1; // 1-based index
    }
  }

  for (var k in newSettings) {
    if (newSettings.hasOwnProperty(k)) {
      var val = newSettings[k];
      if (keyRowMap[k]) {
        sheet.getRange(keyRowMap[k], 2).setValue(val);
      } else {
        sheet.appendRow([k, val, "Custom setting"]);
      }
    }
  }

  logActivityInternal(ss, adminUser.admin_id, "UPDATE_SETTINGS", "SETTINGS", "ALL", "Updated school settings");
  return jsonSuccess("School settings updated successfully", newSettings);
}

// PUBLIC NOTICES
function handleGetPublicNotices() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("NOTICES");
  if (!sheet) return jsonSuccess("No notices found", []);

  var rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) return jsonSuccess("No notices found", []);

  var notices = [];
  for (var i = 1; i < rows.length; i++) {
    var published = isTruthy(rows[i][6]);
    if (published) {
      notices.push({
        notice_id: String(rows[i][0]),
        title: String(rows[i][1]),
        description: String(rows[i][2]),
        notice_date: formatDateStr(rows[i][3]),
        important: isTruthy(rows[i][4]),
        attachment_url: String(rows[i][5] || ""),
        published: true,
        created_at: formatDateStr(rows[i][7]),
        updated_at: formatDateStr(rows[i][8])
      });
    }
  }

  // Sort latest first
  notices.sort(function(a, b) {
    return new Date(b.notice_date).getTime() - new Date(a.notice_date).getTime();
  });

  return jsonSuccess("Notices retrieved", notices);
}

// PUBLIC TIMETABLE
function handleGetPublicTimetable(className, section, session) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("TIMETABLE");
  if (!sheet) return jsonSuccess("No timetable found", []);

  var rows = sheet.getDataRange().getValues();
  var result = [];

  for (var i = 1; i < rows.length; i++) {
    var rSession = String(rows[i][1]);
    var rClass = String(rows[i][2]);
    var rSection = String(rows[i][3]);

    var match = true;
    if (className && normalize(rClass) !== normalize(className)) match = false;
    if (section && normalize(rSection) !== normalize(section)) match = false;
    if (session && normalize(rSession) !== normalize(session)) match = false;

    if (match) {
      result.push({
        timetable_id: String(rows[i][0]),
        academic_session: rSession,
        class: rClass,
        section: rSection,
        day: String(rows[i][4]),
        period_1: String(rows[i][5] || ""),
        period_2: String(rows[i][6] || ""),
        period_3: String(rows[i][7] || ""),
        period_4: String(rows[i][8] || ""),
        period_5: String(rows[i][9] || ""),
        period_6: String(rows[i][10] || ""),
        period_7: String(rows[i][11] || ""),
        updated_at: formatDateStr(rows[i][12])
      });
    }
  }

  // Order by day of week
  var dayOrder = { "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6 };
  result.sort(function(a, b) {
    return (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
  });

  return jsonSuccess("Timetable retrieved", result);
}

// STUDENT RESULT SEARCH (STRICT & SECURE)
function handleGetStudentResult(rollNo, studentName, academicSession, examName) {
  if (!rollNo || !studentName) {
    return jsonError("Roll Number and Student Name are both required.");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  var settingsSheet = ss.getSheetByName("SETTINGS");

  if (!resSheet || !subSheet) {
    return jsonError("Result system database is not initialized.");
  }

  var resRows = resSheet.getDataRange().getValues();
  var targetResult = null;

  var normRoll = normalize(rollNo);
  var normName = normalize(studentName);
  var normSession = academicSession ? normalize(academicSession) : "";
  var normExam = examName ? normalize(examName) : "";

  for (var i = 1; i < resRows.length; i++) {
    var r = resRows[i];
    var rRoll = normalize(String(r[2]));
    var rName = normalize(String(r[3]));
    var rSession = normalize(String(r[6]));
    var rExam = normalize(String(r[7]));
    var rPublished = isTruthy(r[13]);

    // Check published status
    if (!rPublished) continue;

    // Check roll number match
    if (rRoll !== normRoll) continue;

    // Check session if specified
    if (normSession && rSession !== normSession) continue;

    // Check exam name if specified
    if (normExam && rExam !== normExam) continue;

    // Check student name (contains or exact)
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
      break;
    }
  }

  if (!targetResult) {
    return jsonError("Result not found. Please check your Roll Number and Name.");
  }

  // Load matching subjects
  var subRows = subSheet.getDataRange().getValues();
  var subjects = [];
  for (var s = 1; s < subRows.length; s++) {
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

  // Load school settings
  var settings = {};
  if (settingsSheet) {
    var setRows = settingsSheet.getDataRange().getValues();
    for (var k = 1; k < setRows.length; k++) {
      var key = String(setRows[k][0]).trim();
      if (key) settings[key] = setRows[k][1];
    }
  }

  // Return ONLY the matching student result
  return jsonSuccess("Result retrieved successfully", {
    result: targetResult,
    subjects: subjects,
    school: settings
  });
}

// ADMIN AUTHENTICATION
function handleAdminLogin(username, password) {
  if (!username || !password) {
    return jsonError("Username and password are required");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("ADMINS");
  if (!sheet) return jsonError("ADMINS table not configured");

  var rows = sheet.getDataRange().getValues();
  var hash = computeSha256(password);
  var adminFound = null;
  var rowIndex = -1;

  for (var i = 1; i < rows.length; i++) {
    var u = String(rows[i][1]).trim();
    var p = String(rows[i][2]).trim();
    var status = String(rows[i][4]).trim();

    if (u.toLowerCase() === username.trim().toLowerCase() && (p === hash || p === password)) {
      if (status !== "ACTIVE") {
        return jsonError("Account is inactive or suspended. Contact super administrator.");
      }
      adminFound = {
        admin_id: String(rows[i][0]),
        username: u,
        name: String(rows[i][3]),
        status: status
      };
      rowIndex = i + 1;
      break;
    }
  }

  if (!adminFound) {
    return jsonError("Invalid credentials. Please verify username and password.");
  }

  // Generate Session Token
  var token = generateToken(adminFound.admin_id, adminFound.username);
  var now = new Date().toISOString();

  // Update last login
  sheet.getRange(rowIndex, 7).setValue(now);

  logActivityInternal(ss, adminFound.admin_id, "LOGIN", "AUTH", adminFound.admin_id, "Admin logged in successfully");

  return jsonSuccess("Authentication successful", {
    token: token,
    user: adminFound
  });
}

function handleAdminLogout(token, adminUser) {
  var props = PropertiesService.getScriptProperties();
  props.deleteProperty("AUTH_" + token);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  logActivityInternal(ss, adminUser.admin_id, "LOGOUT", "AUTH", adminUser.admin_id, "Admin logged out");
  return jsonSuccess("Logged out successfully");
}

function verifyAdminToken(token) {
  if (!token) return null;
  var props = PropertiesService.getScriptProperties();
  var val = props.getProperty("AUTH_" + token);
  if (!val) {
    // Check fallback in-memory or standard prefix check
    return null;
  }
  try {
    var session = JSON.parse(val);
    var now = new Date().getTime();
    if (session.expiresAt && session.expiresAt < now) {
      props.deleteProperty("AUTH_" + token);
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
  return token;
}

// DASHBOARD
function handleGetDashboard(adminUser) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  var stuSheet = ss.getSheetByName("STUDENTS");
  var resSheet = ss.getSheetByName("RESULTS");
  var notSheet = ss.getSheetByName("NOTICES");
  var ttSheet = ss.getSheetByName("TIMETABLE");
  var actSheet = ss.getSheetByName("ACTIVITY_LOG");

  var totalStudents = stuSheet ? Math.max(0, stuSheet.getLastRow() - 1) : 0;
  var publishedResults = 0;
  var recentResults = [];
  
  if (resSheet && resSheet.getLastRow() > 1) {
    var resRows = resSheet.getDataRange().getValues();
    for (var i = 1; i < resRows.length; i++) {
      if (isTruthy(resRows[i][13])) {
        publishedResults++;
      }
    }
    // Take last 5
    var startRes = Math.max(1, resRows.length - 6);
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
    var notRows = notSheet.getDataRange().getValues();
    for (var n = 1; n < notRows.length; n++) {
      if (isTruthy(notRows[n][4])) importantNotices++;
    }
    var startNot = Math.max(1, notRows.length - 5);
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

  // Count distinct timetable classes
  var timetableClassesSet = {};
  if (ttSheet && ttSheet.getLastRow() > 1) {
    var ttRows = ttSheet.getDataRange().getValues();
    for (var t = 1; t < ttRows.length; t++) {
      var c = String(ttRows[t][2]);
      if (c) timetableClassesSet[c] = true;
    }
  }
  var timetableClassesCount = Object.keys(timetableClassesSet).length;

  // Recent activity
  var recentActivity = [];
  if (actSheet && actSheet.getLastRow() > 1) {
    var actRows = actSheet.getDataRange().getValues();
    var startAct = Math.max(1, actRows.length - 8);
    for (var a = actRows.length - 1; a >= startAct; a--) {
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
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("STUDENTS");
  if (!sheet) return jsonSuccess("No students", []);

  var rows = sheet.getDataRange().getValues();
  var students = [];
  var query = params.query ? normalize(params.query) : "";
  var filterClass = params.class ? normalize(params.class) : "";
  var filterSection = params.section ? normalize(params.section) : "";

  for (var i = 1; i < rows.length; i++) {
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

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("STUDENTS");
  if (!sheet) return jsonError("STUDENTS table missing");

  // Prevent duplicate roll number in same class
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (normalize(String(rows[i][1])) === normalize(data.roll_no) &&
        normalize(String(rows[i][5])) === normalize(data.class)) {
      return jsonError("Duplicate entry: A student with Roll No " + data.roll_no + " already exists in " + data.class + ".");
    }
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
  logActivityInternal(ss, adminUser.admin_id, "ADD_STUDENT", "STUDENTS", studentId, "Added student: " + data.student_name + " (Roll " + data.roll_no + ")");

  return jsonSuccess("Student added successfully", { student_id: studentId });
}

function handleUpdateStudent(data, adminUser) {
  if (!data.student_id) return jsonError("student_id is required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("STUDENTS");
  if (!sheet) return jsonError("STUDENTS table missing");

  var rows = sheet.getDataRange().getValues();
  var rowIndex = -1;

  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === data.student_id) {
      rowIndex = i + 1;
      break;
    }
  }

  if (rowIndex === -1) return jsonError("Student not found");

  var now = new Date().toISOString();
  sheet.getRange(rowIndex, 2).setValue(String(data.roll_no).trim());
  sheet.getRange(rowIndex, 3).setValue(String(data.student_name).trim());
  sheet.getRange(rowIndex, 4).setValue(String(data.father_name || "").trim());
  sheet.getRange(rowIndex, 5).setValue(String(data.mother_name || "").trim());
  sheet.getRange(rowIndex, 6).setValue(String(data.class).trim());
  sheet.getRange(rowIndex, 7).setValue(String(data.section).trim());
  sheet.getRange(rowIndex, 8).setValue(String(data.mobile || "").trim());
  sheet.getRange(rowIndex, 9).setValue(data.status || "ACTIVE");
  sheet.getRange(rowIndex, 11).setValue(now);

  logActivityInternal(ss, adminUser.admin_id, "UPDATE_STUDENT", "STUDENTS", data.student_id, "Updated student: " + data.student_name);
  return jsonSuccess("Student updated successfully");
}

function handleDeleteStudent(studentId, adminUser) {
  if (!studentId) return jsonError("student_id is required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("STUDENTS");
  if (!sheet) return jsonError("STUDENTS table missing");

  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === studentId) {
      sheet.deleteRow(i + 1);
      logActivityInternal(ss, adminUser.admin_id, "DELETE_STUDENT", "STUDENTS", studentId, "Deleted student record: " + studentId);
      return jsonSuccess("Student removed successfully");
    }
  }
  return jsonError("Student not found");
}

// RESULTS MANAGEMENT
function handleGetAllResults(params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("RESULTS");
  if (!sheet) return jsonSuccess("No results", []);

  var rows = sheet.getDataRange().getValues();
  var results = [];
  var filterClass = params && params.class ? normalize(params.class) : "";
  var filterExam = params && params.exam_name ? normalize(params.exam_name) : "";

  for (var i = 1; i < rows.length; i++) {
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

  // Newest first
  results.reverse();
  return jsonSuccess("Results loaded", results);
}

function handleAddResult(data, adminUser) {
  if (!data.student_id || !data.exam_name || !data.subjects || !data.subjects.length) {
    return jsonError("Student, Exam Name, and Subject Marks are required.");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (!resSheet || !subSheet) return jsonError("Results tables missing");

  // Calculate totals and percentage
  var totalMarks = 0;
  var obtainedMarks = 0;
  var allPass = true;

  for (var s = 0; s < data.subjects.length; s++) {
    var sub = data.subjects[s];
    var max = Number(sub.max_marks) || 100;
    var obt = Number(sub.obtained_marks) || 0;
    totalMarks += max;
    obtainedMarks += obt;
    if (max > 0 && (obt / max) * 100 < 33) {
      allPass = false;
    }
  }

  var percentage = totalMarks > 0 ? Math.round(((obtainedMarks / totalMarks) * 100) * 100) / 100 : 0;
  var grade = computeGrade(percentage);
  var resultStatus = allPass && percentage >= 33 ? "PASS" : "FAIL";

  var resultId = "RES-" + new Date().getTime().toString().slice(-7);
  var now = new Date().toISOString();

  var resultRow = [
    resultId,
    data.student_id,
    data.roll_no,
    data.student_name,
    data.class,
    data.section,
    data.academic_session || "2024-2025",
    data.exam_name,
    totalMarks,
    obtainedMarks,
    percentage,
    grade,
    resultStatus,
    data.published !== undefined ? data.published : true,
    now,
    now
  ];

  resSheet.appendRow(resultRow);

  // Append subjects
  for (var j = 0; j < data.subjects.length; j++) {
    var sb = data.subjects[j];
    var sMax = Number(sb.max_marks) || 100;
    var sObt = Number(sb.obtained_marks) || 0;
    var sPct = sMax > 0 ? (sObt / sMax) * 100 : 0;
    var sGrade = computeGrade(sPct);
    var sStatus = sPct >= 33 ? "PASS" : "FAIL";

    subSheet.appendRow([
      resultId,
      data.student_id,
      data.roll_no,
      sb.subject,
      sMax,
      sObt,
      sGrade,
      sStatus
    ]);
  }

  logActivityInternal(ss, adminUser.admin_id, "ADD_RESULT", "RESULTS", resultId, "Created result for " + data.student_name + " (" + percentage + "% - " + grade + ")");
  return jsonSuccess("Result created successfully", { result_id: resultId, percentage: percentage, grade: grade, result_status: resultStatus });
}

function handleUpdateResult(data, adminUser) {
  if (!data.result_id || !data.subjects) return jsonError("result_id and subjects required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");
  if (!resSheet || !subSheet) return jsonError("Tables missing");

  // Find result row
  var resRows = resSheet.getDataRange().getValues();
  var rowIndex = -1;
  for (var i = 1; i < resRows.length; i++) {
    if (String(resRows[i][0]) === data.result_id) {
      rowIndex = i + 1;
      break;
    }
  }
  if (rowIndex === -1) return jsonError("Result not found");

  // Re-calculate
  var totalMarks = 0;
  var obtainedMarks = 0;
  var allPass = true;

  for (var s = 0; s < data.subjects.length; s++) {
    var sub = data.subjects[s];
    var max = Number(sub.max_marks) || 100;
    var obt = Number(sub.obtained_marks) || 0;
    totalMarks += max;
    obtainedMarks += obt;
    if (max > 0 && (obt / max) * 100 < 33) {
      allPass = false;
    }
  }

  var percentage = totalMarks > 0 ? Math.round(((obtainedMarks / totalMarks) * 100) * 100) / 100 : 0;
  var grade = computeGrade(percentage);
  var resultStatus = allPass && percentage >= 33 ? "PASS" : "FAIL";
  var now = new Date().toISOString();

  resSheet.getRange(rowIndex, 9).setValue(totalMarks);
  resSheet.getRange(rowIndex, 10).setValue(obtainedMarks);
  resSheet.getRange(rowIndex, 11).setValue(percentage);
  resSheet.getRange(rowIndex, 12).setValue(grade);
  resSheet.getRange(rowIndex, 13).setValue(resultStatus);
  if (data.published !== undefined) {
    resSheet.getRange(rowIndex, 14).setValue(data.published);
  }
  resSheet.getRange(rowIndex, 16).setValue(now);

  // Update subjects: Remove old subjects and append updated
  var subRows = subSheet.getDataRange().getValues();
  for (var k = subRows.length - 1; k >= 1; k--) {
    if (String(subRows[k][0]) === data.result_id) {
      subSheet.deleteRow(k + 1);
    }
  }

  for (var m = 0; m < data.subjects.length; m++) {
    var sItem = data.subjects[m];
    var mMax = Number(sItem.max_marks) || 100;
    var mObt = Number(sItem.obtained_marks) || 0;
    var mPct = mMax > 0 ? (mObt / mMax) * 100 : 0;
    subSheet.appendRow([
      data.result_id,
      data.student_id,
      data.roll_no,
      sItem.subject,
      mMax,
      mObt,
      computeGrade(mPct),
      mPct >= 33 ? "PASS" : "FAIL"
    ]);
  }

  logActivityInternal(ss, adminUser.admin_id, "UPDATE_RESULT", "RESULTS", data.result_id, "Updated result ID " + data.result_id);
  return jsonSuccess("Result updated successfully");
}

function handleDeleteResult(resultId, adminUser) {
  if (!resultId) return jsonError("result_id required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resSheet = ss.getSheetByName("RESULTS");
  var subSheet = ss.getSheetByName("RESULT_SUBJECTS");

  if (resSheet) {
    var rows = resSheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === resultId) {
        resSheet.deleteRow(i + 1);
        break;
      }
    }
  }

  if (subSheet) {
    var subRows = subSheet.getDataRange().getValues();
    for (var j = subRows.length - 1; j >= 1; j--) {
      if (String(subRows[j][0]) === resultId) {
        subSheet.deleteRow(j + 1);
      }
    }
  }

  logActivityInternal(ss, adminUser.admin_id, "DELETE_RESULT", "RESULTS", resultId, "Deleted result ID " + resultId);
  return jsonSuccess("Result deleted successfully");
}

function handlePublishResult(resultId, published, adminUser) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var resSheet = ss.getSheetByName("RESULTS");
  if (!resSheet) return jsonError("RESULTS table missing");

  var rows = resSheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === resultId) {
      resSheet.getRange(i + 1, 14).setValue(published);
      resSheet.getRange(i + 1, 16).setValue(new Date().toISOString());
      
      var actionStr = published ? "PUBLISH_RESULT" : "UNPUBLISH_RESULT";
      logActivityInternal(ss, adminUser.admin_id, actionStr, "RESULTS", resultId, (published ? "Published" : "Unpublished") + " result ID " + resultId);
      return jsonSuccess("Result publication status updated", { published: published });
    }
  }
  return jsonError("Result not found");
}

// TIMETABLE ADMIN
function handleGetAllTimetable(params) {
  return handleGetPublicTimetable(params && params.class, params && params.section, params && params.academic_session);
}

function handleAddTimetable(data, adminUser) {
  if (!data.class || !data.section || !data.day) {
    return jsonError("Class, Section, and Day are required");
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("TIMETABLE");
  if (!sheet) return jsonError("TIMETABLE table missing");

  var ttId = "TT-" + new Date().getTime().toString().slice(-6);
  var now = new Date().toISOString();

  sheet.appendRow([
    ttId,
    data.academic_session || "2024-2025",
    data.class,
    data.section,
    data.day,
    data.period_1 || "",
    data.period_2 || "",
    data.period_3 || "",
    data.period_4 || "",
    data.period_5 || "",
    data.period_6 || "",
    data.period_7 || "",
    now
  ]);

  logActivityInternal(ss, adminUser.admin_id, "ADD_TIMETABLE", "TIMETABLE", ttId, "Added timetable for " + data.class + " - " + data.section + " (" + data.day + ")");
  return jsonSuccess("Timetable entry added successfully", { timetable_id: ttId });
}

function handleUpdateTimetable(data, adminUser) {
  if (!data.timetable_id) return jsonError("timetable_id required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("TIMETABLE");
  if (!sheet) return jsonError("TIMETABLE table missing");

  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === data.timetable_id) {
      var rowIndex = i + 1;
      sheet.getRange(rowIndex, 2).setValue(data.academic_session || "2024-2025");
      sheet.getRange(rowIndex, 3).setValue(data.class);
      sheet.getRange(rowIndex, 4).setValue(data.section);
      sheet.getRange(rowIndex, 5).setValue(data.day);
      sheet.getRange(rowIndex, 6).setValue(data.period_1 || "");
      sheet.getRange(rowIndex, 7).setValue(data.period_2 || "");
      sheet.getRange(rowIndex, 8).setValue(data.period_3 || "");
      sheet.getRange(rowIndex, 9).setValue(data.period_4 || "");
      sheet.getRange(rowIndex, 10).setValue(data.period_5 || "");
      sheet.getRange(rowIndex, 11).setValue(data.period_6 || "");
      sheet.getRange(rowIndex, 12).setValue(data.period_7 || "");
      sheet.getRange(rowIndex, 13).setValue(new Date().toISOString());

      logActivityInternal(ss, adminUser.admin_id, "UPDATE_TIMETABLE", "TIMETABLE", data.timetable_id, "Updated timetable: " + data.class + " " + data.section);
      return jsonSuccess("Timetable updated successfully");
    }
  }
  return jsonError("Timetable entry not found");
}

function handleDeleteTimetable(ttId, adminUser) {
  if (!ttId) return jsonError("timetable_id required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("TIMETABLE");
  if (!sheet) return jsonError("TIMETABLE table missing");

  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === ttId) {
      sheet.deleteRow(i + 1);
      logActivityInternal(ss, adminUser.admin_id, "DELETE_TIMETABLE", "TIMETABLE", ttId, "Deleted timetable ID " + ttId);
      return jsonSuccess("Timetable entry removed");
    }
  }
  return jsonError("Timetable entry not found");
}

// NOTICES ADMIN
function handleGetAllNotices() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("NOTICES");
  if (!sheet) return jsonSuccess("No notices", []);

  var rows = sheet.getDataRange().getValues();
  var notices = [];
  for (var i = 1; i < rows.length; i++) {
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

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("NOTICES");
  if (!sheet) return jsonError("NOTICES table missing");

  var nId = "NOT-" + new Date().getTime().toString().slice(-6);
  var now = new Date().toISOString();
  var dateStr = data.notice_date || now.slice(0, 10);

  sheet.appendRow([
    nId,
    data.title,
    data.description,
    dateStr,
    data.important !== undefined ? data.important : false,
    data.attachment_url || "",
    data.published !== undefined ? data.published : true,
    now,
    now
  ]);

  logActivityInternal(ss, adminUser.admin_id, "ADD_NOTICE", "NOTICES", nId, "Added notice: " + data.title);
  return jsonSuccess("Notice published successfully", { notice_id: nId });
}

function handleUpdateNotice(data, adminUser) {
  if (!data.notice_id) return jsonError("notice_id required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("NOTICES");
  if (!sheet) return jsonError("NOTICES table missing");

  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === data.notice_id) {
      var rowIndex = i + 1;
      sheet.getRange(rowIndex, 2).setValue(data.title);
      sheet.getRange(rowIndex, 3).setValue(data.description);
      sheet.getRange(rowIndex, 4).setValue(data.notice_date);
      sheet.getRange(rowIndex, 5).setValue(data.important !== undefined ? data.important : false);
      sheet.getRange(rowIndex, 6).setValue(data.attachment_url || "");
      sheet.getRange(rowIndex, 7).setValue(data.published !== undefined ? data.published : true);
      sheet.getRange(rowIndex, 9).setValue(new Date().toISOString());

      logActivityInternal(ss, adminUser.admin_id, "UPDATE_NOTICE", "NOTICES", data.notice_id, "Updated notice: " + data.title);
      return jsonSuccess("Notice updated successfully");
    }
  }
  return jsonError("Notice not found");
}

function handleDeleteNotice(noticeId, adminUser) {
  if (!noticeId) return jsonError("notice_id required");

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("NOTICES");
  if (!sheet) return jsonError("NOTICES table missing");

  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === noticeId) {
      sheet.deleteRow(i + 1);
      logActivityInternal(ss, adminUser.admin_id, "DELETE_NOTICE", "NOTICES", noticeId, "Deleted notice ID " + noticeId);
      return jsonSuccess("Notice deleted successfully");
    }
  }
  return jsonError("Notice not found");
}

// ACTIVITY LOG
function handleGetActivityLogs() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("ACTIVITY_LOG");
  if (!sheet) return jsonSuccess("No activity", []);

  var rows = sheet.getDataRange().getValues();
  var logs = [];
  var limit = Math.max(1, rows.length - 100);

  for (var i = rows.length - 1; i >= limit; i--) {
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

function logActivityInternal(ss, adminId, action, module, recordId, details) {
  try {
    var sheet = ss.getSheetByName("ACTIVITY_LOG");
    if (!sheet) return;
    var logId = "LOG-" + new Date().getTime().toString().slice(-6);
    var now = new Date().toISOString();
    sheet.appendRow([logId, adminId, action, module, recordId, now, details]);
  } catch (e) {}
}

/**
 * ----------------------------------------------------------------------------
 * 4. HELPER UTILITIES
 * ----------------------------------------------------------------------------
 */

function computeSha256(str) {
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
  return String(str).trim().toLowerCase().replace(/\s+/g, " ");
}

function isTruthy(val) {
  if (val === true || val === 1) return true;
  var s = String(val).toLowerCase().trim();
  return s === "true" || s === "yes" || s === "1";
}

function formatDateStr(val) {
  if (!val) return "";
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || "GMT", "yyyy-MM-dd'T'HH:mm:ss'Z'");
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

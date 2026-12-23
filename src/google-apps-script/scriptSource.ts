/**
 * Exported string of the complete Code.gs script for in-app viewing, copying, and download.
 */

export const GOOGLE_APPS_SCRIPT_CODE = `/**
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
var DEFAULT_ADMIN_PASS = "School@2025";
var TOKEN_EXPIRY_HOURS = 24;

function setupSchoolSystem() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  var sheetsDefinition = [
    { name: "SETTINGS", headers: ["KEY", "VALUE", "DESCRIPTION"], widths: [200, 350, 300] },
    {
      name: "STUDENTS",
      headers: ["student_id", "roll_no", "student_name", "father_name", "mother_name", "class", "section", "mobile", "status", "created_at", "updated_at"],
      widths: [130, 100, 200, 180, 180, 110, 80, 130, 100, 160, 160]
    },
    {
      name: "RESULTS",
      headers: ["result_id", "student_id", "roll_no", "student_name", "class", "section", "academic_session", "exam_name", "total_marks", "obtained_marks", "percentage", "grade", "result_status", "published", "created_at", "updated_at"],
      widths: [140, 130, 90, 180, 100, 80, 130, 180, 100, 110, 100, 80, 110, 100, 160, 160]
    },
    {
      name: "RESULT_SUBJECTS",
      headers: ["result_id", "student_id", "roll_no", "subject", "max_marks", "obtained_marks", "grade", "status"],
      widths: [140, 130, 90, 180, 100, 110, 80, 100]
    },
    {
      name: "TIMETABLE",
      headers: ["timetable_id", "academic_session", "class", "section", "day", "period_1", "period_2", "period_3", "period_4", "period_5", "period_6", "period_7", "updated_at"],
      widths: [130, 120, 100, 80, 110, 130, 130, 130, 130, 130, 130, 130, 160]
    },
    {
      name: "NOTICES",
      headers: ["notice_id", "title", "description", "notice_date", "important", "attachment_url", "published", "created_at", "updated_at"],
      widths: [130, 240, 360, 120, 100, 240, 100, 160, 160]
    },
    {
      name: "ADMINS",
      headers: ["admin_id", "username", "password_hash", "name", "status", "created_at", "last_login"],
      widths: [130, 140, 220, 180, 100, 160, 160]
    },
    {
      name: "ACTIVITY_LOG",
      headers: ["log_id", "admin_id", "action", "module", "record_id", "timestamp", "details"],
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
    
    var existingHeaders = [];
    if (!isNew && sheet.getLastRow() >= 1) {
      existingHeaders = sheet.getRange(1, 1, 1, Math.min(sheet.getLastColumn(), def.headers.length)).getValues()[0];
    }
    
    var needHeaders = existingHeaders.length === 0 || existingHeaders[0] === "";
    if (needHeaders) {
      sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    }
    
    sheet.setFrozenRows(1);
    
    var headerRange = sheet.getRange(1, 1, 1, def.headers.length);
    headerRange.setBackground("#0F172A");
    headerRange.setFontColor("#FFFFFF");
    headerRange.setFontWeight("bold");
    headerRange.setFontFamily("Segoe UI");
    headerRange.setFontSize(10);
    headerRange.setHorizontalAlignment("center");
    headerRange.setVerticalAlignment("middle");
    sheet.setRowHeight(1, 36);
    
    for (var w = 0; w < def.widths.length; w++) {
      sheet.setColumnWidth(w + 1, def.widths[w]);
    }
    
    if (!sheet.getFilter() && sheet.getLastRow() > 0) {
      try {
        sheet.getRange(1, 1, Math.max(2, sheet.getLastRow()), def.headers.length).createFilter();
      } catch (e) {}
    }
  }

  seedSettingsIfEmpty(ss);
  seedAdminIfEmpty(ss);
  seedInitialDataIfEmpty(ss);
  applySheetValidations(ss);

  SpreadsheetApp.getUi().alert(
    "Apex School System Setup Complete!\\n\\n" +
    "All 8 sheets, dark headers, validations, default settings, and admin account have been configured.\\n\\n" +
    "Default Admin Credentials:\\n" +
    "Username: " + DEFAULT_ADMIN_USER + "\\n" +
    "Password: " + DEFAULT_ADMIN_PASS + "\\n\\n" +
    "Next step: Click Deploy -> New deployment -> Select 'Web App' -> Execute as 'Me' -> Access 'Anyone'."
  );
}

function applySheetValidations(ss) {
  var classes = ["Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"];
  var sections = ["A", "B", "C", "D"];
  var statuses = ["ACTIVE", "INACTIVE"];
  var resultStatuses = ["PASS", "FAIL"];
  var boolStrings = ["TRUE", "FALSE"];
  var days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  var studentSheet = ss.getSheetByName("STUDENTS");
  if (studentSheet) {
    setDropdownValidation(studentSheet, "F2:F2000", classes);
    setDropdownValidation(studentSheet, "G2:G2000", sections);
    setDropdownValidation(studentSheet, "I2:I2000", statuses);
  }

  var resultsSheet = ss.getSheetByName("RESULTS");
  if (resultsSheet) {
    setDropdownValidation(resultsSheet, "E2:E2000", classes);
    setDropdownValidation(resultsSheet, "F2:F2000", sections);
    setDropdownValidation(resultsSheet, "M2:M2000", resultStatuses);
    setDropdownValidation(resultsSheet, "N2:N2000", boolStrings);
  }
}

function setDropdownValidation(sheet, a1Notation, values) {
  try {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).build();
    sheet.getRange(a1Notation).setDataValidation(rule);
  } catch (e) {}
}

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
    sheet.getRange(2, 1, defaultSettings.length, 3).setValues(defaultSettings);
  }
}

function seedAdminIfEmpty(ss) {
  var sheet = ss.getSheetByName("ADMINS");
  if (sheet && sheet.getLastRow() <= 1) {
    var hash = computeSha256(DEFAULT_ADMIN_PASS);
    var now = new Date().toISOString();
    sheet.getRange(2, 1, 1, 7).setValues([["ADM-001", DEFAULT_ADMIN_USER, hash, "System Administrator", "ACTIVE", now, now]]);
  }
}

function seedInitialDataIfEmpty(ss) {
  var stuSheet = ss.getSheetByName("STUDENTS");
  var now = new Date().toISOString();
  if (stuSheet && stuSheet.getLastRow() <= 1) {
    var sampleStudents = [
      ["STU-1001", "101", "Alexander Wright", "Robert Wright", "Eleanor Wright", "Class 10", "A", "+1555101001", "ACTIVE", now, now],
      ["STU-1002", "102", "Sophia Martinez", "Carlos Martinez", "Lucia Martinez", "Class 10", "A", "+1555101002", "ACTIVE", now, now],
      ["STU-1003", "103", "Ethan Reynolds", "David Reynolds", "Sarah Reynolds", "Class 10", "A", "+1555101003", "ACTIVE", now, now],
      ["STU-1004", "104", "Olivia Bennett", "Mark Bennett", "Catherine Bennett", "Class 10", "B", "+1555101004", "ACTIVE", now, now]
    ];
    stuSheet.getRange(2, 1, sampleStudents.length, 11).setValues(sampleStudents);
  }
}

function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "ping";
  var params = (e && e.parameter) || {};
  try {
    var response;
    switch (action) {
      case "ping": response = jsonSuccess("Apex School API is live", { timestamp: new Date().toISOString() }); break;
      case "getSettings": response = handleGetSettings(); break;
      case "getNotices": response = handleGetPublicNotices(); break;
      case "getTimetable": response = handleGetPublicTimetable(params.class, params.section, params.academic_session); break;
      case "getStudentResult": response = handleGetStudentResult(params.roll_no, params.student_name, params.academic_session, params.exam_name); break;
      default: response = jsonError("Invalid action: " + action);
    }
    return ContentService.createTextOutput(JSON.stringify(response)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify(jsonError(err.message))).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  var contents = {};
  if (e && e.postData && e.postData.contents) {
    try { contents = JSON.parse(e.postData.contents); } catch (err) {
      return ContentService.createTextOutput(JSON.stringify(jsonError("Invalid JSON"))).setMimeType(ContentService.MimeType.JSON);
    }
  }
  var action = contents.action || (e && e.parameter && e.parameter.action);
  var data = contents.data || contents;
  var token = contents.token || (e && e.parameter && e.parameter.token);

  if (action === "adminLogin") return createJsonResponse(handleAdminLogin(data.username, data.password));
  if (action === "getStudentResult") return createJsonResponse(handleGetStudentResult(data.roll_no, data.student_name, data.academic_session, data.exam_name));
  if (action === "getSettings") return createJsonResponse(handleGetSettings());
  if (action === "getNotices") return createJsonResponse(handleGetPublicNotices());
  if (action === "getTimetable") return createJsonResponse(handleGetPublicTimetable(data.class, data.section, data.academic_session));

  var adminUser = verifyAdminToken(token);
  if (!adminUser) return createJsonResponse(jsonError("Unauthorized. Invalid or expired token."));

  var response;
  switch (action) {
    case "adminLogout": response = handleAdminLogout(token, adminUser); break;
    case "getDashboard": response = handleGetDashboard(adminUser); break;
    case "searchStudents": response = handleSearchStudents(data); break;
    case "addStudent": response = handleAddStudent(data, adminUser); break;
    case "updateStudent": response = handleUpdateStudent(data, adminUser); break;
    case "deleteStudent": response = handleDeleteStudent(data.student_id, adminUser); break;
    case "getResults": response = handleGetAllResults(data); break;
    case "addResult": response = handleAddResult(data, adminUser); break;
    case "updateResult": response = handleUpdateResult(data, adminUser); break;
    case "deleteResult": response = handleDeleteResult(data.result_id, adminUser); break;
    case "publishResult": response = handlePublishResult(data.result_id, data.published, adminUser); break;
    case "getAllTimetable": response = handleGetAllTimetable(data); break;
    case "addTimetable": response = handleAddTimetable(data, adminUser); break;
    case "updateTimetable": response = handleUpdateTimetable(data, adminUser); break;
    case "deleteTimetable": response = handleDeleteTimetable(data.timetable_id, adminUser); break;
    case "getAllNotices": response = handleGetAllNotices(); break;
    case "addNotice": response = handleAddNotice(data, adminUser); break;
    case "updateNotice": response = handleUpdateNotice(data, adminUser); break;
    case "deleteNotice": response = handleDeleteNotice(data.notice_id, adminUser); break;
    case "updateSettings": response = handleUpdateSettings(data, adminUser); break;
    case "getActivityLogs": response = handleGetActivityLogs(); break;
    default: response = jsonError("Unknown action: " + action);
  }
  return createJsonResponse(response);
}
`;

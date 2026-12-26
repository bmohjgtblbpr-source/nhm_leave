export const STORAGE_KEYS = {
  MASTER: 'nhm_wb_master_data_v2',
  APPS: 'nhm_wb_leave_apps_v2',
  URL: 'nhm_wb_gsheet_url_v2',
  SESSION: 'nhm_wb_logged_in_session_v5',
} as const;

export const MASTER_CREDENTIALS = {
  ID: 'JAGATBALLAVPUR',
  PASS: 'JBPUR@123',
} as const;

export const APPS_SCRIPT_CODE = `function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0 && headers && headers.length) sheet.appendRow(headers);
  return sheet;
}

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var masterSheet = getOrCreateSheet(ss, 'MasterData', [
    'Name of Employees', 'Designation', 'Place of Posting', 'HRMIS ID', 'Mobile Number', 'PAN Number'
  ]);
  var masterValues = masterSheet.getDataRange().getDisplayValues();
  var masterData = [];
  for (var i = 1; i < masterValues.length; i++) {
    var r = masterValues[i];
    if (!r[3]) continue;
    // Support both 5-column (old) and 6-column (with Mobile Number) MasterData
    var hasMobile = masterValues[0].length >= 6 && String(masterValues[0][4]).toLowerCase().indexOf('mobile') !== -1;
    masterData.push({
      name: String(r[0] || '').trim().toUpperCase(),
      designation: String(r[1] || '').trim().toUpperCase(),
      placeOfPosting: String(r[2] || '').trim().toUpperCase(),
      hrmisId: String(r[3] || '').trim().toUpperCase(),
      mobileNumber: hasMobile ? String(r[4] || '').trim() : '',
      panNumber: String((hasMobile ? r[5] : r[4]) || '').trim().toUpperCase()
    });
  }

  var appSheet = getOrCreateSheet(ss, 'LeaveApplications', [
    'Timestamp', 'HRMIS ID', 'Name of Applicant', 'Designation', 'Place of Posting',
    'Financial Year', 'Leave Nature', 'Period From', 'Period To', 'Working Days',
    'Ground', 'Availed CL', 'Availed AL', 'Availed ML', 'Availed CAL', 'Availed QL',
    'Last Leave Nature', 'Last Leave From', 'Last Leave To', 'Station Leave',
    'Station Contact', 'Application Date'
  ]);
  var appValues = appSheet.getDataRange().getDisplayValues();
  var applications = [];
  for (var j = 1; j < appValues.length; j++) {
    var a = appValues[j];
    if (!a[2] && !a[1]) continue;
    applications.push({
      timestamp: a[0],
      hrmisId: String(a[1] || '').trim().toUpperCase(),
      applicantName: String(a[2] || '').trim(),
      designation: String(a[3] || '').trim(),
      placeOfPosting: String(a[4] || '').trim(),
      financialYear: String(a[5] || '').trim(),
      leaveNature: String(a[6] || '').trim(),
      leaveFrom: String(a[7] || '').trim(),
      leaveTo: String(a[8] || '').trim(),
      workingDays: Number(a[9]) || 0,
      ground: String(a[10] || '').trim(),
      availedCL: Number(a[11]) || 0,
      availedAL: Number(a[12]) || 0,
      availedML: Number(a[13]) || 0,
      availedCAL: Number(a[14]) || 0,
      availedQL: Number(a[15]) || 0,
      lastLeaveNature: String(a[16] || 'Nil').trim(),
      lastLeaveFrom: String(a[17] || 'Nil').trim(),
      lastLeaveTo: String(a[18] || 'Nil').trim(),
      stationLeave: String(a[19] || 'No').trim(),
      stationContact: String(a[20] || 'N/A').trim(),
      applicationDate: String(a[21] || '').trim()
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({ status: 'ok', masterData: masterData, applications: applications }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = JSON.parse(e.postData.contents);

  if (data.action === 'signup') {
    var masterSheet = getOrCreateSheet(ss, 'MasterData', [
      'Name of Employees', 'Designation', 'Place of Posting', 'HRMIS ID', 'Mobile Number', 'PAN Number'
    ]);
    var targetHrmis = String(data.hrmisId || '').replace(/\\s+/g, '').toUpperCase();
    var rows = masterSheet.getDataRange().getDisplayValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][3] || '').replace(/\\s+/g, '').toUpperCase() === targetHrmis) {
        return ContentService.createTextOutput(JSON.stringify({ status: 'duplicate', message: 'HRMIS ID already exists' })).setMimeType(ContentService.MimeType.JSON);
      }
    }
    masterSheet.appendRow([
      String(data.name || '').trim().toUpperCase(),
      String(data.designation || '').trim().toUpperCase(),
      String(data.placeOfPosting || '').trim().toUpperCase(),
      targetHrmis,
      String(data.mobileNumber || '').trim(),
      String(data.panNumber || '').trim().toUpperCase()
    ]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
  }

  if (data.action === 'reset_password') {
    var masterSheet2 = getOrCreateSheet(ss, 'MasterData', [
      'Name of Employees', 'Designation', 'Place of Posting', 'HRMIS ID', 'Mobile Number', 'PAN Number'
    ]);
    var targetId = String(data.hrmisId || '').trim().toUpperCase();
    var newPan = String(data.panNumber || '').trim().toUpperCase();
    var rows2 = masterSheet2.getDataRange().getDisplayValues();
    var hasMobile2 = rows2[0].length >= 6 && String(rows2[0][4]).toLowerCase().indexOf('mobile') !== -1;
    var panColIndex = hasMobile2 ? 6 : 5;
    for (var k = 1; k < rows2.length; k++) {
      if (String(rows2[k][3] || '').trim().toUpperCase() === targetId) {
        masterSheet2.getRange(k + 1, panColIndex).setValue(newPan);
        return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
      }
    }
    return ContentService.createTextOutput(JSON.stringify({ status: 'not_found' })).setMimeType(ContentService.MimeType.JSON);
  }

  var appSheet = getOrCreateSheet(ss, 'LeaveApplications', [
    'Timestamp', 'HRMIS ID', 'Name of Applicant', 'Designation', 'Place of Posting',
    'Financial Year', 'Leave Nature', 'Period From', 'Period To', 'Working Days',
    'Ground', 'Availed CL', 'Availed AL', 'Availed ML', 'Availed CAL', 'Availed QL',
    'Last Leave Nature', 'Last Leave From', 'Last Leave To', 'Station Leave',
    'Station Contact', 'Application Date'
  ]);

  appSheet.appendRow([
    new Date(),
    String(data.hrmisId || '').trim().toUpperCase(),
    data.applicantName || '',
    data.designation || '',
    data.placeOfPosting || '',
    data.financialYear || '',
    data.leaveNature || '',
    data.leaveFrom || '',
    data.leaveTo || '',
    Number(data.workingDays) || 0,
    data.ground || '',
    Number(data.availedCL) || 0,
    Number(data.availedAL) || 0,
    Number(data.availedML) || 0,
    Number(data.availedCAL) || 0,
    Number(data.availedQL) || 0,
    data.lastLeaveNature || 'Nil',
    data.lastLeaveFrom || 'Nil',
    data.lastLeaveTo || 'Nil',
    data.stationLeave || 'No',
    data.stationContact || 'N/A',
    data.applicationDate || ''
  ]);

  return ContentService.createTextOutput(JSON.stringify({ status: 'ok' })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;

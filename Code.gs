/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Entry Point
 *  File: Code.gs
 *  Description: Main entry, onOpen menu, doGet web app, includes
 *  Version: 1.0.0
 *  Author: SkillUp Dev Team
 * ═══════════════════════════════════════════════════════════════
 */

// ─── WEB APP ENTRY ──────────────────────────────────────────────

/**
 * doGet — Main entry for Web App deployment
 * Serves the SPA (Single Page Application)
 */
function doGet(e) {
  try {
    var template = HtmlService.createTemplateFromFile('Index');
    var html = template.evaluate()
      .setTitle('SKILLUP Management System')
      .setFaviconUrl('https://img.icons8.com/color/48/graduation-cap.png')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    return html;
  } catch (error) {
    Logger.log('doGet Error: ' + error.toString());
    return HtmlService.createHtmlOutput('<h2>System Error. Please try again later.</h2><p>' + error.message + '</p>');
  }
}

/**
 * include — Include HTML files (partials) into templates
 * Used in Index.html: <?!= include('Stylesheet') ?>
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ─── SPREADSHEET MENU (When opened as bound script) ──────────

function onOpen() {
  try {
    var ui = SpreadsheetApp.getUi();
    ui.createMenu('🎓 SKILLUP System')
      .addItem('🌐 Mở ứng dụng Web', 'openWebApp')
      .addSeparator()
      .addItem('📊 Dashboard', 'openDashboard')
      .addSeparator()
      .addSubMenu(ui.createMenu('⚙️ Hệ thống')
        .addItem('🔄 Khởi tạo Database', 'initializeDatabase')
        .addItem('💾 Backup dữ liệu', 'manualBackup')
        .addItem('📋 Xem Log', 'openActivityLog'))
      .addSeparator()
      .addItem('ℹ️ Thông tin phiên bản', 'showAbout')
      .addToUi();
  } catch (e) {
    // Not bound to spreadsheet — ignore
  }
}

function onInstall(e) {
  onOpen(e);
}

// ─── MENU ACTIONS ─────────────────────────────────────────────

function openWebApp() {
  var url = ScriptApp.getService().getUrl();
  var html = HtmlService.createHtmlOutput(
    '<script>window.open("' + url + '", "_blank");google.script.host.close();</script>'
  ).setWidth(200).setHeight(50);
  SpreadsheetApp.getUi().showModalDialog(html, 'Đang mở...');
}

function openDashboard() {
  var url = ScriptApp.getService().getUrl();
  var html = HtmlService.createHtmlOutput(
    '<script>window.open("' + url + '#dashboard", "_blank");google.script.host.close();</script>'
  ).setWidth(200).setHeight(50);
  SpreadsheetApp.getUi().showModalDialog(html, 'Đang mở...');
}

function openActivityLog() {
  var url = ScriptApp.getService().getUrl();
  var html = HtmlService.createHtmlOutput(
    '<script>window.open("' + url + '#activity-log", "_blank");google.script.host.close();</script>'
  ).setWidth(200).setHeight(50);
  SpreadsheetApp.getUi().showModalDialog(html, 'Đang mở...');
}

function showAbout() {
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:Inter,sans-serif;padding:20px;text-align:center;">' +
    '<h2 style="color:#6366F1;">🎓 SKILLUP Management System</h2>' +
    '<p><strong>Phiên bản:</strong> 1.0.0</p>' +
    '<p><strong>Nền tảng:</strong> Google Apps Script</p>' +
    '<p><strong>Cập nhật:</strong> ' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy') + '</p>' +
    '<hr>' +
    '<p style="color:#6B7280;">Hệ thống quản lý học viên Trung tâm SKILLUP</p>' +
    '<p style="color:#6B7280;">Cờ vua • Mỹ thuật • Dance Kids • Toán tư duy</p>' +
    '<p style="color:#6B7280;">Tiền tiểu học • Rèn chữ đẹp • Tiếng Anh giao tiếp</p>' +
    '</div>'
  ).setWidth(400).setHeight(300);
  SpreadsheetApp.getUi().showModalDialog(html, 'Thông tin hệ thống');
}

// ─── DATABASE INITIALIZATION ──────────────────────────────────

/**
 * initializeDatabase — Create all required sheets with headers
 * Run this ONCE when setting up the system
 */
function initializeDatabase() {
  var ui = SpreadsheetApp.getUi();
  var response = ui.alert(
    '🔄 Khởi tạo Database',
    'Thao tác này sẽ tạo tất cả các sheet cần thiết.\n\nCác sheet đã có sẽ KHÔNG bị ảnh hưởng.\n\nBạn có muốn tiếp tục?',
    ui.ButtonSet.YES_NO
  );

  if (response !== ui.Button.YES) return;

  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetsCreated = [];
    var sheetsExisted = [];

    // Define all sheets with their headers
    var sheetDefinitions = getSheetDefinitions_();

    sheetDefinitions.forEach(function(def) {
      var existing = ss.getSheetByName(def.name);
      if (existing) {
        sheetsExisted.push(def.name);
      } else {
        var sheet = ss.insertSheet(def.name);
        // Set headers
        if (def.headers && def.headers.length > 0) {
          var headerRange = sheet.getRange(1, 1, 1, def.headers.length);
          headerRange.setValues([def.headers]);
          headerRange.setFontWeight('bold');
          headerRange.setBackground('#4F46E5');
          headerRange.setFontColor('#FFFFFF');
          headerRange.setHorizontalAlignment('center');
          sheet.setFrozenRows(1);
          // Auto-resize columns
          for (var i = 1; i <= def.headers.length; i++) {
            sheet.setColumnWidth(i, def.widths ? (def.widths[i-1] || 120) : 120);
          }
        }
        sheetsCreated.push(def.name);
      }
    });

    // Insert default CONFIG data if sheet was just created
    if (sheetsCreated.indexOf(SHEET_NAMES.CONFIG) > -1) {
      insertDefaultConfig_(ss.getSheetByName(SHEET_NAMES.CONFIG));
    }

    // Insert default SUBJECTS data
    if (sheetsCreated.indexOf(SHEET_NAMES.SUBJECTS) > -1) {
      insertDefaultSubjects_(ss.getSheetByName(SHEET_NAMES.SUBJECTS));
    }

    var message = '✅ Khởi tạo hoàn tất!\n\n';
    if (sheetsCreated.length > 0) {
      message += '📝 Đã tạo mới: ' + sheetsCreated.length + ' sheets\n' + sheetsCreated.join(', ') + '\n\n';
    }
    if (sheetsExisted.length > 0) {
      message += '📌 Đã tồn tại: ' + sheetsExisted.length + ' sheets\n' + sheetsExisted.join(', ');
    }

    ui.alert('✅ Kết quả', message, ui.ButtonSet.OK);
    Logger.log('Database initialized: ' + sheetsCreated.length + ' created, ' + sheetsExisted.length + ' existed');

  } catch (error) {
    Logger.log('initializeDatabase Error: ' + error.toString());
    ui.alert('❌ Lỗi', 'Không thể khởi tạo: ' + error.message, ui.ButtonSet.OK);
  }
}

/**
 * getSheetDefinitions_ — All sheet definitions with headers
 */
function getSheetDefinitions_() {
  return [
    {
      name: SHEET_NAMES.CONFIG,
      headers: ['key', 'value', 'description', 'updated_at'],
      widths: [200, 300, 300, 150]
    },
    {
      name: SHEET_NAMES.USERS,
      headers: ['id', 'email', 'name', 'role', 'phone', 'status', 'avatar', 'created_at', 'updated_at'],
      widths: [120, 200, 160, 100, 120, 100, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.SUBJECTS,
      headers: ['id', 'name', 'code', 'description', 'color', 'icon', 'status', 'sort_order', 'created_at'],
      widths: [100, 180, 100, 250, 100, 120, 100, 100, 150]
    },
    {
      name: SHEET_NAMES.TEACHERS,
      headers: ['id', 'name', 'phone', 'email', 'subjects', 'id_number', 'address', 'bank_account', 'bank_name', 'salary_type', 'salary_amount', 'join_date', 'status', 'notes', 'avatar', 'created_at', 'updated_at'],
      widths: [100, 160, 120, 200, 200, 120, 200, 140, 140, 120, 120, 120, 100, 200, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.ROOMS,
      headers: ['id', 'name', 'capacity', 'location', 'equipment', 'status'],
      widths: [100, 150, 100, 150, 250, 100]
    },
    {
      name: SHEET_NAMES.STUDENTS,
      headers: ['id', 'full_name', 'nickname', 'gender', 'date_of_birth', 'age', 'avatar', 'school', 'grade', 'parent_id', 'address', 'health_note', 'enrollment_date', 'referral_source', 'status', 'notes', 'created_at', 'updated_at'],
      widths: [100, 180, 120, 80, 120, 60, 200, 200, 80, 100, 250, 200, 120, 150, 100, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.PARENTS,
      headers: ['id', 'full_name', 'relationship', 'phone', 'phone2', 'email', 'zalo', 'address', 'occupation', 'notes', 'created_at'],
      widths: [100, 180, 120, 120, 120, 200, 120, 250, 150, 200, 150]
    },
    {
      name: SHEET_NAMES.CLASSES,
      headers: ['id', 'name', 'subject_id', 'teacher_id', 'room_id', 'class_type', 'total_sessions', 'session_duration', 'start_date', 'end_date', 'schedule_desc', 'max_students', 'current_students', 'status', 'notes', 'created_at', 'updated_at'],
      widths: [100, 250, 100, 100, 100, 120, 100, 100, 120, 120, 180, 100, 100, 120, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.CLASS_SESSIONS,
      headers: ['id', 'class_id', 'session_no', 'date', 'start_time', 'end_time', 'teacher_id', 'room_id', 'topic', 'status', 'notes'],
      widths: [120, 100, 80, 120, 80, 80, 100, 100, 250, 120, 200]
    },
    {
      name: SHEET_NAMES.REGISTRATIONS,
      headers: ['id', 'student_id', 'registration_date', 'registration_type', 'total_amount', 'discount_amount', 'final_amount', 'paid_amount', 'remaining_amount', 'payment_status', 'status', 'approved_by', 'approved_date', 'created_by', 'notes', 'created_at', 'updated_at'],
      widths: [150, 100, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.REGISTRATION_ITEMS,
      headers: ['id', 'registration_id', 'student_id', 'class_id', 'subject_id', 'fee_plan_id', 'unit_price', 'quantity', 'discount_type', 'discount_value', 'line_total', 'enrollment_id', 'status', 'notes'],
      widths: [120, 150, 100, 100, 100, 100, 120, 80, 100, 100, 120, 120, 100, 200]
    },
    {
      name: SHEET_NAMES.ENROLLMENTS,
      headers: ['id', 'student_id', 'class_id', 'enrolled_date', 'registration_id', 'registration_item_id', 'fee_plan_id', 'total_fee', 'paid_amount', 'remaining', 'total_sessions', 'sessions_attended', 'sessions_absent_excused', 'sessions_absent_unexcused', 'makeup_credits_total', 'makeup_credits_used', 'makeup_credits_available', 'makeup_credits_expired', 'completion_percent', 'status', 'notes', 'created_at', 'updated_at'],
      widths: [120, 100, 100, 120, 150, 120, 100, 120, 120, 120, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.ATTENDANCE,
      headers: ['id', 'session_id', 'student_id', 'class_id', 'date', 'status', 'check_in', 'check_out', 'notes', 'marked_by', 'created_at'],
      widths: [120, 120, 100, 100, 120, 120, 80, 80, 200, 120, 150]
    },
    {
      name: SHEET_NAMES.MAKEUP_CREDITS,
      headers: ['id', 'student_id', 'enrollment_id', 'class_id', 'original_session_id', 'original_date', 'attendance_id', 'credit_status', 'expire_date', 'created_by', 'notes', 'created_at', 'updated_at'],
      widths: [120, 100, 120, 100, 120, 120, 120, 120, 120, 120, 200, 150, 150]
    },
    {
      name: SHEET_NAMES.MAKEUP_REQUESTS,
      headers: ['id', 'credit_id', 'student_id', 'original_class_id', 'original_session_id', 'makeup_type', 'makeup_class_id', 'makeup_session_id', 'makeup_date', 'makeup_time', 'request_status', 'approved_by', 'confirmed_by', 'confirmed_date', 'attendance_id', 'notes', 'created_by', 'created_at', 'updated_at'],
      widths: [120, 120, 100, 100, 120, 120, 100, 120, 120, 100, 120, 120, 120, 120, 120, 200, 120, 150, 150]
    },
    {
      name: SHEET_NAMES.FEE_PLANS,
      headers: ['id', 'name', 'class_id', 'subject_id', 'fee_type', 'amount', 'sessions_included', 'valid_days', 'discount_type', 'discount_value', 'description', 'status', 'created_at'],
      widths: [100, 250, 100, 100, 120, 120, 100, 100, 100, 100, 300, 100, 150]
    },
    {
      name: SHEET_NAMES.PAYMENTS,
      headers: ['id', 'registration_id', 'enrollment_id', 'student_id', 'amount', 'payment_method', 'payment_date', 'receipt_id', 'received_by', 'notes', 'status', 'created_at'],
      widths: [120, 150, 120, 100, 120, 120, 120, 150, 120, 200, 100, 150]
    },
    {
      name: SHEET_NAMES.RECEIPTS,
      headers: ['id', 'payment_id', 'student_id', 'student_name', 'class_name', 'amount', 'amount_words', 'payment_method', 'issued_date', 'issued_by', 'qr_data', 'notes', 'status'],
      widths: [180, 120, 100, 180, 250, 120, 250, 120, 120, 120, 300, 200, 100]
    },
    {
      name: SHEET_NAMES.NOTIFICATIONS,
      headers: ['id', 'type', 'recipient', 'subject', 'body', 'status', 'sent_at', 'error'],
      widths: [120, 120, 200, 250, 400, 100, 150, 300]
    },
    {
      name: SHEET_NAMES.BACKUP_LOG,
      headers: ['id', 'type', 'action', 'file_id', 'file_name', 'file_size', 'sheets', 'performed_by', 'status', 'notes', 'created_at'],
      widths: [120, 100, 100, 300, 250, 100, 300, 150, 100, 200, 150]
    },
    {
      name: SHEET_NAMES.ACTIVITY_LOG,
      headers: ['id', 'user', 'action', 'module', 'target_id', 'details', 'ip', 'timestamp'],
      widths: [120, 200, 100, 120, 120, 400, 120, 150]
    }
  ];
}

/**
 * insertDefaultConfig_ — Insert default system configuration
 */
function insertDefaultConfig_(sheet) {
  var now = new Date();
  var defaults = [
    ['CENTER_NAME', 'Trung Tâm SKILLUP', 'Tên trung tâm', now],
    ['CENTER_LOGO_URL', '', 'URL logo trung tâm', now],
    ['CENTER_ADDRESS', '', 'Địa chỉ trung tâm', now],
    ['CENTER_PHONE', '', 'Số điện thoại', now],
    ['CENTER_EMAIL', '', 'Email liên hệ', now],
    ['CENTER_SLOGAN', 'Khai phá tiềm năng - Kiến tạo tương lai', 'Slogan', now],
    ['CENTER_TAX_ID', '', 'Mã số thuế', now],
    ['CURRENT_YEAR', '2025-2026', 'Năm học hiện tại', now],
    ['CURRENT_TERM', 'HK2', 'Học kỳ hiện tại', now],
    ['TIMEZONE', 'Asia/Ho_Chi_Minh', 'Múi giờ', now],
    ['CURRENCY', 'VND', 'Đơn vị tiền tệ', now],
    ['SESSION_DURATION', '90', 'Thời lượng ca mặc định (phút)', now],
    ['AUTO_BACKUP', 'TRUE', 'Tự động backup', now],
    ['BACKUP_FREQUENCY', 'WEEKLY', 'Tần suất backup: DAILY/WEEKLY/MONTHLY', now],
    ['RECEIPT_PREFIX', 'SKILLUP', 'Tiền tố mã biên lai', now],
    ['RECEIPT_COUNTER', '1000', 'Bộ đếm biên lai hiện tại', now],
    ['REGISTRATION_PREFIX', 'REG', 'Tiền tố mã phiếu đăng ký', now],
    ['REGISTRATION_COUNTER', '1000', 'Bộ đếm phiếu ĐK hiện tại', now],
    ['REGISTRATION_AUTO_APPROVE', 'FALSE', 'Tự động duyệt phiếu ĐK', now],
    ['MAKEUP_EXPIRE_DAYS', '30', 'Số ngày hết hạn học bù', now],
    ['MAKEUP_MAX_PER_ENROLLMENT', '3', 'Tối đa buổi bù mỗi đăng ký', now],
    ['MAKEUP_ALLOW_OTHER_CLASS', 'TRUE', 'Cho phép bù lớp khác cùng môn', now],
    ['MAKEUP_ALLOW_SPECIAL', 'TRUE', 'Cho phép tạo buổi bù đặc biệt', now],
    ['MAKEUP_AUTO_CREATE_CREDIT', 'TRUE', 'Tự tạo tín chỉ bù khi nghỉ phép', now],
    ['AI_ENABLED', 'FALSE', 'Bật/tắt AI ChatBot (Phase 3)', now],
    ['SYSTEM_VERSION', '1.0.0', 'Phiên bản hệ thống', now]
  ];
  sheet.getRange(2, 1, defaults.length, 4).setValues(defaults);
}

/**
 * insertDefaultSubjects_ — Insert 7 default subjects for SKILLUP
 */
function insertDefaultSubjects_(sheet) {
  var now = new Date();
  var subjects = [
    ['SUB001', 'Cờ vua', 'CHESS', 'Lớp cờ vua phát triển tư duy logic', '#8B5CF6', 'extension', 'ACTIVE', 1, now],
    ['SUB002', 'Mỹ thuật', 'ART', 'Lớp mỹ thuật sáng tạo nghệ thuật', '#EC4899', 'palette', 'ACTIVE', 2, now],
    ['SUB003', 'Dance Kids', 'DANCE', 'Lớp nhảy hiện đại cho trẻ em', '#F97316', 'music_note', 'ACTIVE', 3, now],
    ['SUB004', 'Toán tư duy', 'MATH', 'Toán tư duy logic và sáng tạo', '#3B82F6', 'calculate', 'ACTIVE', 4, now],
    ['SUB005', 'Tiền tiểu học', 'PRESCHOOL', 'Chuẩn bị kiến thức vào lớp 1', '#22C55E', 'school', 'ACTIVE', 5, now],
    ['SUB006', 'Rèn chữ đẹp', 'WRITING', 'Rèn luyện kỹ năng viết chữ đẹp', '#EAB308', 'edit', 'ACTIVE', 6, now],
    ['SUB007', 'Tiếng Anh giao tiếp', 'ENGLISH', 'Tiếng Anh giao tiếp cho trẻ em', '#06B6D4', 'translate', 'ACTIVE', 7, now]
  ];
  sheet.getRange(2, 1, subjects.length, 9).setValues(subjects);
}

/**
 * manualBackup — Quick backup from menu
 */
function manualBackup() {
  try {
    var result = BackupController.createBackup('MANUAL');
    SpreadsheetApp.getUi().alert('✅ Backup thành công', 'File: ' + result.fileName, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    SpreadsheetApp.getUi().alert('❌ Lỗi backup', e.message, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}
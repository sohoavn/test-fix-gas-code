/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Configuration
 *  File: Config.gs
 *  Description: All constants, sheet names, enums, system config
 * ═══════════════════════════════════════════════════════════════
 */

// ─── SHEET NAMES ────────────────────────────────────────────────

var SHEET_NAMES = {
  CONFIG:              '_CONFIG_',
  USERS:               '_USERS_',
  SUBJECTS:            '_SUBJECTS_',
  TEACHERS:            '_TEACHERS_',
  ROOMS:               '_ROOMS_',
  STUDENTS:            '_STUDENTS_',
  PARENTS:             '_PARENTS_',
  CLASSES:             '_CLASSES_',
  CLASS_SESSIONS:      '_CLASS_SESSIONS_',
  REGISTRATIONS:       '_REGISTRATIONS_',
  REGISTRATION_ITEMS:  '_REGISTRATION_ITEMS_',
  ENROLLMENTS:         '_ENROLLMENTS_',
  ATTENDANCE:          '_ATTENDANCE_',
  MAKEUP_CREDITS:      '_MAKEUP_CREDITS_',
  MAKEUP_REQUESTS:     '_MAKEUP_REQUESTS_',
  FEE_PLANS:           '_FEE_PLANS_',
  PAYMENTS:            '_PAYMENTS_',
  RECEIPTS:            '_RECEIPTS_',
  NOTIFICATIONS:       '_NOTIFICATIONS_',
  BACKUP_LOG:          '_BACKUP_LOG_',
  ACTIVITY_LOG:        '_ACTIVITY_LOG_'
};

// ─── ID PREFIXES ──────────────────────────────────────────────

var ID_PREFIX = {
  USER:               'USR',
  SUBJECT:            'SUB',
  TEACHER:            'TCH',
  ROOM:               'ROOM',
  STUDENT:            'STU',
  PARENT:             'PAR',
  CLASS:              'CLS',
  SESSION:            'SES',
  REGISTRATION:       'REG',
  REGISTRATION_ITEM:  'REGI',
  ENROLLMENT:         'ENR',
  ATTENDANCE:         'ATT',
  MAKEUP_CREDIT:      'MKC',
  MAKEUP_REQUEST:     'MKR',
  FEE_PLAN:           'FPL',
  PAYMENT:            'PAY',
  RECEIPT:            'RCT',
  NOTIFICATION:       'NTF',
  BACKUP:             'BKP',
  LOG:                'LOG'
};

// ─── ENUMS ──────────────────────────────────────────────────────

var ENUMS = {
  USER_ROLE: ['ADMIN', 'MANAGER', 'STAFF'],

  STATUS: ['ACTIVE', 'INACTIVE'],

  GENDER: ['MALE', 'FEMALE'],

  STUDENT_STATUS: ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED'],

  PARENT_RELATIONSHIP: ['FATHER', 'MOTHER', 'GUARDIAN', 'OTHER'],

  CLASS_TYPE: ['PER_SESSION', 'PER_COURSE', 'PER_MONTH', 'PER_TERM'],

  CLASS_STATUS: ['UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED'],

  SESSION_STATUS: ['SCHEDULED', 'COMPLETED', 'CANCELLED'],

  REGISTRATION_TYPE: ['NEW', 'ADDITIONAL'],

  REGISTRATION_STATUS: ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'],

  PAYMENT_STATUS_REG: ['UNPAID', 'PARTIAL', 'PAID'],

  ENROLLMENT_STATUS: ['ACTIVE', 'COMPLETED', 'DROPPED', 'HOLD'],

  ATTENDANCE_STATUS: ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'MAKEUP_PRESENT', 'MAKEUP_ABSENT'],

  MAKEUP_CREDIT_STATUS: ['AVAILABLE', 'SCHEDULED', 'USED', 'EXPIRED', 'CANCELLED'],

  MAKEUP_TYPE: ['SAME_CLASS', 'OTHER_CLASS', 'SPECIAL_SESSION'],

  MAKEUP_REQUEST_STATUS: ['PENDING', 'APPROVED', 'COMPLETED', 'ABSENT', 'CANCELLED'],

  FEE_TYPE: ['PER_SESSION', 'PER_COURSE', 'PER_MONTH', 'PER_TERM', 'CUSTOM'],

  DISCOUNT_TYPE: ['NONE', 'PERCENT', 'FIXED'],

  PAYMENT_METHOD: ['CASH', 'TRANSFER', 'MOMO', 'ZALO_PAY', 'OTHER'],

  PAYMENT_STATUS: ['COMPLETED', 'REFUNDED', 'PENDING'],

  RECEIPT_STATUS: ['ISSUED', 'CANCELLED'],

  NOTIFICATION_TYPE: ['FEE_REMINDER', 'ATTENDANCE', 'GENERAL', 'MAKEUP'],

  SEND_STATUS: ['SENT', 'FAILED', 'PENDING'],

  BACKUP_TYPE: ['MANUAL', 'AUTO'],

  BACKUP_ACTION: ['BACKUP', 'RESTORE'],

  LOG_ACTION: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'BACKUP', 'RESTORE', 'APPROVE', 'REJECT']
};

// ─── SALARY TYPE LABELS ──────────────────────────────────────

var SALARY_TYPE = {
  PER_SESSION: 'Theo ca',
  PER_MONTH:   'Theo tháng',
  PER_COURSE:  'Theo khóa'
};

// ─── SYSTEM DEFAULTS ──────────────────────────────────────────

var SYSTEM_DEFAULTS = {
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  DATE_FORMAT: 'dd/MM/yyyy',
  DATETIME_FORMAT: 'dd/MM/yyyy HH:mm:ss',
  TIME_FORMAT: 'HH:mm',
  CURRENCY: 'VND',
  SESSION_DURATION: 90,
  ITEMS_PER_PAGE: 20,
  CACHE_TTL: 300,           // 5 minutes in seconds
  MAX_EXPORT_ROWS: 5000,
  BACKUP_FOLDER_NAME: 'SKILLUP_Backups'
};

// ─── NAVIGATION MENU ITEMS ──────────────────────────────────

var NAV_ITEMS = [
  { id: 'dashboard',      icon: 'dashboard',       label: 'Dashboard',      group: null,           roles: ['ADMIN', 'MANAGER', 'STAFF'] },

  { id: 'divider-1',      type: 'divider',         label: 'QUẢN LÝ' },
  { id: 'students',       icon: 'people',          label: 'Học viên',       group: 'management',   roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'parents',        icon: 'family_restroom', label: 'Phụ huynh',      group: 'management',   roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'teachers',       icon: 'school',          label: 'Giáo viên',      group: 'management',   roles: ['ADMIN', 'MANAGER'] },

  { id: 'divider-2',      type: 'divider',         label: 'ĐÀO TẠO' },
  { id: 'subjects',       icon: 'menu_book',       label: 'Môn học',        group: 'training',     roles: ['ADMIN', 'MANAGER'] },
  { id: 'classes',        icon: 'class',           label: 'Lớp học',        group: 'training',     roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'rooms',          icon: 'meeting_room',    label: 'Phòng học',      group: 'training',     roles: ['ADMIN', 'MANAGER'] },

  { id: 'divider-3',      type: 'divider',         label: 'NGHIỆP VỤ' },
  { id: 'registrations',  icon: 'app_registration',label: 'Đăng ký học',    group: 'operations',   roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'attendance',     icon: 'fact_check',      label: 'Điểm danh',      group: 'operations',   roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'makeup',         icon: 'event_repeat',    label: 'Học bù',         group: 'operations',   roles: ['ADMIN', 'MANAGER', 'STAFF'] },

  { id: 'divider-4',      type: 'divider',         label: 'TÀI CHÍNH' },
  { id: 'fee-plans',      icon: 'request_quote',   label: 'Gói học phí',    group: 'finance',      roles: ['ADMIN', 'MANAGER'] },
  { id: 'payments',       icon: 'payments',        label: 'Thanh toán',     group: 'finance',      roles: ['ADMIN', 'MANAGER', 'STAFF'] },
  { id: 'receipts',       icon: 'receipt_long',    label: 'Biên lai',       group: 'finance',      roles: ['ADMIN', 'MANAGER', 'STAFF'] },

  { id: 'divider-5',      type: 'divider',         label: 'HỆ THỐNG' },
  { id: 'reports',        icon: 'assessment',      label: 'Báo cáo',        group: 'system',       roles: ['ADMIN', 'MANAGER'] },
  { id: 'notifications',  icon: 'notifications',   label: 'Thông báo',      group: 'system',       roles: ['ADMIN', 'MANAGER'] },
  { id: 'backup',         icon: 'cloud_upload',    label: 'Backup/Restore', group: 'system',       roles: ['ADMIN'] },
  { id: 'settings',       icon: 'settings',        label: 'Cài đặt',        group: 'system',       roles: ['ADMIN'] },
  { id: 'activity-log',   icon: 'history',         label: 'Nhật ký HĐ',    group: 'system',       roles: ['ADMIN', 'MANAGER'] }
];

// ─── SUBJECT COLOR MAP ──────────────────────────────────────

var SUBJECT_COLORS = {
  CHESS:     '#8B5CF6',
  ART:       '#EC4899',
  DANCE:     '#F97316',
  MATH:      '#3B82F6',
  PRESCHOOL: '#22C55E',
  WRITING:   '#EAB308',
  ENGLISH:   '#06B6D4'
};

// ─── HELPER: Get active spreadsheet (cached) ────────────────

var _ssCache = null;
function getSpreadsheet_() {
  if (!_ssCache) {
    _ssCache = SpreadsheetApp.getActiveSpreadsheet();
  }
  return _ssCache;
}

function getSheet_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error('Sheet "' + sheetName + '" không tồn tại. Vui lòng chạy "Khởi tạo Database" trước.');
  }
  return sheet;
}
/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Router & Activity Log
 *  File: Router.gs
 *  Description: Central API dispatcher + Activity logging
 * ═══════════════════════════════════════════════════════════════
 */

// ─── ACTIVITY LOG ─────────────────────────────────────────────

var ActivityLog = (function() {

  function log(action, module, targetId, details) {
    try {
      var email = '';
      try {
        email = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail();
      } catch(e) {
        email = 'system';
      }

      var record = {
        id:        DB.getNextId(SHEET_NAMES.ACTIVITY_LOG, ID_PREFIX.LOG),
        user:      email,
        action:    action,
        module:    module,
        target_id: targetId || '',
        details:   typeof details === 'object' ? JSON.stringify(details) : (details || ''),
        ip:        '',
        timestamp: Utils.nowISO()
      };

      DB.create(SHEET_NAMES.ACTIVITY_LOG, record);
    } catch (e) {
      // Never let logging crash the main operation
      Logger.log('ActivityLog Error: ' + e.message);
    }
  }

  return { log: log };
})();

// ─── GLOBAL API FUNCTIONS ─────────────────────────────────────
// These are called from client via google.script.run

/**
 * Universal API handler — single entry point for all client calls
 * Usage: google.script.run.api('module.action', params)
 */
function api(endpoint, params) {
  try {
    var parts = endpoint.split('.');
    if (parts.length !== 2) {
      return Utils.errorResponse('Invalid endpoint: ' + endpoint);
    }

    var moduleName = parts[0];
    var actionName = parts[1];

    // Route to appropriate controller
    var controllers = {
      'auth':          Auth,
      'dashboard':     typeof DashboardController !== 'undefined' ? DashboardController : null,
      'student':       typeof StudentController !== 'undefined' ? StudentController : null,
      'parent':        typeof ParentController !== 'undefined' ? ParentController : null,
      'teacher':       typeof TeacherController !== 'undefined' ? TeacherController : null,
      'subject':       typeof SubjectController !== 'undefined' ? SubjectController : null,
      'room':          typeof RoomController !== 'undefined' ? RoomController : null,
      'class':         typeof ClassController !== 'undefined' ? ClassController : null,
      'enrollment':    typeof EnrollmentController !== 'undefined' ? EnrollmentController : null,
      'registration':  typeof RegistrationController !== 'undefined' ? RegistrationController : null,
      'attendance':    typeof AttendanceController !== 'undefined' ? AttendanceController : null,
      'makeup':        typeof MakeupController !== 'undefined' ? MakeupController : null,
      'feePlan':       typeof FeePlanController !== 'undefined' ? FeePlanController : null,
      'payment':       typeof PaymentController !== 'undefined' ? PaymentController : null,
      'receipt':       typeof ReceiptController !== 'undefined' ? ReceiptController : null,
      'report':        typeof ReportController !== 'undefined' ? ReportController : null,
      'notification':  typeof NotificationController !== 'undefined' ? NotificationController : null,
      'backup':        typeof BackupController !== 'undefined' ? BackupController : null,
      'settings':      typeof SettingsController !== 'undefined' ? SettingsController : null,
      'activityLog':   typeof ActivityLogController !== 'undefined' ? ActivityLogController : null
    };

    var controller = controllers[moduleName];
    if (!controller) {
      return Utils.errorResponse('Module "' + moduleName + '" chưa được triển khai.');
    }

    if (typeof controller[actionName] !== 'function') {
      return Utils.errorResponse('Action "' + actionName + '" không tồn tại trong module "' + moduleName + '".');
    }

    return controller[actionName](params);

  } catch (error) {
    Logger.log('API Error [' + endpoint + ']: ' + error.toString());
    return Utils.errorResponse(error.message, 'SERVER_ERROR');
  }
}

/**
 * Get navigation items based on user role
 */
function getNavItems() {
  var user = Auth.getCurrentUser();
  if (!user) return [];

  return NAV_ITEMS.filter(function(item) {
    if (item.type === 'divider') return true;
    if (!item.roles) return true;
    return item.roles.indexOf(user.role) > -1;
  });
}

/**
 * Get system info for client
 */
function getSystemInfo() {
  var user = Auth.getCurrentUser();
  var configs = DB.getAllConfigs();

  return {
    user: user,
    config: {
      centerName:    configs.CENTER_NAME || 'SKILLUP',
      centerLogo:    configs.CENTER_LOGO_URL || '',
      centerPhone:   configs.CENTER_PHONE || '',
      centerEmail:   configs.CENTER_EMAIL || '',
      centerAddress: configs.CENTER_ADDRESS || '',
      centerSlogan:  configs.CENTER_SLOGAN || '',
      currentYear:   configs.CURRENT_YEAR || '',
      currentTerm:   configs.CURRENT_TERM || '',
      currency:      configs.CURRENCY || 'VND',
      version:       configs.SYSTEM_VERSION || '1.0.0'
    },
    navItems: user ? NAV_ITEMS.filter(function(item) {
      if (item.type === 'divider') return true;
      if (!item.roles) return true;
      return item.roles.indexOf(user.role) > -1;
    }) : []
  };
}

/**
 * Clear all caches — useful for troubleshooting
 */
function clearAllCaches() {
  CacheManager.clearAll();
  return Utils.successResponse(null, 'Cache đã được xóa.');
}
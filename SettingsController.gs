/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Settings Controller
 *  File: SettingsController.gs
 *  Description: System settings, center info, user management
 * ═══════════════════════════════════════════════════════════════
 */

var SettingsController = (function() {

  /**
   * getCenterInfo — Get center information
   */
  function getCenterInfo(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      var configs = DB.getAllConfigs();
      return Utils.successResponse(configs);
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * updateCenterInfo — Update center information
   */
  function updateCenterInfo(params) {
    try {
      Auth.requirePermission(['ADMIN']);

      var fields = [
        'CENTER_NAME', 'CENTER_LOGO_URL', 'CENTER_ADDRESS',
        'CENTER_PHONE', 'CENTER_EMAIL', 'CENTER_SLOGAN', 'CENTER_TAX_ID'
      ];

      fields.forEach(function(key) {
        if (params.hasOwnProperty(key)) {
          DB.setConfig(key, params[key]);
        }
      });

      ActivityLog.log('UPDATE', 'SETTINGS', 'CENTER_INFO', 'Cập nhật thông tin Trung tâm');
      return Utils.successResponse(null, 'Cập nhật thông tin Trung tâm thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * updateAcademicSettings — Update academic year/term
   */
  function updateAcademicSettings(params) {
    try {
      Auth.requirePermission(['ADMIN']);

      var fields = ['CURRENT_YEAR', 'CURRENT_TERM', 'SESSION_DURATION', 'TIMEZONE', 'CURRENCY'];
      fields.forEach(function(key) {
        if (params.hasOwnProperty(key)) {
          DB.setConfig(key, params[key]);
        }
      });

      ActivityLog.log('UPDATE', 'SETTINGS', 'ACADEMIC', 'Cập nhật cài đặt học vụ');
      return Utils.successResponse(null, 'Cập nhật cài đặt thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * updateReceiptSettings — Update receipt prefix/counter
   */
  function updateReceiptSettings(params) {
    try {
      Auth.requirePermission(['ADMIN']);

      var fields = ['RECEIPT_PREFIX', 'REGISTRATION_PREFIX'];
      fields.forEach(function(key) {
        if (params.hasOwnProperty(key)) {
          DB.setConfig(key, params[key]);
        }
      });

      ActivityLog.log('UPDATE', 'SETTINGS', 'RECEIPT', 'Cập nhật cài đặt biên lai');
      return Utils.successResponse(null, 'Cập nhật thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * updateMakeupSettings — Update makeup class settings
   */
  function updateMakeupSettings(params) {
    try {
      Auth.requirePermission(['ADMIN']);

      var fields = [
        'MAKEUP_EXPIRE_DAYS', 'MAKEUP_MAX_PER_ENROLLMENT',
        'MAKEUP_ALLOW_OTHER_CLASS', 'MAKEUP_ALLOW_SPECIAL', 'MAKEUP_AUTO_CREATE_CREDIT'
      ];
      fields.forEach(function(key) {
        if (params.hasOwnProperty(key)) {
          DB.setConfig(key, params[key]);
        }
      });

      ActivityLog.log('UPDATE', 'SETTINGS', 'MAKEUP', 'Cập nhật cài đặt học bù');
      return Utils.successResponse(null, 'Cập nhật cài đặt học bù thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * updateBackupSettings — Update backup settings
   */
  function updateBackupSettings(params) {
    try {
      Auth.requirePermission(['ADMIN']);

      var fields = ['AUTO_BACKUP', 'BACKUP_FREQUENCY'];
      fields.forEach(function(key) {
        if (params.hasOwnProperty(key)) {
          DB.setConfig(key, params[key]);
        }
      });

      ActivityLog.log('UPDATE', 'SETTINGS', 'BACKUP', 'Cập nhật cài đặt backup');
      return Utils.successResponse(null, 'Cập nhật cài đặt backup thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * getUserList — Get all system users
   */
  function getUserList(params) {
    try {
      Auth.requirePermission(['ADMIN']);
      var result = DB.getAll(SHEET_NAMES.USERS, {
        sortBy: 'name',
        sortDir: 'asc'
      });
      return Utils.successResponse(result);
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * createUser — Add new system user
   */
  function createUser(params) {
    return Auth.createUser(params);
  }

  /**
   * updateUser — Update user info
   */
  function updateUser(params) {
    if (!params || !params.id) return Utils.errorResponse('Thiếu ID người dùng.');
    return Auth.updateUser(params.id, params);
  }

  /**
   * deleteUser — Deactivate user
   */
  function deleteUser(params) {
    try {
      Auth.requirePermission(['ADMIN']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      // Prevent self-deletion
      var currentUser = Auth.getCurrentUser();
      if (currentUser.id === params.id) {
        return Utils.errorResponse('Không thể vô hiệu hóa chính bạn!');
      }

      DB.update(SHEET_NAMES.USERS, params.id, {
        status: 'INACTIVE',
        updated_at: Utils.nowISO()
      });

      ActivityLog.log('DELETE', 'USER', params.id, 'Vô hiệu hóa tài khoản');
      return Utils.successResponse(null, 'Đã vô hiệu hóa tài khoản.');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── PUBLIC API ─────────────────────────────────────────────

  return {
    getCenterInfo:         getCenterInfo,
    updateCenterInfo:      updateCenterInfo,
    updateAcademicSettings:updateAcademicSettings,
    updateReceiptSettings: updateReceiptSettings,
    updateMakeupSettings:  updateMakeupSettings,
    updateBackupSettings:  updateBackupSettings,
    getUserList:           getUserList,
    createUser:            createUser,
    updateUser:            updateUser,
    deleteUser:            deleteUser
  };

})();
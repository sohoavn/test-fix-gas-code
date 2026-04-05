/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Authentication & Authorization
 *  File: Auth.gs
 *  Description: Login, session, role-based access control
 * ═══════════════════════════════════════════════════════════════
 */

var Auth = (function() {

  // ─── Get current logged-in user email ──────────────────────

  function getCurrentUserEmail() {
    try {
      return Session.getActiveUser().getEmail();
    } catch (e) {
      return Session.getEffectiveUser().getEmail();
    }
  }

  // ─── Get current user info from USERS sheet ───────────────

  function getCurrentUser() {
    var email = getCurrentUserEmail();
    if (!email) return null;

    var users = DB.getByField(SHEET_NAMES.USERS, 'email', email);
    if (users.length === 0) return null;

    var user = users[0];
    if (user.status !== 'ACTIVE') return null;

    return {
      id:     user.id,
      email:  user.email,
      name:   user.name,
      role:   user.role,
      phone:  user.phone,
      avatar: user.avatar
    };
  }

  // ─── Login (called from client) ───────────────────────────

  function login() {
    var email = getCurrentUserEmail();
    if (!email) {
      return Utils.errorResponse('Không thể xác định email. Vui lòng đăng nhập Google.', 'NO_EMAIL');
    }

    var users = DB.getByField(SHEET_NAMES.USERS, 'email', email);

    if (users.length === 0) {
      // Check if this is the first user → auto create as ADMIN
      var allUsers = DB.getAll(SHEET_NAMES.USERS);
      if (allUsers.total === 0) {
        var newUser = {
          id:         DB.getNextId(SHEET_NAMES.USERS, ID_PREFIX.USER),
          email:      email,
          name:       email.split('@')[0],
          role:       'ADMIN',
          phone:      '',
          status:     'ACTIVE',
          avatar:     '',
          created_at: Utils.nowISO(),
          updated_at: Utils.nowISO()
        };
        DB.create(SHEET_NAMES.USERS, newUser);

        ActivityLog.log('LOGIN', 'USER', newUser.id, 'Đăng nhập lần đầu - Tự động tạo tài khoản ADMIN');

        return Utils.successResponse({
          id:    newUser.id,
          email: newUser.email,
          name:  newUser.name,
          role:  newUser.role,
          phone: newUser.phone,
          avatar:newUser.avatar,
          isFirstLogin: true
        }, 'Đăng nhập thành công! Tài khoản ADMIN đã được tạo tự động.');
      }

      return Utils.errorResponse(
        'Email ' + email + ' chưa được cấp quyền truy cập. Vui lòng liên hệ Admin.',
        'UNAUTHORIZED'
      );
    }

    var user = users[0];
    if (user.status !== 'ACTIVE') {
      return Utils.errorResponse('Tài khoản đã bị vô hiệu hóa.', 'DEACTIVATED');
    }

    ActivityLog.log('LOGIN', 'USER', user.id, 'Đăng nhập hệ thống');

    return Utils.successResponse({
      id:     user.id,
      email:  user.email,
      name:   user.name,
      role:   user.role,
      phone:  user.phone,
      avatar: user.avatar,
      isFirstLogin: false
    }, 'Đăng nhập thành công!');
  }

  // ─── Check permission ─────────────────────────────────────

  function hasPermission(requiredRoles) {
    var user = getCurrentUser();
    if (!user) return false;
    if (!requiredRoles || requiredRoles.length === 0) return true;
    return requiredRoles.indexOf(user.role) > -1;
  }

  // ─── Require permission (throw error if unauthorized) ─────

  function requirePermission(requiredRoles) {
    if (!hasPermission(requiredRoles)) {
      throw new Error('Bạn không có quyền thực hiện thao tác này.');
    }
    return getCurrentUser();
  }

  // ─── Get user list (Admin only) ───────────────────────────

  function getUserList() {
    requirePermission(['ADMIN']);
    return DB.getAll(SHEET_NAMES.USERS, {
      sortBy: 'name',
      sortDir: 'asc'
    });
  }

  // ─── Create user (Admin only) ─────────────────────────────

  function createUser(userData) {
    requirePermission(['ADMIN']);

    if (Utils.isEmpty(userData.email) || Utils.isEmpty(userData.name)) {
      return Utils.errorResponse('Email và Họ tên là bắt buộc.');
    }

    if (!Utils.isValidEmail(userData.email)) {
      return Utils.errorResponse('Email không hợp lệ.');
    }

    if (DB.exists(SHEET_NAMES.USERS, 'email', userData.email)) {
      return Utils.errorResponse('Email đã tồn tại trong hệ thống.');
    }

    var newUser = {
      id:         DB.getNextId(SHEET_NAMES.USERS, ID_PREFIX.USER),
      email:      userData.email.trim().toLowerCase(),
      name:       Utils.sanitize(userData.name),
      role:       userData.role || 'STAFF',
      phone:      userData.phone || '',
      status:     'ACTIVE',
      avatar:     userData.avatar || '',
      created_at: Utils.nowISO(),
      updated_at: Utils.nowISO()
    };

    DB.create(SHEET_NAMES.USERS, newUser);
    ActivityLog.log('CREATE', 'USER', newUser.id, 'Tạo tài khoản: ' + newUser.email + ' (' + newUser.role + ')');

    return Utils.successResponse(newUser, 'Tạo tài khoản thành công!');
  }

  // ─── Update user (Admin only) ─────────────────────────────

  function updateUser(userId, updateData) {
    requirePermission(['ADMIN']);

    var updateObj = {
      updated_at: Utils.nowISO()
    };

    if (updateData.name) updateObj.name = Utils.sanitize(updateData.name);
    if (updateData.role) updateObj.role = updateData.role;
    if (updateData.phone !== undefined) updateObj.phone = updateData.phone;
    if (updateData.status) updateObj.status = updateData.status;
    if (updateData.avatar !== undefined) updateObj.avatar = updateData.avatar;

    var result = DB.update(SHEET_NAMES.USERS, userId, updateObj);
    ActivityLog.log('UPDATE', 'USER', userId, 'Cập nhật tài khoản');

    return Utils.successResponse(result, 'Cập nhật thành công!');
  }

  // ─── Update own profile ───────────────────────────────────

  function updateProfile(updateData) {
    var user = getCurrentUser();
    if (!user) return Utils.errorResponse('Chưa đăng nhập.');

    var updateObj = {
      updated_at: Utils.nowISO()
    };

    if (updateData.name) updateObj.name = Utils.sanitize(updateData.name);
    if (updateData.phone !== undefined) updateObj.phone = updateData.phone;
    if (updateData.avatar !== undefined) updateObj.avatar = updateData.avatar;

    var result = DB.update(SHEET_NAMES.USERS, user.id, updateObj);
    return Utils.successResponse(result, 'Cập nhật hồ sơ thành công!');
  }

  // ─── RETURN PUBLIC API ────────────────────────────────────

  return {
    getCurrentUserEmail: getCurrentUserEmail,
    getCurrentUser:      getCurrentUser,
    login:               login,
    hasPermission:       hasPermission,
    requirePermission:   requirePermission,
    getUserList:         getUserList,
    createUser:          createUser,
    updateUser:          updateUser,
    updateProfile:       updateProfile
  };

})();

// ─── GLOBAL FUNCTIONS (for google.script.run) ─────────────────

function authLogin() {
  return Auth.login();
}

function authGetCurrentUser() {
  return Auth.getCurrentUser();
}

function authGetUserList() {
  return Auth.getUserList();
}

function authCreateUser(userData) {
  return Auth.createUser(userData);
}

function authUpdateUser(userId, updateData) {
  return Auth.updateUser(userId, updateData);
}

function authUpdateProfile(updateData) {
  return Auth.updateProfile(updateData);
}

function authGetCurrentUserEmail_() {
  return Auth.getCurrentUserEmail();
}
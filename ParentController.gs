/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Parent Controller
 *  File: ParentController.gs
 *  Description: CRUD + Link to Students
 *  Sheet: _PARENTS_
 * ═══════════════════════════════════════════════════════════════
 */

var ParentController = (function() {

  var SHEET = SHEET_NAMES.PARENTS;
  var PREFIX = ID_PREFIX.PARENT;

  // ─── GET LIST ──────────────────────────────────────────────

  function getList(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      params = params || {};

      var options = {
        sortBy:  params.sortBy || 'full_name',
        sortDir: params.sortDir || 'asc',
        page:    parseInt(params.page) || 1,
        limit:   parseInt(params.limit) || 20
      };

      if (params.search) {
        options.search = params.search;
        options.searchFields = ['full_name', 'phone', 'email', 'zalo', 'id'];
      }

      var result = DB.getAll(SHEET, options);

      // Count children per parent
      var students = DB.getAll(SHEET_NAMES.STUDENTS);
      var childrenCount = {};
      students.data.forEach(function(s) {
        if (s.parent_id && s.status === 'ACTIVE') {
          childrenCount[s.parent_id] = (childrenCount[s.parent_id] || 0) + 1;
        }
      });

      result.data = result.data.map(function(p) {
        p.children_count = childrenCount[p.id] || 0;
        return p;
      });

      return Utils.successResponse(result);
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── GET BY ID ────────────────────────────────────────────

  function getById(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      var parent = DB.getById(SHEET, params.id);
      if (!parent) return Utils.errorResponse('Không tìm thấy phụ huynh.');

      // Get linked students
      var students = DB.getByField(SHEET_NAMES.STUDENTS, 'parent_id', parent.id);
      parent.children = students.map(function(s) {
        return {
          id:        s.id,
          full_name: s.full_name,
          gender:    s.gender,
          age:       s.date_of_birth ? Utils.calculateAge(s.date_of_birth) : '',
          status:    s.status
        };
      });

      return Utils.successResponse(parent);
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── CREATE ───────────────────────────────────────────────

  function create(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      if (Utils.isEmpty(params.full_name)) {
        return Utils.errorResponse('Họ tên phụ huynh là bắt buộc.');
      }
      if (Utils.isEmpty(params.phone)) {
        return Utils.errorResponse('Số điện thoại là bắt buộc.');
      }

      var now = Utils.nowISO();
      var newParent = {
        id:           DB.getNextId(SHEET, PREFIX),
        full_name:    Utils.sanitize(params.full_name),
        relationship: params.relationship || '',
        phone:        params.phone.trim(),
        phone2:       (params.phone2 || '').trim(),
        email:        (params.email || '').trim().toLowerCase(),
        zalo:         (params.zalo || '').trim(),
        address:      Utils.sanitize(params.address || ''),
        occupation:   Utils.sanitize(params.occupation || ''),
        notes:        Utils.sanitize(params.notes || ''),
        created_at:   now
      };

      DB.create(SHEET, newParent);
      ActivityLog.log('CREATE', 'PARENT', newParent.id, 'Thêm phụ huynh: ' + newParent.full_name);

      return Utils.successResponse(newParent, 'Thêm phụ huynh thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── UPDATE ───────────────────────────────────────────────

  function update(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      var updateData = {};
      var editableFields = [
        'full_name', 'relationship', 'phone', 'phone2',
        'email', 'zalo', 'address', 'occupation', 'notes'
      ];

      editableFields.forEach(function(f) {
        if (params.hasOwnProperty(f)) {
          updateData[f] = (f === 'email') ? (params[f] || '').trim().toLowerCase()
                        : (f === 'phone' || f === 'phone2' || f === 'zalo') ? (params[f] || '').trim()
                        : Utils.sanitize(params[f] || '');
        }
      });

      var result = DB.update(SHEET, params.id, updateData);
      ActivityLog.log('UPDATE', 'PARENT', params.id, 'Cập nhật phụ huynh');

      return Utils.successResponse(result, 'Cập nhật thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── DELETE ───────────────────────────────────────────────

  function remove(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      // Check linked students
      var children = DB.getByField(SHEET_NAMES.STUDENTS, 'parent_id', params.id);
      var activeChildren = children.filter(function(s) { return s.status === 'ACTIVE'; });

      if (activeChildren.length > 0) {
        return Utils.errorResponse('Không thể xóa: Phụ huynh đang liên kết với ' + activeChildren.length + ' học viên. Hãy gỡ liên kết trước.');
      }

      DB.remove(SHEET, params.id);
      ActivityLog.log('DELETE', 'PARENT', params.id, 'Xóa phụ huynh');
      return Utils.successResponse(null, 'Đã xóa phụ huynh.');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── SEARCH (for dropdowns) ───────────────────────────────

  function search(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var options = {
        search: params.q || '',
        searchFields: ['full_name', 'phone', 'email', 'id'],
        sortBy: 'full_name',
        sortDir: 'asc',
        page: 1,
        limit: 20
      };

      var result = DB.getAll(SHEET, options);
      var simplified = result.data.map(function(p) {
        return {
          id:        p.id,
          full_name: p.full_name,
          phone:     p.phone,
          relationship: p.relationship
        };
      });

      return Utils.successResponse(simplified);
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── CREATE AND LINK (Create parent + auto-link to student) ─

  function createAndLink(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var createResult = create(params);
      if (!createResult.success) return createResult;

      var newParent = createResult.data;

      // If student_id provided, link immediately
      if (params.student_id) {
        DB.update(SHEET_NAMES.STUDENTS, params.student_id, {
          parent_id:  newParent.id,
          updated_at: Utils.nowISO()
        });
      }

      return Utils.successResponse(newParent, 'Thêm và liên kết phụ huynh thành công!');
    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── PUBLIC API ─────────────────────────────────────────────

  return {
    getList:       getList,
    getById:       getById,
    create:        create,
    update:        update,
    remove:        remove,
    search:        search,
    createAndLink: createAndLink
  };

})();
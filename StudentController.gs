/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Student Controller
 *  File: StudentController.gs
 *  Description: Full CRUD + Search + Filter + Import/Export
 *  Sheet: _STUDENTS_
 *  Columns: id, full_name, nickname, gender, date_of_birth, age,
 *           avatar, school, grade, parent_id, address, health_note,
 *           enrollment_date, referral_source, status, notes,
 *           created_at, updated_at
 * ═══════════════════════════════════════════════════════════════
 */

var StudentController = (function() {

  var SHEET = SHEET_NAMES.STUDENTS;
  var PREFIX = ID_PREFIX.STUDENT;

  // ─── GET LIST (with search, filter, pagination) ────────────

  function getList(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      params = params || {};

      var options = {
        sortBy:   params.sortBy || 'full_name',
        sortDir:  params.sortDir || 'asc',
        page:     parseInt(params.page) || 1,
        limit:    parseInt(params.limit) || 20
      };

      // Filters
      if (params.status) {
        options.filters = options.filters || {};
        options.filters.status = params.status;
      }
      if (params.gender) {
        options.filters = options.filters || {};
        options.filters.gender = params.gender;
      }

      // Search
      if (params.search) {
        options.search = params.search;
        options.searchFields = ['full_name', 'nickname', 'school', 'grade', 'id', 'address'];
      }

      var result = DB.getAll(SHEET, options);

      // Enrich with parent info
      var parents = DB.getAll(SHEET_NAMES.PARENTS);
      var parentMap = {};
      parents.data.forEach(function(p) { parentMap[p.id] = p; });

      // Enrich with enrollment count
      var enrollments = DB.getAll(SHEET_NAMES.ENROLLMENTS);
      var enrollmentCounts = {};
      enrollments.data.forEach(function(e) {
        if (e.status === 'ACTIVE') {
          enrollmentCounts[e.student_id] = (enrollmentCounts[e.student_id] || 0) + 1;
        }
      });

      result.data = result.data.map(function(s) {
        var parent = parentMap[s.parent_id];
        s.parent_name = parent ? parent.full_name : '';
        s.parent_phone = parent ? parent.phone : '';
        s.active_enrollments = enrollmentCounts[s.id] || 0;
        s.age = s.date_of_birth ? Utils.calculateAge(s.date_of_birth) : '';
        return s;
      });

      return Utils.successResponse(result);

    } catch (e) {
      Logger.log('StudentController.getList Error: ' + e.toString());
      return Utils.errorResponse(e.message);
    }
  }

  // ─── GET SINGLE BY ID ─────────────────────────────────────

  function getById(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID học viên.');

      var student = DB.getById(SHEET, params.id);
      if (!student) return Utils.errorResponse('Không tìm thấy học viên.');

      // Get parent info
      if (student.parent_id) {
        var parent = DB.getById(SHEET_NAMES.PARENTS, student.parent_id);
        student.parent = parent || null;
      }

      // Get enrollments
      var enrollments = DB.getByField(SHEET_NAMES.ENROLLMENTS, 'student_id', student.id);
      var classes = DB.getAll(SHEET_NAMES.CLASSES);
      var classMap = {};
      classes.data.forEach(function(c) { classMap[c.id] = c; });

      var subjects = DB.getAll(SHEET_NAMES.SUBJECTS);
      var subjectMap = {};
      subjects.data.forEach(function(s) { subjectMap[s.id] = s; });

      student.enrollments = enrollments.map(function(e) {
        var cls = classMap[e.class_id] || {};
        var sub = subjectMap[cls.subject_id] || {};
        return {
          id:          e.id,
          class_id:    e.class_id,
          class_name:  cls.name || '',
          subject_name:sub.name || '',
          subject_color:sub.color || '#6366F1',
          status:      e.status,
          total_fee:   e.total_fee,
          paid_amount: e.paid_amount,
          remaining:   e.remaining,
          enrolled_date: e.enrolled_date
        };
      });

      student.age = student.date_of_birth ? Utils.calculateAge(student.date_of_birth) : '';

      return Utils.successResponse(student);

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── CREATE ───────────────────────────────────────────────

  function create(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      if (Utils.isEmpty(params.full_name)) {
        return Utils.errorResponse('Họ tên học viên là bắt buộc.');
      }

      var now = Utils.nowISO();
      var newStudent = {
        id:              DB.getNextId(SHEET, PREFIX),
        full_name:       Utils.sanitize(params.full_name),
        nickname:        Utils.sanitize(params.nickname || ''),
        gender:          params.gender || '',
        date_of_birth:   params.date_of_birth || '',
        age:             params.date_of_birth ? Utils.calculateAge(params.date_of_birth) : '',
        avatar:          params.avatar || '',
        school:          Utils.sanitize(params.school || ''),
        grade:           Utils.sanitize(params.grade || ''),
        parent_id:       params.parent_id || '',
        address:         Utils.sanitize(params.address || ''),
        health_note:     Utils.sanitize(params.health_note || ''),
        enrollment_date: params.enrollment_date || Utils.formatDate(new Date(), 'yyyy-MM-dd'),
        referral_source: Utils.sanitize(params.referral_source || ''),
        status:          params.status || 'ACTIVE',
        notes:           Utils.sanitize(params.notes || ''),
        created_at:      now,
        updated_at:      now
      };

      DB.create(SHEET, newStudent);
      ActivityLog.log('CREATE', 'STUDENT', newStudent.id, 'Thêm học viên: ' + newStudent.full_name);

      return Utils.successResponse(newStudent, 'Thêm học viên thành công!');

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── UPDATE ───────────────────────────────────────────────

  function update(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      var updateData = { updated_at: Utils.nowISO() };

      var editableFields = [
        'full_name', 'nickname', 'gender', 'date_of_birth', 'avatar',
        'school', 'grade', 'parent_id', 'address', 'health_note',
        'enrollment_date', 'referral_source', 'status', 'notes'
      ];

      editableFields.forEach(function(f) {
        if (params.hasOwnProperty(f)) {
          updateData[f] = (f === 'full_name' || f === 'nickname' || f === 'school' ||
                           f === 'grade' || f === 'address' || f === 'health_note' ||
                           f === 'referral_source' || f === 'notes')
            ? Utils.sanitize(params[f])
            : params[f];
        }
      });

      // Auto-calc age
      if (updateData.date_of_birth) {
        updateData.age = Utils.calculateAge(updateData.date_of_birth);
      }

      var result = DB.update(SHEET, params.id, updateData);
      ActivityLog.log('UPDATE', 'STUDENT', params.id, 'Cập nhật học viên');

      return Utils.successResponse(result, 'Cập nhật thành công!');

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── DELETE (Soft) ────────────────────────────────────────

  function remove(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER']);
      if (!params || !params.id) return Utils.errorResponse('Thiếu ID.');

      // Check active enrollments
      var enrollments = DB.getByField(SHEET_NAMES.ENROLLMENTS, 'student_id', params.id);
      var activeEnrollments = enrollments.filter(function(e) { return e.status === 'ACTIVE'; });

      if (activeEnrollments.length > 0) {
        return Utils.errorResponse('Không thể xóa: Học viên đang có ' + activeEnrollments.length + ' lớp đang học. Hãy kết thúc đăng ký trước.');
      }

      DB.update(SHEET, params.id, {
        status: 'INACTIVE',
        updated_at: Utils.nowISO()
      });

      ActivityLog.log('DELETE', 'STUDENT', params.id, 'Vô hiệu hóa học viên');
      return Utils.successResponse(null, 'Đã vô hiệu hóa học viên.');

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── GET STATS ────────────────────────────────────────────

  function getStats(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var students = DB.getAll(SHEET);
      var total = students.data.length;
      var active = students.data.filter(function(s) { return s.status === 'ACTIVE'; }).length;
      var inactive = students.data.filter(function(s) { return s.status === 'INACTIVE'; }).length;
      var male = students.data.filter(function(s) { return s.gender === 'MALE' && s.status === 'ACTIVE'; }).length;
      var female = students.data.filter(function(s) { return s.gender === 'FEMALE' && s.status === 'ACTIVE'; }).length;

      return Utils.successResponse({
        total:    total,
        active:   active,
        inactive: inactive,
        male:     male,
        female:   female
      });

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── SEARCH (Quick search for dropdowns) ──────────────────

  function search(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var options = {
        search: params.q || '',
        searchFields: ['full_name', 'nickname', 'id'],
        filters: { status: 'ACTIVE' },
        sortBy: 'full_name',
        sortDir: 'asc',
        page: 1,
        limit: 20
      };

      var result = DB.getAll(SHEET, options);

      var simplified = result.data.map(function(s) {
        return {
          id:        s.id,
          full_name: s.full_name,
          nickname:  s.nickname,
          gender:    s.gender,
          age:       s.date_of_birth ? Utils.calculateAge(s.date_of_birth) : '',
          status:    s.status
        };
      });

      return Utils.successResponse(simplified);

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── IMPORT (from array of objects) ───────────────────────

  function importData(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER']);

      if (!params || !params.rows || !Array.isArray(params.rows)) {
        return Utils.errorResponse('Dữ liệu import không hợp lệ.');
      }

      var now = Utils.nowISO();
      var records = [];
      var errors = [];

      params.rows.forEach(function(row, idx) {
        if (Utils.isEmpty(row.full_name)) {
          errors.push('Dòng ' + (idx + 1) + ': Thiếu Họ tên');
          return;
        }

        records.push({
          id:              DB.getNextId(SHEET, PREFIX),
          full_name:       Utils.sanitize(row.full_name),
          nickname:        Utils.sanitize(row.nickname || ''),
          gender:          row.gender || '',
          date_of_birth:   row.date_of_birth || '',
          age:             row.date_of_birth ? Utils.calculateAge(row.date_of_birth) : '',
          avatar:          '',
          school:          Utils.sanitize(row.school || ''),
          grade:           Utils.sanitize(row.grade || ''),
          parent_id:       '',
          address:         Utils.sanitize(row.address || ''),
          health_note:     Utils.sanitize(row.health_note || ''),
          enrollment_date: row.enrollment_date || Utils.formatDate(new Date(), 'yyyy-MM-dd'),
          referral_source: Utils.sanitize(row.referral_source || ''),
          status:          'ACTIVE',
          notes:           Utils.sanitize(row.notes || ''),
          created_at:      now,
          updated_at:      now
        });
      });

      if (records.length > 0) {
        DB.createBatch(SHEET, records);
      }

      ActivityLog.log('CREATE', 'STUDENT', '', 'Import ' + records.length + ' học viên');

      return Utils.successResponse({
        imported: records.length,
        errors:   errors
      }, 'Import thành công ' + records.length + ' học viên!' + (errors.length > 0 ? ' (' + errors.length + ' lỗi)' : ''));

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── EXPORT (get all for download) ────────────────────────

  function exportData(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER']);

      var result = DB.getAll(SHEET, {
        sortBy: 'full_name',
        sortDir: 'asc'
      });

      ActivityLog.log('EXPORT', 'STUDENT', '', 'Export ' + result.data.length + ' học viên');
      return Utils.successResponse(result.data);

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── PUBLIC API ─────────────────────────────────────────────

  return {
    getList:    getList,
    getById:    getById,
    create:     create,
    update:     update,
    remove:     remove,
    getStats:   getStats,
    search:     search,
    importData: importData,
    exportData: exportData
  };

})();
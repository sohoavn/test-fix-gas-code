/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Dashboard Controller
 *  File: DashboardController.gs
 *  Description: Dashboard KPIs, charts data, recent activities
 * ═══════════════════════════════════════════════════════════════
 */

var DashboardController = (function() {

  /**
   * getStats — Get all KPI statistics for dashboard
   */
  function getStats(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      // ── Count students ──
      var students = DB.getAll(SHEET_NAMES.STUDENTS);
      var totalStudents = students.data.length;
      var activeStudents = students.data.filter(function(s) { return s.status === 'ACTIVE'; }).length;
      var newStudentsThisMonth = students.data.filter(function(s) {
        if (!s.created_at) return false;
        var d = new Date(s.created_at);
        var now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }).length;

      // ── Count teachers ──
      var teachers = DB.getAll(SHEET_NAMES.TEACHERS);
      var totalTeachers = teachers.data.filter(function(t) { return t.status === 'ACTIVE'; }).length;

      // ── Count classes ──
      var classes = DB.getAll(SHEET_NAMES.CLASSES);
      var activeClasses = classes.data.filter(function(c) { return c.status === 'ACTIVE'; }).length;
      var upcomingClasses = classes.data.filter(function(c) { return c.status === 'UPCOMING'; }).length;

      // ── Revenue (Payments) ──
      var payments = DB.getAll(SHEET_NAMES.PAYMENTS);
      var now = new Date();
      var thisMonth = now.getMonth();
      var thisYear = now.getFullYear();

      var revenueThisMonth = 0;
      var revenueLastMonth = 0;
      var revenueTotalYear = 0;

      payments.data.forEach(function(p) {
        if (p.status !== 'COMPLETED' || !p.payment_date) return;
        var d = new Date(p.payment_date);
        var amount = parseFloat(p.amount) || 0;

        if (d.getFullYear() === thisYear) {
          revenueTotalYear += amount;
          if (d.getMonth() === thisMonth) {
            revenueThisMonth += amount;
          }
          var lastMonth = thisMonth === 0 ? 11 : thisMonth - 1;
          var lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear;
          if (d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear) {
            revenueLastMonth += amount;
          }
        }
      });

      // ── Revenue change % ──
      var revenueChange = 0;
      if (revenueLastMonth > 0) {
        revenueChange = Math.round(((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100);
      }

      // ── Count enrollments ──
      var enrollments = DB.getAll(SHEET_NAMES.ENROLLMENTS);
      var activeEnrollments = enrollments.data.filter(function(e) { return e.status === 'ACTIVE'; }).length;

      // ── Pending registrations ──
      var registrations = DB.getAll(SHEET_NAMES.REGISTRATIONS);
      var pendingRegistrations = registrations.data.filter(function(r) {
        return r.status === 'PENDING';
      }).length;

      // ── Pending fees (unpaid / partial) ──
      var pendingFees = registrations.data.filter(function(r) {
        return r.payment_status === 'UNPAID' || r.payment_status === 'PARTIAL';
      }).length;

      // ── Makeup credits available ──
      var makeupCredits = DB.getAll(SHEET_NAMES.MAKEUP_CREDITS);
      var availableMakeups = makeupCredits.data.filter(function(m) {
        return m.credit_status === 'AVAILABLE';
      }).length;

      // ── Subjects ──
      var subjects = DB.getAll(SHEET_NAMES.SUBJECTS);
      var activeSubjects = subjects.data.filter(function(s) { return s.status === 'ACTIVE'; }).length;

      return Utils.successResponse({
        totalStudents:        totalStudents,
        activeStudents:       activeStudents,
        newStudentsThisMonth: newStudentsThisMonth,
        totalTeachers:        totalTeachers,
        activeClasses:        activeClasses,
        upcomingClasses:      upcomingClasses,
        activeEnrollments:    activeEnrollments,
        pendingRegistrations: pendingRegistrations,
        pendingFees:          pendingFees,
        availableMakeups:     availableMakeups,
        activeSubjects:       activeSubjects,
        revenueThisMonth:     revenueThisMonth,
        revenueLastMonth:     revenueLastMonth,
        revenueTotalYear:     revenueTotalYear,
        revenueChange:        revenueChange
      });

    } catch (e) {
      Logger.log('DashboardController.getStats Error: ' + e.toString());
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * getRevenueChart — Monthly revenue data for chart (last 6 months)
   */
  function getRevenueChart(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var payments = DB.getAll(SHEET_NAMES.PAYMENTS);
      var now = new Date();
      var monthLabels = [];
      var monthData = [];

      for (var i = 5; i >= 0; i--) {
        var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        var month = d.getMonth();
        var year = d.getFullYear();

        var monthNames = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
        monthLabels.push(monthNames[month] + '/' + year);

        var total = 0;
        payments.data.forEach(function(p) {
          if (p.status !== 'COMPLETED' || !p.payment_date) return;
          var pd = new Date(p.payment_date);
          if (pd.getMonth() === month && pd.getFullYear() === year) {
            total += parseFloat(p.amount) || 0;
          }
        });
        monthData.push(total);
      }

      return Utils.successResponse({
        labels: monthLabels,
        data:   monthData
      });

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * getStudentsBySubject — Students count per subject for chart
   */
  function getStudentsBySubject(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var subjects = DB.getAll(SHEET_NAMES.SUBJECTS);
      var enrollments = DB.getAll(SHEET_NAMES.ENROLLMENTS);
      var classes = DB.getAll(SHEET_NAMES.CLASSES);

      // Build class → subject map
      var classSubjectMap = {};
      classes.data.forEach(function(c) {
        classSubjectMap[c.id] = c.subject_id;
      });

      // Count enrollments per subject
      var subjectCounts = {};
      enrollments.data.forEach(function(e) {
        if (e.status !== 'ACTIVE') return;
        var subId = classSubjectMap[e.class_id];
        if (subId) {
          subjectCounts[subId] = (subjectCounts[subId] || 0) + 1;
        }
      });

      var labels = [];
      var data = [];
      var colors = [];

      subjects.data.forEach(function(s) {
        if (s.status !== 'ACTIVE') return;
        labels.push(s.name);
        data.push(subjectCounts[s.id] || 0);
        colors.push(s.color || '#6366F1');
      });

      return Utils.successResponse({
        labels: labels,
        data:   data,
        colors: colors
      });

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * getRecentActivities — Last 10 activities
   */
  function getRecentActivities(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var result = DB.getAll(SHEET_NAMES.ACTIVITY_LOG, {
        sortBy: 'timestamp',
        sortDir: 'desc',
        page: 1,
        limit: 10
      });

      return Utils.successResponse(result.data);

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  /**
   * getTodaySessions — Classes happening today
   */
  function getTodaySessions(params) {
    try {
      Auth.requirePermission(['ADMIN', 'MANAGER', 'STAFF']);

      var today = Utils.formatDate(new Date(), 'yyyy-MM-dd');
      var sessions = DB.getAll(SHEET_NAMES.CLASS_SESSIONS);
      var classes = DB.getAll(SHEET_NAMES.CLASSES);
      var teachers = DB.getAll(SHEET_NAMES.TEACHERS);
      var rooms = DB.getAll(SHEET_NAMES.ROOMS);

      // Build lookup maps
      var classMap = {};
      classes.data.forEach(function(c) { classMap[c.id] = c; });
      var teacherMap = {};
      teachers.data.forEach(function(t) { teacherMap[t.id] = t; });
      var roomMap = {};
      rooms.data.forEach(function(r) { roomMap[r.id] = r; });

      var todaySessions = sessions.data.filter(function(s) {
        if (!s.date) return false;
        var sessionDate = Utils.formatDate(s.date, 'yyyy-MM-dd');
        return sessionDate === today && s.status !== 'CANCELLED';
      }).map(function(s) {
        var cls = classMap[s.class_id] || {};
        var teacher = teacherMap[s.teacher_id || cls.teacher_id] || {};
        var room = roomMap[s.room_id || cls.room_id] || {};
        return {
          id:         s.id,
          className:  cls.name || '',
          teacherName:teacher.name || '',
          roomName:   room.name || '',
          startTime:  s.start_time || '',
          endTime:    s.end_time || '',
          sessionNo:  s.session_no || '',
          topic:      s.topic || '',
          status:     s.status
        };
      }).sort(function(a, b) {
        return (a.startTime || '').localeCompare(b.startTime || '');
      });

      return Utils.successResponse(todaySessions);

    } catch (e) {
      return Utils.errorResponse(e.message);
    }
  }

  // ─── PUBLIC API ─────────────────────────────────────────────

  return {
    getStats:             getStats,
    getRevenueChart:      getRevenueChart,
    getStudentsBySubject: getStudentsBySubject,
    getRecentActivities:  getRecentActivities,
    getTodaySessions:     getTodaySessions
  };

})();
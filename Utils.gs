/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Utilities
 *  File: Utils.gs
 *  Description: UUID, date format, validation, number format, etc
 * ═══════════════════════════════════════════════════════════════
 */

var Utils = (function() {

  // ─── UUID GENERATOR ─────────────────────────────────────────

  function generateUUID() {
    return Utilities.getUuid();
  }

  // ─── DATE FORMATTING ───────────────────────────────────────

  function formatDate(date, format) {
    if (!date) return '';
    if (typeof date === 'string') date = new Date(date);
    if (isNaN(date.getTime())) return '';
    format = format || SYSTEM_DEFAULTS.DATE_FORMAT;
    return Utilities.formatDate(date, SYSTEM_DEFAULTS.TIMEZONE, format);
  }

  function formatDateTime(date) {
    return formatDate(date, SYSTEM_DEFAULTS.DATETIME_FORMAT);
  }

  function formatTime(date) {
    return formatDate(date, SYSTEM_DEFAULTS.TIME_FORMAT);
  }

  function now() {
    return new Date();
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function toDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value;
    var d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function addDays(date, days) {
    var result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  // ─── NUMBER FORMATTING ─────────────────────────────────────

  function formatCurrency(amount) {
    if (amount === null || amount === undefined || amount === '') return '0 ₫';
    var num = parseFloat(amount);
    if (isNaN(num)) return '0 ₫';
    return num.toLocaleString('vi-VN') + ' ₫';
  }

  function formatNumber(num) {
    if (num === null || num === undefined) return '0';
    return parseFloat(num).toLocaleString('vi-VN');
  }

  // ─── NUMBER TO WORDS (Vietnamese) ──────────────────────────

  function numberToWords(amount) {
    if (!amount || amount === 0) return 'Không đồng';

    var ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    var teens = ['mười', 'mười một', 'mười hai', 'mười ba', 'mười bốn', 'mười lăm', 'mười sáu', 'mười bảy', 'mười tám', 'mười chín'];

    function readGroup(n) {
      var result = '';
      var hundred = Math.floor(n / 100);
      var remainder = n % 100;
      var ten = Math.floor(remainder / 10);
      var unit = remainder % 10;

      if (hundred > 0) {
        result += ones[hundred] + ' trăm ';
        if (ten === 0 && unit > 0) result += 'lẻ ';
      }
      if (ten > 1) {
        result += ones[ten] + ' mươi ';
        if (unit === 1) result += 'mốt ';
        else if (unit === 5) result += 'lăm ';
        else if (unit > 0) result += ones[unit] + ' ';
      } else if (ten === 1) {
        result += teens[unit] + ' ';
      } else if (unit > 0) {
        result += ones[unit] + ' ';
      }
      return result.trim();
    }

    var num = Math.abs(Math.floor(amount));
    if (num === 0) return 'Không đồng';

    var groups = [];
    while (num > 0) {
      groups.push(num % 1000);
      num = Math.floor(num / 1000);
    }

    var units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
    var result = '';

    for (var i = groups.length - 1; i >= 0; i--) {
      if (groups[i] > 0) {
        result += readGroup(groups[i]) + ' ' + units[i] + ' ';
      }
    }

    result = result.trim();
    result = result.charAt(0).toUpperCase() + result.slice(1) + ' đồng';
    return result;
  }

  // ─── VALIDATION ─────────────────────────────────────────────

  function isValidEmail(email) {
    if (!email) return false;
    var regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }

  function isValidPhone(phone) {
    if (!phone) return false;
    var regex = /^(0|\+84)\d{9,10}$/;
    return regex.test(phone.replace(/[\s\-\.]/g, ''));
  }

  function isEmpty(value) {
    return value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '');
  }

  function isNotEmpty(value) {
    return !isEmpty(value);
  }

  function sanitize(str) {
    if (!str) return '';
    return str.toString().trim()
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ─── STRING HELPERS ─────────────────────────────────────────

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }

  function capitalizeWords(str) {
    if (!str) return '';
    return str.replace(/\b\w/g, function(char) {
      return char.toUpperCase();
    });
  }

  function slugify(str) {
    if (!str) return '';
    return str.toString().toLowerCase()
      .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
      .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
      .replace(/[ìíịỉĩ]/g, 'i')
      .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
      .replace(/[ùúụủũưừứựửữ]/g, 'u')
      .replace(/[ỳýỵỷỹ]/g, 'y')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // ─── AGE CALCULATOR ─────────────────────────────────────────

  function calculateAge(dateOfBirth) {
    if (!dateOfBirth) return '';
    var dob = toDate(dateOfBirth);
    if (!dob) return '';
    var today = new Date();
    var age = today.getFullYear() - dob.getFullYear();
    var monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  }

  // ─── RESPONSE BUILDER ──────────────────────────────────────

  function successResponse(data, message) {
    return {
      success: true,
      data: data || null,
      message: message || 'Thành công'
    };
  }

  function errorResponse(message, code) {
    return {
      success: false,
      data: null,
      message: message || 'Có lỗi xảy ra',
      errorCode: code || 'UNKNOWN'
    };
  }

  // ─── RETURN PUBLIC API ────────────────────────────────────

  return {
    generateUUID:    generateUUID,
    formatDate:      formatDate,
    formatDateTime:  formatDateTime,
    formatTime:      formatTime,
    now:             now,
    nowISO:          nowISO,
    toDate:          toDate,
    addDays:         addDays,
    formatCurrency:  formatCurrency,
    formatNumber:    formatNumber,
    numberToWords:   numberToWords,
    isValidEmail:    isValidEmail,
    isValidPhone:    isValidPhone,
    isEmpty:         isEmpty,
    isNotEmpty:      isNotEmpty,
    sanitize:        sanitize,
    capitalize:      capitalize,
    capitalizeWords: capitalizeWords,
    slugify:         slugify,
    calculateAge:    calculateAge,
    successResponse: successResponse,
    errorResponse:   errorResponse
  };

})();
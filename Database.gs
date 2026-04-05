/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Database Engine
 *  File: Database.gs
 *  Description: Generic CRUD operations for Google Sheets
 *  Handles: Create, Read, Update, Delete, Search, Filter
 * ═══════════════════════════════════════════════════════════════
 */

var DB = (function() {

  // ─── PRIVATE: Get all data from sheet as array of objects ──

  function _getSheetData(sheetName) {
    var cacheKey = 'data_' + sheetName;
    var cached = CacheManager.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    var sheet = getSheet_(sheetName);
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];

    var lastCol = sheet.getLastColumn();
    var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var data = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

    var result = data.map(function(row) {
      var obj = {};
      headers.forEach(function(header, index) {
        var val = row[index];
        // Convert Date objects to ISO string for JSON serialization
        if (val instanceof Date) {
          obj[header] = val.toISOString();
        } else {
          obj[header] = val;
        }
      });
      return obj;
    }).filter(function(obj) {
      // Filter out empty rows (where id is empty)
      return obj.id && obj.id !== '';
    });

    // Cache for 5 minutes
    try {
      CacheManager.set(cacheKey, JSON.stringify(result), SYSTEM_DEFAULTS.CACHE_TTL);
    } catch(e) {
      // Cache might be too large, skip
    }

    return result;
  }

  // ─── PRIVATE: Get headers of a sheet ────────────────────────

  function _getHeaders(sheetName) {
    var sheet = getSheet_(sheetName);
    var lastCol = sheet.getLastColumn();
    if (lastCol === 0) return [];
    return sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  }

  // ─── PRIVATE: Find row number by ID ────────────────────────

  function _findRowById(sheetName, id) {
    var sheet = getSheet_(sheetName);
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return -1;

    var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (ids[i][0] === id) {
        return i + 2; // +2 because row 1 is header, array is 0-based
      }
    }
    return -1;
  }

  // ─── PRIVATE: Invalidate cache for a sheet ──────────────────

  function _invalidateCache(sheetName) {
    CacheManager.remove('data_' + sheetName);
  }

  // ─── PUBLIC: Get all records ──────────────────────────────

  function getAll(sheetName, options) {
    options = options || {};
    var data = _getSheetData(sheetName);

    // Apply filters
    if (options.filters) {
      data = data.filter(function(row) {
        return Object.keys(options.filters).every(function(key) {
          var filterVal = options.filters[key];
          if (Array.isArray(filterVal)) {
            return filterVal.indexOf(row[key]) > -1;
          }
          return row[key] == filterVal;
        });
      });
    }

    // Apply search
    if (options.search && options.searchFields) {
      var searchLower = options.search.toLowerCase();
      data = data.filter(function(row) {
        return options.searchFields.some(function(field) {
          return row[field] && row[field].toString().toLowerCase().indexOf(searchLower) > -1;
        });
      });
    }

    // Sort
    if (options.sortBy) {
      var sortDir = options.sortDir === 'asc' ? 1 : -1;
      data.sort(function(a, b) {
        var valA = a[options.sortBy] || '';
        var valB = b[options.sortBy] || '';
        if (valA < valB) return -1 * sortDir;
        if (valA > valB) return 1 * sortDir;
        return 0;
      });
    }

    // Count total before pagination
    var total = data.length;

    // Pagination
    if (options.page && options.limit) {
      var offset = (options.page - 1) * options.limit;
      data = data.slice(offset, offset + options.limit);
    }

    return {
      data: data,
      total: total,
      page: options.page || 1,
      limit: options.limit || total,
      totalPages: options.limit ? Math.ceil(total / options.limit) : 1
    };
  }

  // ─── PUBLIC: Get single record by ID ──────────────────────

  function getById(sheetName, id) {
    var data = _getSheetData(sheetName);
    for (var i = 0; i < data.length; i++) {
      if (data[i].id === id) return data[i];
    }
    return null;
  }

  // ─── PUBLIC: Get records by field value ────────────────────

  function getByField(sheetName, fieldName, fieldValue) {
    var data = _getSheetData(sheetName);
    return data.filter(function(row) {
      return row[fieldName] == fieldValue;
    });
  }

  // ─── PUBLIC: Create new record ────────────────────────────

  function create(sheetName, recordData) {
    var sheet = getSheet_(sheetName);
    var headers = _getHeaders(sheetName);

    // Build row array in header order
    var row = headers.map(function(header) {
      if (recordData.hasOwnProperty(header)) {
        var val = recordData[header];
        // Convert ISO date strings back to Date objects
        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
          return new Date(val);
        }
        return val;
      }
      return '';
    });

    sheet.appendRow(row);
    _invalidateCache(sheetName);

    return recordData;
  }

  // ─── PUBLIC: Create multiple records (batch) ──────────────

  function createBatch(sheetName, recordsArray) {
    if (!recordsArray || recordsArray.length === 0) return [];

    var sheet = getSheet_(sheetName);
    var headers = _getHeaders(sheetName);

    var rows = recordsArray.map(function(record) {
      return headers.map(function(header) {
        if (record.hasOwnProperty(header)) {
          var val = record[header];
          if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
            return new Date(val);
          }
          return val;
        }
        return '';
      });
    });

    var lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, rows.length, headers.length).setValues(rows);
    _invalidateCache(sheetName);

    return recordsArray;
  }

  // ─── PUBLIC: Update record by ID ──────────────────────────

  function update(sheetName, id, updateData) {
    var sheet = getSheet_(sheetName);
    var headers = _getHeaders(sheetName);
    var rowIndex = _findRowById(sheetName, id);

    if (rowIndex === -1) {
      throw new Error('Record ID "' + id + '" không tồn tại trong ' + sheetName);
    }

    // Get current row data
    var currentRow = sheet.getRange(rowIndex, 1, 1, headers.length).getValues()[0];

    // Merge update data
    var newRow = headers.map(function(header, index) {
      if (updateData.hasOwnProperty(header)) {
        var val = updateData[header];
        if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
          return new Date(val);
        }
        return val;
      }
      return currentRow[index];
    });

    sheet.getRange(rowIndex, 1, 1, headers.length).setValues([newRow]);
    _invalidateCache(sheetName);

    // Return updated record
    var result = {};
    headers.forEach(function(header, index) {
      result[header] = newRow[index] instanceof Date ? newRow[index].toISOString() : newRow[index];
    });
    return result;
  }

  // ─── PUBLIC: Delete record by ID (hard delete) ────────────

  function remove(sheetName, id) {
    var sheet = getSheet_(sheetName);
    var rowIndex = _findRowById(sheetName, id);

    if (rowIndex === -1) {
      throw new Error('Record ID "' + id + '" không tồn tại trong ' + sheetName);
    }

    sheet.deleteRow(rowIndex);
    _invalidateCache(sheetName);
    return true;
  }

  // ─── PUBLIC: Soft delete (set status = INACTIVE) ──────────

  function softDelete(sheetName, id) {
    return update(sheetName, id, {
      status: 'INACTIVE',
      updated_at: new Date().toISOString()
    });
  }

  // ─── PUBLIC: Count records ────────────────────────────────

  function count(sheetName, filters) {
    var data = _getSheetData(sheetName);
    if (!filters) return data.length;

    return data.filter(function(row) {
      return Object.keys(filters).every(function(key) {
        return row[key] == filters[key];
      });
    }).length;
  }

  // ─── PUBLIC: Check if record exists ───────────────────────

  function exists(sheetName, fieldName, fieldValue, excludeId) {
    var data = _getSheetData(sheetName);
    return data.some(function(row) {
      if (excludeId && row.id === excludeId) return false;
      return row[fieldName] == fieldValue;
    });
  }

  // ─── PUBLIC: Get next auto-increment number ───────────────

  function getNextId(sheetName, prefix) {
    var data = _getSheetData(sheetName);
    if (data.length === 0) return prefix + '00001';

    var maxNum = 0;
    data.forEach(function(row) {
      if (row.id && row.id.indexOf(prefix) === 0) {
        var num = parseInt(row.id.replace(prefix, ''), 10);
        if (num > maxNum) maxNum = num;
      }
    });

    var nextNum = maxNum + 1;
    var padded = ('00000' + nextNum).slice(-5);
    return prefix + padded;
  }

  // ─── PUBLIC: Get config value ─────────────────────────────

  function getConfig(key) {
    var data = _getSheetData(SHEET_NAMES.CONFIG);
    for (var i = 0; i < data.length; i++) {
      if (data[i].key === key) return data[i].value;
    }
    return null;
  }

  // ─── PUBLIC: Set config value ─────────────────────────────

  function setConfig(key, value) {
    var sheet = getSheet_(SHEET_NAMES.CONFIG);
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      sheet.appendRow([key, value, '', new Date()]);
      _invalidateCache(SHEET_NAMES.CONFIG);
      return;
    }

    var keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i][0] === key) {
        sheet.getRange(i + 2, 2).setValue(value);
        sheet.getRange(i + 2, 4).setValue(new Date());
        _invalidateCache(SHEET_NAMES.CONFIG);
        return;
      }
    }

    // Key not found, create new row
    sheet.appendRow([key, value, '', new Date()]);
    _invalidateCache(SHEET_NAMES.CONFIG);
  }

  // ─── PUBLIC: Get multiple config values ───────────────────

  function getConfigs(keys) {
    var data = _getSheetData(SHEET_NAMES.CONFIG);
    var result = {};
    data.forEach(function(row) {
      if (keys.indexOf(row.key) > -1) {
        result[row.key] = row.value;
      }
    });
    return result;
  }

  // ─── PUBLIC: Get all configs as object ────────────────────

  function getAllConfigs() {
    var data = _getSheetData(SHEET_NAMES.CONFIG);
    var result = {};
    data.forEach(function(row) {
      result[row.key] = row.value;
    });
    return result;
  }

  // ─── RETURN PUBLIC API ────────────────────────────────────

  return {
    getAll:         getAll,
    getById:        getById,
    getByField:     getByField,
    create:         create,
    createBatch:    createBatch,
    update:         update,
    remove:         remove,
    softDelete:     softDelete,
    count:          count,
    exists:         exists,
    getNextId:      getNextId,
    getConfig:      getConfig,
    setConfig:      setConfig,
    getConfigs:     getConfigs,
    getAllConfigs:   getAllConfigs,
    invalidateCache: _invalidateCache
  };

})();
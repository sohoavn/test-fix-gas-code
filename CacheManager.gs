/**
 * ═══════════════════════════════════════════════════════════════
 *  SKILLUP MANAGEMENT SYSTEM — Cache Manager
 *  File: CacheManager.gs
 *  Description: CacheService wrapper for performance optimization
 * ═══════════════════════════════════════════════════════════════
 */

var CacheManager = (function() {

  var CACHE_PREFIX = 'SKU_';

  function _getCache() {
    return CacheService.getScriptCache();
  }

  function get(key) {
    try {
      return _getCache().get(CACHE_PREFIX + key);
    } catch (e) {
      return null;
    }
  }

  function set(key, value, ttl) {
    try {
      ttl = ttl || SYSTEM_DEFAULTS.CACHE_TTL;
      _getCache().put(CACHE_PREFIX + key, value, ttl);
    } catch (e) {
      // Cache value too large or other error — skip silently
      Logger.log('Cache set failed for key: ' + key + ' — ' + e.message);
    }
  }

  function remove(key) {
    try {
      _getCache().remove(CACHE_PREFIX + key);
    } catch (e) {
      // Ignore
    }
  }

  function removeAll(keys) {
    try {
      var prefixedKeys = keys.map(function(k) { return CACHE_PREFIX + k; });
      _getCache().removeAll(prefixedKeys);
    } catch (e) {
      // Ignore
    }
  }

  function clearAll() {
    try {
      // Clear all known sheet caches
      var sheetKeys = Object.keys(SHEET_NAMES).map(function(k) {
        return 'data_' + SHEET_NAMES[k];
      });
      removeAll(sheetKeys);
    } catch (e) {
      // Ignore
    }
  }

  return {
    get:       get,
    set:       set,
    remove:    remove,
    removeAll: removeAll,
    clearAll:  clearAll
  };

})();
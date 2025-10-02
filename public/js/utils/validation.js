/**
 * バリデーション・データ処理ユーティリティ
 */

export const validation = {
  // CSV文字列のパース
  parseCsv(input) {
    return (input || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  },

  // 空配列のチェック
  isEmptyArray(arr) {
    return !Array.isArray(arr) || arr.length === 0;
  },

  // オブジェクトの存在チェック
  hasProperty(obj, path) {
    if (!obj || typeof obj !== 'object') return false;
    
    const keys = path.split('.');
    let current = obj;
    
    for (const key of keys) {
      if (current === null || current === undefined || !(key in current)) {
        return false;
      }
      current = current[key];
    }
    
    return true;
  },

  // 安全な値の取得
  getSafeValue(obj, path, defaultValue = null) {
    if (!this.hasProperty(obj, path)) return defaultValue;
    
    const keys = path.split('.');
    let current = obj;
    
    for (const key of keys) {
      current = current[key];
    }
    
    return current !== null && current !== undefined ? current : defaultValue;
  },

  // 配列の安全な処理
  safeArrayReduce(arr, reducer, initialValue) {
    if (this.isEmptyArray(arr)) {
      return initialValue;
    }
    
    try {
      return arr.reduce(reducer, initialValue);
    } catch (error) {
      console.warn('Array reduce failed:', error);
      return initialValue;
    }
  },

  // 文字列の検証
  isValidString(str) {
    return typeof str === 'string' && str.trim().length > 0;
  },

  // 数値の検証
  isValidNumber(num) {
    return typeof num === 'number' && !isNaN(num) && isFinite(num);
  },

  // オブジェクトの検証
  isValidObject(obj) {
    return obj !== null && typeof obj === 'object' && !Array.isArray(obj);
  },

  // 配列の検証
  isValidArray(arr) {
    return Array.isArray(arr) && arr.length > 0;
  },

  // 性別の検証
  isValidGender(gender) {
    return ['male', 'female'].includes(gender);
  },

  // 予算の検証
  isValidBudget(budget) {
    return ['low', 'mid', 'high'].includes(budget);
  },

  // ユーザープロファイルの検証
  validateUserProfile(profile) {
    if (!this.isValidObject(profile)) {
      return { valid: false, error: 'Profile is not a valid object' };
    }

    if (!this.isValidGender(profile.gender)) {
      return { valid: false, error: 'Invalid gender' };
    }

    if (!this.isValidArray(profile.styles)) {
      return { valid: false, error: 'Styles must be a non-empty array' };
    }

    return { valid: true };
  }
};

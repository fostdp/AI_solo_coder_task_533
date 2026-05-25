class DataSanitizer {
  constructor(options = {}) {
    this.options = {
      defaultNumber: 0,
      defaultString: '',
      defaultBoolean: false,
      recursive: true,
      logWarnings: false,
      ...options
    };
  }

  isInvalidNumber(value) {
    return typeof value === 'number' && (!isFinite(value) || isNaN(value));
  }

  sanitizeValue(value, key = '') {
    if (value === null || value === undefined) {
      if (this.options.logWarnings) {
        console.warn(`[Sanitizer] 发现 null/undefined 值: ${key}`);
      }
      return this.options.defaultNumber;
    }

    if (typeof value === 'number') {
      if (this.isInvalidNumber(value)) {
        if (this.options.logWarnings) {
          console.warn(`[Sanitizer] 发现无效数值: ${key} = ${value}`);
        }
        return this.options.defaultNumber;
      }
      return value;
    }

    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'boolean') {
      return value;
    }

    if (Array.isArray(value)) {
      return value.map((item, index) => this.sanitizeValue(item, `${key}[${index}]`));
    }

    if (typeof value === 'object') {
      return this.sanitizeObject(value, key);
    }

    return value;
  }

  sanitizeObject(obj, parentKey = '') {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const result = Array.isArray(obj) ? [] : {};

    for (const [key, value] of Object.entries(obj)) {
      const fullKey = parentKey ? `${parentKey}.${key}` : key;
      
      if (value === null || value === undefined) {
        if (this.options.logWarnings) {
          console.warn(`[Sanitizer] 发现 null/undefined 值: ${fullKey}`);
        }
        result[key] = this.options.defaultNumber;
      } else if (this.isInvalidNumber(value)) {
        if (this.options.logWarnings) {
          console.warn(`[Sanitizer] 发现无效数值: ${fullKey} = ${value}`);
        }
        result[key] = this.options.defaultNumber;
      } else if (typeof value === 'object' && this.options.recursive) {
        result[key] = this.sanitizeObject(value, fullKey);
      } else {
        result[key] = value;
      }
    }

    return result;
  }

  hasInvalidData(obj) {
    if (!obj || typeof obj !== 'object') {
      return false;
    }

    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) {
        return { invalid: true, key, reason: 'null/undefined' };
      }
      if (this.isInvalidNumber(value)) {
        return { invalid: true, key, reason: 'NaN/Infinity' };
      }
      if (typeof value === 'object') {
        const nestedCheck = this.hasInvalidData(value);
        if (nestedCheck.invalid) {
          return { ...nestedCheck, key: `${key}.${nestedCheck.key}` };
        }
      }
    }

    return { invalid: false };
  }

  static createMiddleware(options = {}) {
    const sanitizer = new DataSanitizer(options);
    
    return (req, res, next) => {
      const originalJson = res.json;
      
      res.json = function(data) {
        const sanitizedData = sanitizer.sanitizeValue(data);
        return originalJson.call(this, sanitizedData);
      };

      if (req.body && Object.keys(req.body).length > 0) {
        req.body = sanitizer.sanitizeValue(req.body);
      }

      next();
    };
  }
}

function sanitizeNumber(value, defaultValue = 0) {
  if (typeof value !== 'number') {
    return defaultValue;
  }
  if (!isFinite(value) || isNaN(value)) {
    return defaultValue;
  }
  return value;
}

function sanitizeString(value, defaultValue = '') {
  if (typeof value !== 'string') {
    return defaultValue;
  }
  return value;
}

function safeJsonStringify(obj, space = 0) {
  const replacer = (key, value) => {
    if (typeof value === 'number') {
      if (!isFinite(value) || isNaN(value)) {
        return 0;
      }
    }
    if (value === null || value === undefined) {
      return 0;
    }
    return value;
  };

  return JSON.stringify(obj, replacer, space);
}

module.exports = {
  DataSanitizer,
  sanitizeNumber,
  sanitizeString,
  safeJsonStringify,
  sanitizeMiddleware: DataSanitizer.createMiddleware
};

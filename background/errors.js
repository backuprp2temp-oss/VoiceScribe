const ERROR_CATEGORIES = {
  API_KEY: 'API_KEY',
  NETWORK: 'NETWORK',
  RATE_LIMIT: 'RATE_LIMIT',
  AUDIO: 'AUDIO',
  INPUT: 'INPUT',
  PERMISSION: 'PERMISSION',
  UNKNOWN: 'UNKNOWN'
};

const ERROR_MESSAGES = {
  [ERROR_CATEGORIES.API_KEY]: {
    NOT_CONFIGURED: 'API key not configured. Please add your Groq API key in settings.',
    INVALID: 'Invalid API key. Please check your API key in settings.',
    EXPIRED: 'API key has expired. Please generate a new key at console.groq.com'
  },
  [ERROR_CATEGORIES.NETWORK]: {
    OFFLINE: 'You appear to be offline. Check your internet connection.',
    TIMEOUT: 'Request timed out. Please try again.',
    SERVER_UNAVAILABLE: 'Groq servers are unavailable. Please try again later.'
  },
  [ERROR_CATEGORIES.RATE_LIMIT]: {
    EXCEEDED: 'Rate limit exceeded. Please wait a moment.',
    RETRY_AFTER: 'Rate limit exceeded. Please try again in {seconds} seconds.'
  },
  [ERROR_CATEGORIES.AUDIO]: {
    NO_MICROPHONE: 'No microphone found on this device.',
    PERMISSION_DENIED: 'Microphone permission denied. Enable it in browser settings.',
    IN_USE: 'Microphone is in use by another application.',
    NOT_SUPPORTED: 'Audio recording not supported in this browser.'
  },
  [ERROR_CATEGORIES.INPUT]: {
    NO_FOCUS: 'No text input found. Click on a text field first.',
    READ_ONLY: 'This input is read-only.',
    MAX_LENGTH: 'Maximum character limit reached.'
  },
  [ERROR_CATEGORIES.PERMISSION]: {
    DENIED: 'Permission denied. Please allow access in browser settings.',
    PROMPT: 'Please allow microphone access when prompted.'
  },
  [ERROR_CATEGORIES.UNKNOWN]: {
    DEFAULT: 'An error occurred. Please try again.'
  }
};

class ErrorHandler {
  constructor() {
    this.errors = [];
    this.maxErrors = 10;
    this.retryQueue = [];
    this.listeners = [];
    this.lastError = null;
    this.offline = false;
  }

  categorizeError(error) {
    const message = error.message || '';
    
    if (message.includes('API key') || message.includes('unauthorized') || message.includes('401')) {
      return { category: ERROR_CATEGORIES.API_KEY, type: 'INVALID' };
    }
    
    if (message.includes('rate limit') || message.includes('429')) {
      return { category: ERROR_CATEGORIES.RATE_LIMIT, type: 'EXCEEDED' };
    }
    
    if (message.includes('network') || message.includes('fetch') || message.includes('Failed to fetch')) {
      return { category: ERROR_CATEGORIES.NETWORK, type: 'OFFLINE' };
    }
    
    if (message.includes('timeout') || message.includes('TIMEOUT')) {
      return { category: ERROR_CATEGORIES.NETWORK, type: 'TIMEOUT' };
    }
    
    if (message.includes('500') || message.includes('502') || message.includes('503') || message.includes('server')) {
      return { category: ERROR_CATEGORIES.NETWORK, type: 'SERVER_UNAVAILABLE' };
    }
    
    if (message.includes('NotAllowedError') || message.includes('PermissionDeniedError') || message.includes('permission')) {
      return { category: ERROR_CATEGORIES.PERMISSION, type: 'DENIED' };
    }
    
    if (message.includes('NotFoundError') || message.includes('no microphone')) {
      return { category: ERROR_CATEGORIES.AUDIO, type: 'NO_MICROPHONE' };
    }
    
    if (message.includes('NotReadableError') || message.includes('in use')) {
      return { category: ERROR_CATEGORIES.AUDIO, type: 'IN_USE' };
    }
    
    if (message.includes('not supported')) {
      return { category: ERROR_CATEGORIES.AUDIO, type: 'NOT_SUPPORTED' };
    }
    
    if (message.includes('no active text input') || message.includes('no input')) {
      return { category: ERROR_CATEGORIES.INPUT, type: 'NO_FOCUS' };
    }
    
    return { category: ERROR_CATEGORIES.UNKNOWN, type: 'DEFAULT' };
  }

  getMessage(category, type = null) {
    const categoryMessages = ERROR_MESSAGES[category];
    if (!categoryMessages) {
      return ERROR_MESSAGES[ERROR_CATEGORIES.UNKNOWN].DEFAULT;
    }
    
    return categoryMessages[type] || categoryMessages.DEFAULT || categoryMessages[Object.keys(categoryMessages)[0]];
  }

  formatMessage(category, type, params = {}) {
    let message = this.getMessage(category, type);
    
    for (const [key, value] of Object.entries(params)) {
      message = message.replace(`{${key}}`, value);
    }
    
    return message;
  }

  handleError(error, context = {}) {
    const { category, type } = this.categorizeError(error);
    const message = this.formatMessage(category, type, context);
    
    const errorRecord = {
      message,
      category,
      type,
      timestamp: Date.now(),
      context,
      code: error.code || null
    };
    
    this.errors.unshift(errorRecord);
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }
    
    this.lastError = errorRecord;
    
    this.notifyListeners(errorRecord);
    
    if (category === ERROR_CATEGORIES.NETWORK) {
      this.checkConnectivity();
    }
    
    return errorRecord;
  }

  getLastError() {
    return this.lastError;
  }

  getErrors(category = null) {
    if (!category) {
      return [...this.errors];
    }
    return this.errors.filter(e => e.category === category);
  }

  clearErrors() {
    this.errors = [];
    this.lastError = null;
  }

  addListener(callback) {
    this.listeners.push(callback);
  }

  removeListener(callback) {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  notifyListeners(errorRecord) {
    for (const listener of this.listeners) {
      try {
        listener(errorRecord);
      } catch (e) {
        console.error('Error in error listener:', e);
      }
    }
  }

  async checkConnectivity() {
    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        method: 'HEAD',
        cache: 'no-cache'
      });
      this.offline = !response.ok;
    } catch (error) {
      this.offline = true;
    }
    return !this.offline;
  }

  isOnline() {
    return navigator.onLine !== false && !this.offline;
  }

  queueForRetry(task, maxRetries = 3) {
    this.retryQueue.push({
      task,
      retries: 0,
      maxRetries,
      timestamp: Date.now()
    });
  }

  async processRetryQueue() {
    if (this.retryQueue.length === 0) return;
    
    if (!this.isOnline()) return;
    
    const item = this.retryQueue[0];
    
    try {
      await item.task();
      this.retryQueue.shift();
    } catch (error) {
      item.retries++;
      if (item.retries >= item.maxRetries) {
        this.retryQueue.shift();
        this.handleError(error, { context: 'retry' });
      } else {
        const delay = Math.pow(2, item.retries) * 1000;
        setTimeout(() => this.processRetryQueue(), delay);
      }
    }
  }

  getErrorInstructions(category) {
    const instructions = {
      [ERROR_CATEGORIES.API_KEY]: [
        'Click the settings gear icon',
        'Enter your Groq API key',
        'Click "Test Connection" to verify',
        'Click "Save" to apply'
      ],
      [ERROR_CATEGORIES.NETWORK]: [
        'Check your internet connection',
        'Try refreshing the page',
        'Try again in a few moments'
      ],
      [ERROR_CATEGORIES.RATE_LIMIT]: [
        'Wait a few seconds',
        'Try again when the counter resets'
      ],
      [ERROR_CATEGORIES.AUDIO]: [
        'Connect a microphone',
        'Check system permissions',
        'Refresh the page'
      ],
      [ERROR_CATEGORIES.INPUT]: [
        'Click on a text input field',
        'Try a different browser field'
      ],
      [ERROR_CATEGORIES.PERMISSION]: [
        'Click the lock icon in address bar',
        'Allow microphone access',
        'Refresh the page'
      ]
    };
    
    return instructions[category] || instructions[ERROR_CATEGORIES.UNKNOWN];
  }
}

const errorHandler = new ErrorHandler();

module.exports = {
  ErrorHandler,
  errorHandler,
  ERROR_CATEGORIES,
  ERROR_MESSAGES
};
const VALIDATION_TESTS = {
  async testManifest() {
    const result = { name: 'Manifest Validation', passed: true, errors: [] };
    try {
      const response = await fetch('manifest.json');
      if (!response.ok) {
        result.passed = false;
        result.errors.push('manifest.json not found');
      }
    } catch (e) {
      result.passed = false;
      result.errors.push(e.message);
    }
    return result;
  },

  async testStorage() {
    const result = { name: 'Storage API', passed: true, errors: [] };
    try {
      await chrome.storage.sync.set({ test: 'value' });
      const { test } = await chrome.storage.sync.get('test');
      if (test !== 'value') {
        result.passed = false;
        result.errors.push('Storage write/read failed');
      }
      await chrome.storage.sync.remove('test');
    } catch (e) {
      result.passed = false;
      result.errors.push(e.message);
    }
    return result;
  },

  async testPermissions() {
    const result = { name: 'Permissions', passed: true, errors: [] };
    try {
      const hasMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      if (!hasMedia) {
        result.errors.push('MediaRecorder API not available');
      }
      const hasStorage = !!chrome.storage;
      if (!hasStorage) {
        result.passed = false;
        result.errors.push('Storage API not available');
      }
    } catch (e) {
      result.passed = false;
      result.errors.push(e.message);
    }
    return result;
  },

  testMessagePassing() {
    const result = { name: 'Message Passing', passed: true, errors: [] };
    try {
      if (!chrome.runtime.sendMessage) {
        result.passed = false;
        result.errors.push('Runtime messaging not available');
      }
    } catch (e) {
      result.passed = false;
      result.errors.push(e.message);
    }
    return result;
  },

  async runAll() {
    const results = [];
    
    results.push(this.testManifest());
    results.push(this.testStorage());
    results.push(this.testPermissions());
    results.push(this.testMessagePassing());
    
    const passed = results.filter(r => r.passed).length;
    const total = results.length;
    
    return {
      total,
      passed,
      failed: total - passed,
      results
    };
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VALIDATION_TESTS;
}
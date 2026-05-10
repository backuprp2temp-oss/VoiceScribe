const API_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';

const API_ERRORS = {
  INVALID_API_KEY: 'Invalid API key. Please check your Groq API key.',
  RATE_LIMITED: 'Rate limit exceeded. Please wait a moment and try again.',
  NETWORK_ERROR: 'Network error. Check your internet connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  TIMEOUT: 'Request timed out. Please try again.',
  NO_AUDIO: 'No audio recorded. Please try again.',
  UNKNOWN: 'An unknown error occurred.'
};

const VALID_MODELS = ['whisper-large-v3', 'whisper-large-v3-turbo'];

class GroqApiClient {
  constructor() {
    this.timeout = 30000;
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  async transcribe(audioBlob, options = {}) {
    const { apiKey, model, language } = options;

    if (!apiKey) {
      throw new Error(API_ERRORS.INVALID_API_KEY);
    }

    if (!audioBlob || audioBlob.size === 0) {
      throw new Error(API_ERRORS.NO_AUDIO);
    }

    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.webm');
    formData.append('model', model || 'whisper-large-v3');

    if (language && language !== 'auto') {
      formData.append('language', language);
    }

    return await this.makeRequest(formData, apiKey);
  }

  async makeRequest(formData, apiKey, retryCount = 0) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json'
        },
        body: formData,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.status === 429) {
        return await this.handleRateLimit(formData, apiKey, retryCount);
      }

      if (response.status === 401) {
        throw new Error(API_ERRORS.INVALID_API_KEY);
      }

      if (response.status >= 500) {
        return await this.handleServerError(formData, apiKey, retryCount);
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || API_ERRORS.UNKNOWN);
      }

      return data.text || '';
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new Error(API_ERRORS.TIMEOUT);
      }

      if (retryCount < this.maxRetries) {
        const delay = this.retryDelay * Math.pow(2, retryCount);
        await this.sleep(delay);
        return await this.makeRequest(formData, apiKey, retryCount + 1);
      }

      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        throw new Error(API_ERRORS.NETWORK_ERROR);
      }

      throw error;
    }
  }

  async handleRateLimit(formData, apiKey, retryCount) {
    if (retryCount >= this.maxRetries) {
      throw new Error(API_ERRORS.RATE_LIMITED);
    }

    await this.sleep(this.retryDelay * Math.pow(2, retryCount));
    return await this.makeRequest(formData, apiKey, retryCount + 1);
  }

  async handleServerError(formData, apiKey, retryCount) {
    if (retryCount >= this.maxRetries) {
      throw new Error(API_ERRORS.SERVER_ERROR);
    }

    const delay = this.retryDelay * Math.pow(2, retryCount) * 2;
    await this.sleep(delay);
    return await this.makeRequest(formData, apiKey, retryCount + 1);
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testConnection(apiKey) {
    if (!apiKey) {
      return { success: false, error: API_ERRORS.INVALID_API_KEY };
    }

    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const whisperModels = data.data?.filter(m => m.id.startsWith('whisper')) || [];
        return { success: true, models: whisperModels };
      }

      if (response.status === 401) {
        return { success: false, error: API_ERRORS.INVALID_API_KEY };
      }

      return { success: false, error: API_ERRORS.UNKNOWN };
    } catch (error) {
      return { success: false, error: API_ERRORS.NETWORK_ERROR };
    }
  }

  async getAvailableModels(apiKey) {
    if (!apiKey) {
      return [];
    }

    try {
      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        return VALID_MODELS;
      }

      const data = await response.json();
      return data.data?.map(m => m.id).filter(id => id.startsWith('whisper')) || VALID_MODELS;
    } catch (error) {
      return VALID_MODELS;
    }
  }
}

const apiClient = new GroqApiClient();

module.exports = {
  GroqApiClient,
  apiClient,
  API_ENDPOINT,
  API_ERRORS,
  VALID_MODELS
};
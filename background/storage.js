const DEFAULT_SETTINGS = {
  apiKey: '',
  model: 'whisper-large-v3',
  language: 'auto',
  autoInsert: true,
  punctuationMode: true,
  soundFeedback: false
};

const STORAGE_KEYS = {
  API_KEY: 'apiKey',
  MODEL: 'model',
  LANGUAGE: 'language',
  AUTO_INSERT: 'autoInsert',
  PUNCTUATION_MODE: 'punctuationMode',
  SOUND_FEEDBACK: 'soundFeedback',
  PERMISSION_GRANTED: 'permissionGranted',
  FIRST_RUN: 'firstRun'
};

const VALID_MODELS = [
  'whisper-large-v3',
  'whisper-large-v3-turbo'
];

const VALID_LANGUAGES = [
  'auto', 'en', 'es', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ko', 'ru', 'ar', 'hi', 'nl', 'sv', 'pl'
];

function validateApiKey(key) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  return trimmed.length > 0 && trimmed.startsWith('gsk_');
}

function validateModel(model) {
  return VALID_MODELS.includes(model);
}

function validateLanguage(language) {
  return VALID_LANGUAGES.includes(language);
}

async function getSetting(key) {
  try {
    const result = await chrome.storage.sync.get(key);
    return result[key];
  } catch (error) {
    console.error('Error getting setting:', key, error);
    return DEFAULT_SETTINGS[key] || null;
  }
}

async function setSetting(key, value) {
  try {
    await chrome.storage.sync.set({ [key]: value });
    return true;
  } catch (error) {
    console.error('Error setting:', key, value, error);
    return false;
  }
}

async function getAllSettings() {
  try {
    const result = await chrome.storage.sync.get(Object.keys(DEFAULT_SETTINGS));
    return { ...DEFAULT_SETTINGS, ...result };
  } catch (error) {
    console.error('Error getting all settings:', error);
    return DEFAULT_SETTINGS;
  }
}

async function saveSettings(settings) {
  console.log('saveSettings called with:', settings);
  const errors = [];
  
  if (settings.apiKey !== undefined) {
    if (!validateApiKey(settings.apiKey)) {
      console.log('API key validation failed for:', settings.apiKey);
      errors.push('Invalid API key format');
    }
  }
  
  if (settings.model !== undefined && !validateModel(settings.model)) {
    errors.push('Invalid model selection');
  }
  
  if (settings.language !== undefined && !validateLanguage(settings.language)) {
    errors.push('Invalid language selection');
  }
  
  if (errors.length > 0) {
    console.log('Validation errors:', errors);
    throw new Error(errors.join(', '));
  }
  
  const toSave = {};
  for (const [key, value] of Object.entries(settings)) {
    if (value !== undefined && DEFAULT_SETTINGS.hasOwnProperty(key)) {
      toSave[key] = value;
    }
  }
  
  console.log('About to save to storage:', toSave);
  
  try {
    await chrome.storage.sync.set(toSave);
    console.log('Settings saved to storage successfully');
    
    const verify = await chrome.storage.sync.get(Object.keys(toSave));
    console.log('Verification read:', verify);
    
    return true;
  } catch (error) {
    console.error('Error saving settings to storage:', error);
    throw error;
  }
}

async function resetSettings() {
  try {
    await chrome.storage.sync.clear();
    await chrome.storage.sync.set(DEFAULT_SETTINGS);
    return true;
  } catch (error) {
    console.error('Error resetting settings:', error);
    throw error;
  }
}

async function checkFirstRun() {
  const result = await chrome.storage.sync.get(STORAGE_KEYS.FIRST_RUN);
  return result[STORAGE_KEYS.FIRST_RUN] === undefined;
}

async function markFirstRunComplete() {
  await chrome.storage.sync.set({ [STORAGE_KEYS.FIRST_RUN]: false });
}

async function isApiKeyConfigured() {
  const apiKey = await getSetting(STORAGE_KEYS.API_KEY);
  return validateApiKey(apiKey);
}

module.exports = {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  VALID_MODELS,
  VALID_LANGUAGES,
  validateApiKey,
  validateModel,
  validateLanguage,
  getSetting,
  setSetting,
  getAllSettings,
  saveSettings,
  resetSettings,
  checkFirstRun,
  markFirstRunComplete,
  isApiKeyConfigured
};
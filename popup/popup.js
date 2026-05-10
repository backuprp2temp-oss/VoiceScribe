const MESSAGE_TYPES = {
  START_RECORDING: 'START_RECORDING',
  STOP_RECORDING: 'STOP_RECORDING',
  RECORDING_STARTED: 'RECORDING_STARTED',
  RECORDING_STOPPED: 'RECORDING_STOPPED',
  TRANSCRIPTION_COMPLETE: 'TRANSCRIPTION_COMPLETE',
  ERROR: 'ERROR',
  GET_SETTINGS: 'GET_SETTINGS',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  TEST_CONNECTION: 'TEST_CONNECTION'
};

const RECORDING_STATES = {
  IDLE: 'idle',
  RECORDING: 'recording',
  PROCESSING: 'processing',
  ERROR: 'error'
};

const STATUS = {
  READY: 'ready',
  RECORDING: 'recording',
  PROCESSING: 'processing',
  ERROR: 'error'
};

const DEFAULT_MODELS = [
  { id: 'whisper-large-v3', name: 'Whisper Large V3 (Most Accurate)' },
  { id: 'whisper-large-v3-turbo', name: 'Whisper Large V3 Turbo (Fast)' }
];

const LANGUAGES = [
  { code: 'auto', name: 'Auto-detect' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ru', name: 'Russian' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
  { code: 'pl', name: 'Polish' }
];

const DEFAULT_SETTINGS = {
  apiKey: '',
  model: 'whisper-large-v3',
  language: 'auto',
  autoInsert: true,
  punctuationMode: true
};

let isRecording = false;
let isSettingsOpen = false;
let availableModels = [...DEFAULT_MODELS];
let settings = { ...DEFAULT_SETTINGS };

let statusEl, statusDot, statusText, statusDetail, statusCard, recordBtn, settingsBtn, closeSettingsBtn, settingsPanel, settingsForm, apiKeyInput, modelSelect, languageSelect, autoInsertCheckbox, punctuationModeCheckbox, testConnectionBtn, toggleApiKeyBtn, resetSettingsBtn, apiStatusEl, modelStatusEl;

function t(key, params = {}) {
  return window.I18N ? window.I18N.t(key, params) : key;
}

function updateStatus(status, isError = false, detail = '') {
  if (!statusDot || !statusText) return;
  
  const statusMap = {
    'idle': t('ready'),
    'recording': t('recording'),
    'processing': t('processing'),
    'error': t('error')
  };
  
  statusText.textContent = statusMap[status] || status;
  statusDot.classList.remove('recording', 'processing', 'error');
  
  if (status === 'recording') {
    statusDot.classList.add('recording');
  } else if (status === 'processing') {
    statusDot.classList.add('processing');
  } else if (isError || status === 'error') {
    statusDot.classList.add('error');
  }
  
  if (statusDetail) {
    statusDetail.textContent = detail;
    statusDetail.style.display = detail ? 'block' : 'none';
  }
}

function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container') || document.body;
  const existing = container.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  
  const position = document.createElement('div');
  position.className = 'toast-container';
  position.appendChild(toast);
  document.body.appendChild(position);
  
  setTimeout(() => toast.remove(), duration);
}

function updateApiStatus() {
  if (!apiStatusEl) return;
  
  const configured = settings.apiKey ? t('configured') : t('notConfigured');
  apiStatusEl.textContent = configured;
  if (settings.apiKey) {
    apiStatusEl.classList.add('configured');
  } else {
    apiStatusEl.classList.remove('configured');
  }
}

function updateModelStatus() {
  if (!modelStatusEl) return;
  
  const model = availableModels.find(m => m.id === settings.model);
  modelStatusEl.textContent = model?.name || settings.model;
}

function populateModelSelect(models = DEFAULT_MODELS) {
  if (!modelSelect) return;
  
  const currentValue = modelSelect.value;
  modelSelect.innerHTML = '';
  
  models.forEach(model => {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = model.name || model.id;
    modelSelect.appendChild(option);
  });
  
  if (currentValue && models.some(m => m.id === currentValue)) {
    modelSelect.value = currentValue;
  }
}

function populateLanguageSelect() {
  if (!languageSelect) return;
  
  const currentValue = languageSelect.value;
  languageSelect.innerHTML = '';
  
  LANGUAGES.forEach(lang => {
    const option = document.createElement('option');
    option.value = lang.code;
    option.textContent = lang.name;
    languageSelect.appendChild(option);
  });
  
  if (currentValue && LANGUAGES.some(l => l.code === currentValue)) {
    languageSelect.value = currentValue;
  } else if (currentValue) {
    languageSelect.value = currentValue;
  }
}

async function loadSettings() {
  try {
    console.log('Loading settings...');
    const result = await chrome.storage.sync.get(['apiKey', 'model', 'language', 'autoInsert', 'punctuationMode']);
    console.log('Direct storage get result:', result);
    
    settings = {
      ...DEFAULT_SETTINGS,
      apiKey: result.apiKey || '',
      model: result.model || 'whisper-large-v3',
      language: result.language || 'auto',
      autoInsert: result.autoInsert !== undefined ? result.autoInsert : true,
      punctuationMode: result.punctuationMode !== undefined ? result.punctuationMode : true
    };
    console.log('Settings loaded:', settings);
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  
  if (apiKeyInput) apiKeyInput.value = settings.apiKey || '';
  if (modelSelect) {
    populateModelSelect(availableModels);
    modelSelect.value = settings.model || 'whisper-large-v3';
  }
  if (languageSelect) {
    populateLanguageSelect();
    languageSelect.value = settings.language || 'auto';
  }
  if (autoInsertCheckbox) autoInsertCheckbox.checked = settings.autoInsert !== false;
  if (punctuationModeCheckbox) punctuationModeCheckbox.checked = settings.punctuationMode !== false;
  
  updateApiStatus();
  updateModelStatus();
}

async function saveSettings(e) {
  if (e) e.preventDefault();
  
  const apiKey = apiKeyInput?.value.trim() || '';
  const model = modelSelect?.value || 'whisper-large-v3';
  const language = languageSelect?.value || 'auto';
  const autoInsert = autoInsertCheckbox?.checked ?? true;
  const punctuationMode = punctuationModeCheckbox?.checked ?? true;
  
  if (!apiKey) {
    showToast(t('apiKeyRequired') || 'Please enter an API key', 'error');
    return;
  }
  
  if (!apiKey.startsWith('gsk_')) {
    showToast(t('invalidApiKey') || 'Invalid API key format (should start with gsk_)', 'error');
    return;
  }

  const saveBtn = document.querySelector('#settings-form .primary-btn');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
  }
  
  try {
    await chrome.storage.sync.set({ apiKey, model, language, autoInsert, punctuationMode });
    console.log('Direct storage set successful');
    
    settings = { ...settings, apiKey, model, language, autoInsert, punctuationMode };
    showToast(t('settingsSaved') || 'Settings saved', 'success');
    updateApiStatus();
    updateModelStatus();
    
    setTimeout(async () => {
      toggleSettings();
      await loadSettings();
      initializeUI();
    }, 500);
  } catch (error) {
    console.error('Save error:', error);
    showToast(t('saveError') || 'Error saving settings', 'error');
  } finally {
    const btn = document.querySelector('#settings-form .primary-btn');
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('save');
    }
  }
}

function toggleSettings() {
  isSettingsOpen = !isSettingsOpen;
  
  if (settingsPanel) {
    if (isSettingsOpen) {
      settingsPanel.classList.remove('hidden');
    } else {
      settingsPanel.classList.add('hidden');
    }
  }
}

function showSettings() {
  if (settingsPanel) {
    settingsPanel.classList.remove('hidden');
    isSettingsOpen = true;
  }
}

function hideSettings() {
  if (settingsPanel) {
    settingsPanel.classList.add('hidden');
    isSettingsOpen = false;
  }
}

function toggleApiKeyVisibility() {
  if (!apiKeyInput) return;
  
  const isPassword = apiKeyInput.type === 'password';
  apiKeyInput.type = isPassword ? 'text' : 'password';
  
  if (toggleApiKeyBtn) {
    const svg = toggleApiKeyBtn.querySelector('svg');
    if (svg) {
      if (isPassword) {
        svg.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.12m-6.72-1.72a23.88 23.88 0 0 0-1.47-5.85M1 1l22 22"></path>';
      } else {
        svg.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>';
      }
    }
  }
}

async function testConnection() {
  const apiKey = apiKeyInput?.value.trim();
  if (!apiKey) {
    showToast('Please enter an API key first', 'error');
    return;
  }
  
  if (!apiKey.startsWith('gsk_')) {
    showToast('Invalid API key format', 'error');
    return;
  }
  
  updateStatus(STATUS.PROCESSING, false, 'Testing connection...');
  testConnectionBtn.disabled = true;
  
  let response;
  try {
    response = await chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.TEST_CONNECTION,
      apiKey: apiKey
    });
  } catch (msgError) {
    showToast('Extension error: Could not send message', 'error');
    testConnectionBtn.disabled = false;
    updateStatus(STATUS.ERROR, true, msgError.message);
    return;
  }
  
  if (!response) {
    showToast('No response from extension. Please reload extension.', 'error');
    testConnectionBtn.disabled = false;
    updateStatus(STATUS.ERROR, true, 'No response');
    return;
  }
  
    if (response?.success) {
      showToast('Connection successful', 'success');
      
      if (response.models) {
        availableModels = response.models.map(id => ({
          id,
          name: id.includes('turbo') ? `${id} (Fast)` : id
        }));
        populateModelSelect(availableModels);
      }
      
      updateStatus(STATUS.READY);
    } else {
      throw new Error(response?.error || 'Invalid API key');
    }
  } catch (error) {
    showToast(error.message || 'Connection failed', 'error');
    updateStatus(STATUS.ERROR, true, error.message);
  } finally {
    testConnectionBtn.disabled = false;
    if (!isRecording) updateStatus(STATUS.READY, false, '');
  }
}

async function resetSettings() {
  settings = { ...DEFAULT_SETTINGS };
  
  if (apiKeyInput) apiKeyInput.value = '';
  if (modelSelect) {
    modelSelect.value = settings.model;
  }
  if (languageSelect) {
    languageSelect.value = settings.language;
  }
  if (autoInsertCheckbox) autoInsertCheckbox.checked = settings.autoInsert;
  if (punctuationModeCheckbox) punctuationModeCheckbox.checked = settings.punctuationMode;
  
  updateApiStatus();
  updateModelStatus();
  showToast('Settings reset to defaults', 'success');
}

async function toggleRecording() {
  if (isRecording) {
    chrome.runtime.sendMessage({ type: MESSAGE_TYPES.STOP_RECORDING });
  } else {
    if (!settings.apiKey) {
      showToast('Please configure your API key in settings', 'error');
      toggleSettings();
      return;
    }
    chrome.runtime.sendMessage({ type: MESSAGE_TYPES.START_RECORDING });
  }
}

function handleRecordButtonState(recording) {
  if (!recordBtn) return;
  
  const btnText = recordBtn.querySelector('.btn-text');
  const micIcon = recordBtn.querySelector('.mic-icon');
  const isRecording = recording;
  
  if (isRecording) {
    recordBtn.classList.add('recording');
    recordBtn.setAttribute('aria-pressed', 'true');
    if (btnText) btnText.textContent = 'Stop Recording';
    if (micIcon) {
      micIcon.innerHTML = '<rect x="6" y="2" width="12" height="14" rx="2" ry="2"></rect><line x1="12" y1="8" x2="12" y2="8"></line>';
    }
  } else {
    recordBtn.classList.remove('recording');
    recordBtn.setAttribute('aria-pressed', 'false');
    if (btnText) btnText.textContent = 'Start Recording';
    if (micIcon) {
      micIcon.innerHTML = '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line>';
    }
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  statusEl = document.getElementById('status');
  statusDot = statusEl?.querySelector('.status-dot');
  statusText = statusEl?.querySelector('.status-text');
  statusDetail = document.getElementById('status-detail');
  statusCard = document.getElementById('status-card');
  recordBtn = document.getElementById('record-btn');
  settingsBtn = document.getElementById('settings-btn');
  closeSettingsBtn = document.getElementById('close-settings');
  settingsPanel = document.getElementById('settings-panel');
  settingsForm = document.getElementById('settings-form');
  apiKeyInput = document.getElementById('api-key');
  modelSelect = document.getElementById('model');
  languageSelect = document.getElementById('language');
  autoInsertCheckbox = document.getElementById('auto-insert');
  punctuationModeCheckbox = document.getElementById('punctuation-mode');
  testConnectionBtn = document.getElementById('test-connection-btn');
  toggleApiKeyBtn = document.getElementById('toggle-api-key');
  resetSettingsBtn = document.getElementById('reset-settings');
  apiStatusEl = document.getElementById('api-status');
  modelStatusEl = document.getElementById('model-status');

  if (settingsPanel) settingsPanel.classList.add('hidden');

  const firstFocusable = document.querySelector('button, input, select');
  if (firstFocusable) {
    firstFocusable.focus();
  }

  if (recordBtn) {
    recordBtn.addEventListener('click', toggleRecording);
    recordBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleRecording();
      }
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', showSettings);
  }

  if (closeSettingsBtn) {
    closeSettingsBtn.addEventListener('click', hideSettings);
    closeSettingsBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        hideSettings();
      }
    });
  }

  if (settingsForm) settingsForm.addEventListener('submit', saveSettings);
  if (testConnectionBtn) testConnectionBtn.addEventListener('click', testConnection);
  if (toggleApiKeyBtn) toggleApiKeyBtn.addEventListener('click', toggleApiKeyVisibility);
  if (resetSettingsBtn) resetSettingsBtn.addEventListener('click', resetSettings);

  await loadSettings();
  initializeUI();
});

chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case MESSAGE_TYPES.RECORDING_STARTED:
      isRecording = true;
      handleRecordButtonState(true);
      updateStatus(STATUS.RECORDING);
      break;
      
    case MESSAGE_TYPES.RECORDING_STOPPED:
      isRecording = false;
      handleRecordButtonState(false);
      updateStatus(STATUS.PROCESSING, false, 'Processing transcription...');
      break;
      
    case MESSAGE_TYPES.TRANSCRIPTION_COMPLETE:
      isRecording = false;
      handleRecordButtonState(false);
      updateStatus(STATUS.READY);
      if (message.text) {
        showToast(`Transcribed: ${message.text.substring(0, 50)}${message.text.length > 50 ? '...' : ''}`, 'success');
      }
      break;
      
    case MESSAGE_TYPES.ERROR:
      isRecording = false;
      handleRecordButtonState(false);
      updateStatus(STATUS.ERROR, true, message.message);
      showToast(message.message, 'error');
      setTimeout(() => updateStatus(STATUS.READY, false, ''), 3000);
      break;
      
    case 'STATUS_UPDATE':
      const state = message.state;
      const isError = state === RECORDING_STATES.ERROR;
      const statusMap = {
        [RECORDING_STATES.IDLE]: STATUS.READY,
        [RECORDING_STATES.RECORDING]: STATUS.RECORDING,
        [RECORDING_STATES.PROCESSING]: STATUS.PROCESSING,
        [RECORDING_STATES.ERROR]: message.message || STATUS.ERROR
      };
      updateStatus(statusMap[state] || state, isError, message.message || '');
      break;
  }
});

populateLanguageSelect();

function initializeUI() {
  const statusTextEl = document.getElementById('status-text');
  if (statusTextEl) statusTextEl.textContent = t('ready');
  
  const btnText = document.querySelector('#record-btn .btn-text');
  if (btnText) btnText.textContent = t('startRecording');
  
  const helpTextEl = document.getElementById('help-text');
  if (helpTextEl) helpTextEl.innerHTML = `Click the microphone or press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> to start/stop recording.`;
  
  const settingsTitle = document.querySelector('.settings-header h2');
  if (settingsTitle) settingsTitle.textContent = t('settings');
  
  const saveBtn = document.querySelector('#settings-form .primary-btn');
  if (saveBtn) saveBtn.textContent = t('save');
  
  const testBtn = document.querySelector('#test-connection-btn');
  if (testBtn) testBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg> ${t('testConnection')}`;
  
  const resetBtn = document.getElementById('reset-settings');
  if (resetBtn) resetBtn.textContent = t('resetDefaults');
  
  const apiKeyLabel = document.querySelector('label[for="api-key"]');
  if (apiKeyLabel) apiKeyLabel.innerHTML = `${t('apiKey')} <span class="required">*</span>`;
  
  const modelLabel = document.querySelector('label[for="model"]');
  if (modelLabel) modelLabel.textContent = t('model');
  
  const languageLabel = document.querySelector('label[for="language"]');
  if (languageLabel) languageLabel.textContent = t('language');
  
  const autoInsertLabel = document.querySelector('#auto-insert').closest('.checkbox-label');
  if (autoInsertLabel) autoInsertLabel.childNodes[2].textContent = ` ${t('autoInsert')}`;
  
  const punctuationLabel = document.querySelector('#punctuation-mode').closest('.checkbox-label');
  if (punctuationLabel) punctuationLabel.childNodes[2].textContent = ` ${t('punctuationMode')}`;
  
  const apiStatusEl = document.getElementById('api-status');
    if (apiStatusEl) {
      apiStatusEl.textContent = settings.apiKey ? t('configured') : t('notConfigured');
      if (settings.apiKey) apiStatusEl.classList.add('configured');
    }
  }

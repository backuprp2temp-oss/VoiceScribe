const storage = require('./storage');
const messages = require('./messages');
const api = require('./api');
const errors = require('./errors');

let currentState = messages.RECORDING_STATES.IDLE;
let errorHandler = errors.errorHandler;

async function notifyPopup(state, data = {}) {
  const message = messages.createStatusMessage(state, data);
  chrome.runtime.sendMessage(message);
}

async function notifyContent(tabId, type, data = {}) {
  const message = messages.createMessage(type, data);
  if (tabId) {
    try {
      await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
      console.error('Error notifying content:', error);
    }
  }
}

async function transcribeAudio(audioBlob, tabId) {
  const settings = await storage.getAllSettings();
  
  if (!settings.apiKey || !storage.validateApiKey(settings.apiKey)) {
    const error = new Error('API key not configured. Please add your Groq API key in settings.');
    errorHandler.handleError(error, { context: 'transcription', tabId });
    throw error;
  }

  try {
    const text = await api.apiClient.transcribe(audioBlob, {
      apiKey: settings.apiKey,
      model: settings.model || 'whisper-large-v3',
      language: settings.language
    });

    return text;
  } catch (error) {
    console.error('Transcription error:', error);
    errorHandler.handleError(error, { context: 'transcription', tabId });
    throw error;
  }
}

async function handleStartRecording(message, sender) {
  currentState = messages.RECORDING_STATES.RECORDING;
  await notifyPopup(currentState);
  await notifyContent(sender.tab?.id, messages.MESSAGE_TYPES.RECORDING_STARTED);
  
  return { success: true };
}

async function handleStopRecording(message, sender) {
  if (!sender.tab) {
    return { success: false, error: 'No tab context' };
  }

  currentState = messages.RECORDING_STATES.PROCESSING;
  await notifyPopup(currentState);
  await notifyContent(sender.tab.id, messages.MESSAGE_TYPES.RECORDING_STOPPED);

  return { success: true };
}

async function handleTranscribeAudio(message, sender) {
  if (!message.audioBlob) {
    const error = new Error('No audio data');
    errorHandler.handleError(error, { context: 'transcription' });
    return { success: false, error: 'No audio data' };
  }
  
  currentState = messages.RECORDING_STATES.PROCESSING;
  await notifyPopup(currentState);

  if (!errorHandler.isOnline()) {
    const error = new Error('You appear to be offline');
    errorHandler.handleError(error, { context: 'transcription' });
    currentState = messages.RECORDING_STATES.ERROR;
    await notifyPopup(currentState, { message: 'You appear to be offline. Check your connection.' });
    return { success: false, error: 'You appear to be offline' };
  }

  try {
    const text = await transcribeAudio(message.audioBlob, sender.tab?.id);
    currentState = messages.RECORDING_STATES.IDLE;
    await notifyPopup(currentState);
    return { success: true, text };
  } catch (error) {
    const errorRecord = errorHandler.handleError(error, { context: 'transcription' });
    currentState = messages.RECORDING_STATES.ERROR;
    await notifyPopup(currentState, { message: errorRecord.message });
    return { success: false, error: errorRecord.message };
  }
}

async function handleGetSettings(message, sender) {
  console.log('handleGetSettings called');
  const settings = await storage.getAllSettings();
  console.log('Settings from storage:', settings);
  return { success: true, settings };
}

async function handleUpdateSettings(message, sender) {
  console.log('handleUpdateSettings called with:', message.settings);
  try {
    await storage.saveSettings(message.settings);
    console.log('Settings saved successfully');
    return { success: true };
  } catch (error) {
    console.error('Error saving settings:', error);
    return { success: false, error: error.message };
  }
}

async function handleTestConnection(message, sender) {
  const { apiKey } = message;
  return await api.apiClient.testConnection(apiKey);
}

async function handleGetModels(message, sender) {
  const { apiKey } = message;
  const models = await api.apiClient.getAvailableModels(apiKey);
  return { success: true, models };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type } = message;

  switch (type) {
    case messages.MESSAGE_TYPES.START_RECORDING:
      handleStartRecording(message, sender).then(sendResponse);
      return true;

    case messages.MESSAGE_TYPES.STOP_RECORDING:
      handleStopRecording(message, sender).then(sendResponse);
      return true;

    case 'TRANSCRIBE_AUDIO':
      handleTranscribeAudio(message, sender).then(sendResponse);
      return true;

    case messages.MESSAGE_TYPES.GET_SETTINGS:
      handleGetSettings(message, sender).then(sendResponse);
      return true;

    case messages.MESSAGE_TYPES.UPDATE_SETTINGS:
      handleUpdateSettings(message, sender).then(sendResponse);
      return true;

    case messages.MESSAGE_TYPES.TEST_CONNECTION:
      handleTestConnection(message, sender).then(sendResponse);
      return true;

    case 'GET_MODELS':
      handleGetModels(message, sender).then(sendResponse);
      return true;
  }

  return true;
});

chrome.runtime.onInstalled.addListener(async () => {
  console.log('VoiceScribe extension installed');
  const isFirstRun = await storage.checkFirstRun();
  if (isFirstRun) {
    await storage.saveSettings(storage.DEFAULT_SETTINGS);
    await storage.markFirstRunComplete();
  }
  
  errorHandler.checkConnectivity();
  
  console.log('VoiceScribe: Installation complete');
});

chrome.runtime.onStartup.addListener(() => {
  console.log('VoiceScribe extension started');
  errorHandler.checkConnectivity();
});

setInterval(() => {
  errorHandler.checkConnectivity();
}, 30000);

let lastPerformanceCheck = 0;
const PERFORMANCE_CHECK_INTERVAL = 60000;

setInterval(() => {
  const now = Date.now();
  if (now - lastPerformanceCheck > PERFORMANCE_CHECK_INTERVAL) {
    lastPerformanceCheck = now;
    if (performance.memory) {
      const used = (performance.memory.usedJSHeapSize / 1048576).toFixed(2);
      const total = (performance.memory.totalJSHeapSize / 1048576).toFixed(2);
      console.log(`Memory: ${used}MB used / ${total}MB total`);
    }
  }
}, PERFORMANCE_CHECK_INTERVAL);

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-recording') {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_RECORDING' });
      }
    } catch (error) {
      console.error('Error handling toggle command:', error);
    }
  }
});
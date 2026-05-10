const MESSAGE_TYPES = {
  START_RECORDING: 'START_RECORDING',
  STOP_RECORDING: 'STOP_RECORDING',
  RECORDING_STARTED: 'RECORDING_STARTED',
  RECORDING_STOPPED: 'RECORDING_STOPPED',
  TRANSCRIPTION_READY: 'TRANSCRIPTION_READY',
  TRANSCRIPTION_COMPLETE: 'TRANSCRIPTION_COMPLETE',
  INSERT_TEXT: 'INSERT_TEXT',
  GET_SETTINGS: 'GET_SETTINGS',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
  SETTINGS_UPDATED: 'SETTINGS_UPDATED',
  ERROR_OCCURRED: 'ERROR',
  STATUS_UPDATE: 'STATUS_UPDATE',
  GET_ACTIVE_ELEMENT: 'GET_ACTIVE_ELEMENT',
  TEST_CONNECTION: 'TEST_CONNECTION',
  PERMISSION_REQUEST: 'PERMISSION_REQUEST',
  SHOW_FLOATING_BAR: 'SHOW_FLOATING_BAR',
  HIDE_FLOATING_BAR: 'HIDE_FLOATING_BAR'
};

const RECORDING_STATES = {
  IDLE: 'idle',
  RECORDING: 'recording',
  PROCESSING: 'processing',
  ERROR: 'error'
};

function createMessage(type, data = {}) {
  return { type, ...data, timestamp: Date.now() };
}

function createErrorMessage(message, details = {}) {
  return createMessage(MESSAGE_TYPES.ERROR_OCCURRED, { message, ...details });
}

function createStatusMessage(state, data = {}) {
  return createMessage(MESSAGE_TYPES.STATUS_UPDATE, { state, ...data });
}

async function sendToPopup(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) {
    chrome.runtime.sendMessage(message);
  }
}

async function sendToContent(tabId, message) {
  if (tabId) {
    try {
      await chrome.tabs.sendMessage(tabId, message);
    } catch (error) {
      console.error('Error sending to content:', error);
    }
  }
}

async function broadcastToAllTabs(message) {
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    try {
      await chrome.tabs.sendMessage(tab.id, message);
    } catch (error) {
      console.error('Error broadcasting to tab:', tab.id, error);
    }
  }
}

function handleMessage(message, sender, sendResponse) {
  const { type } = message;
  
  switch (type) {
    case MESSAGE_TYPES.GET_SETTINGS:
      (async () => {
        try {
          const storage = require('./storage');
          const settings = await storage.getAllSettings();
          sendResponse({ success: true, settings });
        } catch (error) {
          sendResponse({ success: false, error: error.message });
        }
      })();
      return true;
      
    case MESSAGE_TYPES.UPDATE_SETTINGS:
      (async () => {
        try {
          const storage = require('./storage');
          await storage.saveSettings(message.settings);
          sendResponse({ success: true });
        } catch (error) {
          sendResponse({ success: false, error: error.message });
        }
      })();
      return true;
      
    case MESSAGE_TYPES.TEST_CONNECTION:
      (async () => {
        try {
          const storage = require('./storage');
          const apiKey = await storage.getSetting(storage.STORAGE_KEYS.API_KEY);
          
          if (!apiKey || !storage.validateApiKey(apiKey)) {
            sendResponse({ success: false, error: 'API key not configured' });
            return;
          }
          
          const response = await fetch('https://api.groq.com/openai/v1/models', {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (response.ok) {
            sendResponse({ success: true });
          } else {
            const data = await response.json().catch(() => ({}));
            sendResponse({ success: false, error: data.error?.message || 'Connection failed' });
          }
        } catch (error) {
          sendResponse({ success: false, error: error.message });
        }
      })();
      return true;
      
    case MESSAGE_TYPES.START_RECORDING:
      sendResponse({ success: true });
      break;
      
    case MESSAGE_TYPES.STOP_RECORDING:
      sendResponse({ success: true });
      break;
      
    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
}

module.exports = {
  MESSAGE_TYPES,
  RECORDING_STATES,
  createMessage,
  createErrorMessage,
  createStatusMessage,
  sendToPopup,
  sendToContent,
  broadcastToAllTabs,
  handleMessage
};
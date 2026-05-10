const MESSAGE_TYPES = {
  START_RECORDING: 'START_RECORDING',
  STOP_RECORDING: 'STOP_RECORDING',
  RECORDING_STARTED: 'RECORDING_STARTED',
  RECORDING_STOPPED: 'RECORDING_STOPPED',
  INSERT_TEXT: 'INSERT_TEXT',
  TRANSCRIPTION_COMPLETE: 'TRANSCRIPTION_COMPLETE',
  ERROR: 'ERROR',
  CONTINUE_RECORDING: 'CONTINUE_RECORDING'
};

const RECORDING_ERRORS = {
  NOT_SUPPORTED: 'MediaRecorder not supported',
  PERMISSION_DENIED: 'Microphone permission denied',
  NOT_FOUND: 'No microphone found',
  IN_USE: 'Microphone in use by another application',
  NO_PERMISSION: 'Microphone permission not granted',
  UNKNOWN: 'Unknown recording error'
};

const VOICE_COMMANDS = {
  'period': '.',
  'comma': ',',
  'question mark': '?',
  'exclamation mark': '!',
  'exclamation': '!',
  'colon': ':',
  'semicolon': ';',
  'new line': '\n',
  'new paragraph': '\n\n',
  'paragraph': '\n\n',
  'dash': ' - ',
  'hyphen': '-',
  'open quote': '"',
  'close quote': '"',
  'apostrophe': "'",
  'stop recording': 'STOP_RECORDING',
  'stop': 'STOP_RECORDING'
};

const AUDIO_CONFIG = {
  SAMPLE_RATE: 16000,
  CHANNEL_COUNT: 1,
  BITRATE: 48000,
  MIME_TYPE: 'audio/webm;codecs=opus',
  CHUNK_INTERVAL: 100,
  MAX_DURATION: 300000
};

class AudioRecorder {
  constructor(callbacks = {}) {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.isRecording = false;
    this.startTime = null;
    this.callbacks = callbacks;
    this.durationTimer = null;
  }

  static isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  static getSupportedMimeType() {
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return '';
  }

  async start() {
    if (this.isRecording) throw new Error('Already recording');
    if (!AudioRecorder.isSupported()) throw new Error(RECORDING_ERRORS.NOT_SUPPORTED);

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });

      const mimeType = AudioRecorder.getSupportedMimeType() || 'audio/webm';
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
          if (this.callbacks.onDataAvailable) this.callbacks.onDataAvailable(event.data);
        }
      };

      this.mediaRecorder.onstart = () => {
        this.isRecording = true;
        this.startTime = Date.now();
        if (this.callbacks.onStart) this.callbacks.onStart();
      };

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: AUDIO_CONFIG.MIME_TYPE });
        if (this.callbacks.onStop) this.callbacks.onStop(audioBlob);
        this.cleanup();
      };

      this.mediaRecorder.onerror = (event) => {
        if (this.callbacks.onError) this.callbacks.onError(new Error(event.error || RECORDING_ERRORS.UNKNOWN));
      };

      this.mediaRecorder.start(AUDIO_CONFIG.CHUNK_INTERVAL);
    } catch (error) {
      let msg = RECORDING_ERRORS.UNKNOWN;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') msg = RECORDING_ERRORS.PERMISSION_DENIED;
      else if (error.name === 'NotFoundError') msg = RECORDING_ERRORS.NOT_FOUND;
      else if (error.name === 'NotReadableError') msg = RECORDING_ERRORS.IN_USE;
      throw new Error(msg);
    }
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.isRecording || !this.mediaRecorder) {
        reject(new Error('Not recording'));
        return;
      }
      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: AUDIO_CONFIG.MIME_TYPE });
        this.cleanup();
        resolve(audioBlob);
      };
      this.mediaRecorder.stop();
      this.isRecording = false;
    });
  }

  cancel() {
    this.cleanup();
    return Promise.resolve();
  }

  cleanup() {
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.startTime = null;
  }

  getIsRecording() {
    return this.isRecording;
  }

  async hasMicrophone() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.some(d => d.kind === 'audioinput');
  }
}

class RecordingManager {
  constructor() {
    this.recorder = null;
    this.isRecording = false;
    this.activeElement = null;
    this.floatingBar = null;
    this.continuousMode = false;
    this.pendingTranscriptions = [];
  }

  initRecorder() {
    this.recorder = new AudioRecorder({
      onStart: () => this.onRecordingStart(),
      onStop: (audioBlob) => this.onRecordingStop(audioBlob),
      onError: (error) => this.handleRecordingError(error),
      onDataAvailable: (data) => this.onAudioData(data)
    });
  }

  getActiveInputElement() {
    const activeEl = document.activeElement;
    if (!activeEl) return null;

    const tag = activeEl.tagName.toLowerCase();
    const type = activeEl.getAttribute('type');
    const isContentEditable = activeEl.isContentEditable;

    const validInputTypes = ['text', 'search', 'email', 'url', 'tel', 'number', 'password', 'hidden'];

    if (tag === 'input' && validInputTypes.includes(type)) {
      return activeEl;
    }
    if (tag === 'textarea') {
      return activeEl;
    }
    if (isContentEditable) {
      return activeEl;
    }

    return null;
  }

  insertText(text) {
    if (!this.activeElement) {
      this.activeElement = this.getActiveInputElement();
    }

    if (!this.activeElement) {
      this.sendError('No active text input found. Please click on a text field first.');
      return false;
    }

    try {
      if (this.activeElement.isContentEditable) {
        this.insertTextContentEditable(text);
      } else {
        this.insertTextInput(text);
      }
      return true;
    } catch (error) {
      console.error('Error inserting text:', error);
      this.sendError('Failed to insert text');
      return false;
    }
  }

  insertTextInput(text) {
    const input = this.activeElement;
    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const current = input.value || '';
    
    let textToInsert = this.processText(text, current, start);
    
    input.value = current.slice(0, start) + textToInsert + current.slice(end);
    const newPos = start + textToInsert.length;
    input.selectionStart = input.selectionEnd = newPos;
    input.focus();
    
    input.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  insertTextContentEditable(text) {
    const selection = window.getSelection();
    const current = selection.toString();
    
    let textToInsert;
    if (current && selection.rangeCount > 0) {
      textToInsert = text;
    } else {
      textToInsert = this.processText(text, '', 0);
    }
    
    document.execCommand('insertText', false, textToInsert);
  }

  processText(text, existingText, cursorPos) {
    let processed = text;
    
    processed = this.applySmartSpacing(processed, existingText, cursorPos);
    
    processed = this.applyCapitalization(processed, existingText, cursorPos);
    
    return processed;
  }

  applySmartSpacing(text, existingText, cursorPos) {
    if (cursorPos > 0) {
      const charBefore = existingText[cursorPos - 1];
      const firstChar = text[0];
      
      if (charBefore && firstChar) {
        const needsSpace = !charBefore.match(/\s/);
        const isPunctuation = /[.,!?;:]/.test(firstChar);
        const isStartQuote = /^["'«»]/.test(firstChar);
        
        if (needsSpace && !isPunctuation && !isStartQuote) {
          return ' ' + text;
        }
      }
    }
    return text;
  }

  applyCapitalization(text, existingText, cursorPos) {
    if (cursorPos === 0 || cursorPos === undefined) {
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
    
    const prevChar = existingText[cursorPos - 1];
    if (prevChar && /[.!?]/.test(prevChar)) {
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
    
    return text;
  }

  postProcessTranscription(text) {
    let processed = text;
    
    processed = this.cleanWhitespace(processed);
    processed = this.fixPunctuationSpacing(processed);
    processed = this.fixQuotes(processed);
    processed = this.capitalizeSentences(processed);
    processed = this.trimText(processed);
    
    return processed;
  }

  cleanWhitespace(text) {
    return text.replace(/\s+/g, ' ');
  }

  fixPunctuationSpacing(text) {
    let result = text;
    
    result = result.replace(/\s+\./g, '.');
    result = result.replace(/\s+,/g, ',');
    result = result.replace(/\s+!/g, '!');
    result = result.replace(/\s+\?/g, '?');
    result = result.replace(/\s+;/g, ';');
    result = result.replace(/\s+:/g, ':');
    
    result = result.replace(/\(\s+/g, '(');
    result = result.replace(/\s+\)/g, ')');
    
    result = result.replace(/\[\s+/g, '[');
    result = result.replace(/\s+\]/g, ']');
    
    return result;
  }

  fixQuotes(text) {
    let result = text;
    
    result = result.replace(/"(?=\w)/g, '"');
    result = result.replace(/(?<=\w)"/g, '"');
    result = result.replace(/'(?=(?:\w|was|re|ll|d|t|s))\b/g, "'");
    
    result = result.replace(/^"/g, '"');
    result = result.replace(/"$/g, '"');
    result = result.replace(/^'/g, "'");
    result = result.replace(/'$/g, "'");
    
    return result;
  }

  capitalizeSentences(text) {
    const sentences = text.split(/([.!?]+)/);
    let result = '';
    
    for (let i = 0; i < sentences.length; i++) {
      let sentence = sentences[i];
      if (sentence.length > 0) {
        if (!/[.!?]/.test(sentence) || i === 0) {
          sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
        } else {
          sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
        }
      }
      result += sentence;
    }
    
    return result;
  }

  trimText(text) {
    return text.trim();
  }

  applyVoiceCommands(text) {
    let processed = text.toLowerCase().trim();
    let result = text;
    let shouldStop = false;
    
    for (const [command, replacement] of Object.entries(VOICE_COMMANDS)) {
      if (processed === command || processed.includes(' ' + command)) {
        result = text;
        
        for (const [cmd, rep] of Object.entries(VOICE_COMMANDS)) {
          if (rep === 'STOP_RECORDING') continue;
          result = result.replace(new RegExp('\\b' + cmd.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi'), rep);
        }
        
        if (processed === command || processed.endsWith(' ' + command)) {
          shouldStop = true;
        }
        break;
      }
    }
    
    return { text: result, shouldStop };
  }

  toggleContinuousMode() {
    this.continuousMode = !this.continuousMode;
    return this.continuousMode;
  }

  async continueRecording() {
    if (!this.continuousMode) return;
    
    if (this.recorder) {
      this.recorder.cleanup();
    }
    this.initRecorder();
    
    try {
      const hasMic = await this.recorder.hasMicrophone();
      if (!hasMic) {
        this.sendError('No microphone found');
        return;
      }
      
      await this.recorder.start();
      this.isRecording = true;
      this.createFloatingBar();
      chrome.runtime.sendMessage({ type: MESSAGE_TYPES.CONTINUE_RECORDING });
    } catch (error) {
      this.handleRecordingError(error);
    }
  }

  processPendingTranscriptions() {
    if (this.pendingTranscriptions.length > 0) {
      for (const text of this.pendingTranscriptions) {
        this.insertText(text);
      }
      this.pendingTranscriptions = [];
    }
  }

  async handleVoiceCommands(text) {
    let finalText = text;
    let shouldStopRecording = false;
    
    const { text: processed, shouldStop } = this.applyVoiceCommands(text);
    finalText = processed;
    shouldStopRecording = shouldStop;
    
    return {
      text: finalText,
      shouldStop: shouldStopRecording
    };
  }

  trackFocus() {
    document.addEventListener('focusin', (e) => {
      const target = e.target;
      const tag = target.tagName.toLowerCase();
      const type = target.getAttribute('type');
      const isContentEditable = target.isContentEditable;
      
      const isInput = tag === 'input' && ['text', 'search', 'email', 'url', 'tel', 'number', 'password'].includes(type);
      const isTextarea = tag === 'textarea';
      
      if (isInput || isTextarea || isContentEditable) {
        this.activeElement = target;
      }
    });

    document.addEventListener('focusout', (e) => {
      setTimeout(() => {
        if (!document.activeElement || 
            document.activeElement.tagName.toLowerCase() === 'body') {
          this.activeElement = null;
        }
      }, 100);
    });
  }

  createFloatingBar() {
    if (this.floatingBar) return;

    const bar = document.createElement('div');
    bar.className = 'voicescribe-floating-bar';
    bar.innerHTML = `
      <div class="voicescribe-drag-handle" title="Drag to move">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="9" cy="5" r="1"></circle>
          <circle cx="9" cy="12" r="1"></circle>
          <circle cx="9" cy="19" r="1"></circle>
          <circle cx="15" cy="5" r="1"></circle>
          <circle cx="15" cy="12" r="1"></circle>
          <circle cx="15" cy="19" r="1"></circle>
        </svg>
      </div>
      <div class="voicescribe-status">
        <span class="voicescribe-dot recording"></span>
        <span class="voicescribe-text">Recording...</span>
      </div>
      <button class="voicescribe-btn stop" data-action="stop">Stop</button>
      <button class="voicescribe-btn cancel" data-action="cancel">Cancel</button>
    `;

    const stopBtn = bar.querySelector('[data-action="stop"]');
    const cancelBtn = bar.querySelector('[data-action="cancel"]');
    const dragHandle = bar.querySelector('.voicescribe-drag-handle');

    stopBtn.addEventListener('click', () => this.stopRecording());
    cancelBtn.addEventListener('click', () => this.cancelRecording());

    this.makeDraggable(bar, dragHandle);

    document.body.appendChild(bar);
    this.floatingBar = bar;
  }

  makeDraggable(element, handle) {
    let isDragging = false;
    let startX, startY, initialX, initialY;

    handle.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = element.getBoundingClientRect();
      initialX = rect.left;
      initialY = rect.top;
      element.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      
      element.style.left = `${initialX + dx}px`;
      element.style.top = `${initialY + dy}px`;
      element.style.right = 'auto';
      element.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        element.style.cursor = '';
      }
    });
  }

  removeFloatingBar() {
    if (this.floatingBar) {
      this.floatingBar.remove();
      this.floatingBar = null;
    }
  }

  async startRecording() {
    if (this.isRecording) return { success: false, error: 'Already recording' };

    try {
      if (!this.recorder) {
        this.initRecorder();
      }

      const hasMic = await this.recorder.hasMicrophone();
      if (!hasMic) {
        this.sendError('No microphone found on this device');
        return { success: false, error: 'No microphone found' };
      }

      await this.recorder.start();
      this.isRecording = true;
      
      chrome.runtime.sendMessage({ type: MESSAGE_TYPES.RECORDING_STARTED });
      this.createFloatingBar();
      
      return { success: true };
    } catch (error) {
      console.error('Failed to start recording:', error);
      this.handleRecordingError(error);
      return { success: false, error: error.message };
    }
  }

  async stopRecording() {
    if (!this.isRecording) return { success: false, error: 'Not recording' };

    try {
      const audioBlob = await this.recorder.stop();
      this.isRecording = false;
      this.removeFloatingBar();
      chrome.runtime.sendMessage({ type: MESSAGE_TYPES.RECORDING_STOPPED });
      
      chrome.runtime.sendMessage({ 
        type: 'TRANSCRIBE_AUDIO', 
        audioBlob: audioBlob 
      }, async (response) => {
        if (response?.success && response.text) {
          let finalText = this.postProcessTranscription(response.text);
          const { text: processedText, shouldStop } = await this.handleVoiceCommands(finalText);
          
          this.insertText(processedText);
          chrome.runtime.sendMessage({ 
            type: MESSAGE_TYPES.TRANSCRIPTION_COMPLETE, 
            text: processedText 
          });
          
          if (shouldStop) {
            this.cancelRecording();
          }
        } else if (response?.error) {
          this.sendError(response.error);
        }
      });
      
      return { success: true };
    } catch (error) {
      console.error('Failed to stop recording:', error);
      return { success: false, error: error.message };
    }
  }

  async cancelRecording() {
    if (this.recorder) {
      await this.recorder.cancel();
    }
    this.isRecording = false;
    this.removeFloatingBar();
    chrome.runtime.sendMessage({ type: MESSAGE_TYPES.RECORDING_STOPPED });
  }

  onRecordingStart() {
  }

  onRecordingStop(audioBlob) {
  }

  onAudioData(data) {
  }

  handleRecordingError(error) {
    this.isRecording = false;
    this.removeFloatingBar();
    
    let message = error.message || 'Recording error';
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      message = 'Microphone access denied. Please allow microphone access in browser settings.';
    } else if (error.name === 'NotFoundError') {
      message = 'No microphone found on this device.';
    }
    
    chrome.runtime.sendMessage({ 
      type: MESSAGE_TYPES.ERROR, 
      message: message 
    });
  }

  sendError(message) {
    chrome.runtime.sendMessage({ 
      type: MESSAGE_TYPES.ERROR, 
      message: message 
    });
  }

  cleanup() {
    if (this.recorder) {
      this.recorder.cleanup();
    }
    this.removeFloatingBar();
  }
}

const manager = new RecordingManager();

manager.trackFocus();

window.addEventListener('beforeunload', () => {
  manager.cleanup();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && manager.isRecording) {
    console.log('Tab hidden - recording continues in background');
  }
});

window.addEventListener('pagehide', () => {
  manager.cleanup();
});

if (window.performance) {
  window.addEventListener('unload', () => {
    if (window.performance.navigation.type === 1) {
      manager.cleanup();
    }
  });
}

const DEBUG = false;

function debugLog(...args) {
  if (DEBUG) {
    console.log('[VoiceScribe]', ...args);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type } = message;
  
  debugLog('Message received:', type);

  switch (type) {
    case 'INSERT_TEXT':
      const success = manager.insertText(message.text);
      sendResponse({ success });
      break;
      
    case 'GET_ACTIVE_ELEMENT':
      const hasActive = !!manager.activeElement;
      sendResponse({ hasActive });
      break;
      
    case 'START_RECORDING':
      debugLog('Start recording requested');
      manager.startRecording().then(sendResponse);
      return true;
      
    case 'STOP_RECORDING':
      debugLog('Stop recording requested');
      manager.stopRecording().then(sendResponse);
      return true;
      
    case 'TOGGLE_RECORDING':
      debugLog('Toggle recording requested');
      if (manager.isRecording) {
        manager.stopRecording().then(sendResponse);
      } else {
        manager.startRecording().then(sendResponse);
      }
      return true;
      
    case 'GET_STATUS':
      sendResponse({
        isRecording: manager.isRecording,
        hasActiveElement: !!manager.activeElement,
        continuousMode: manager.continuousMode
      });
      break;
      
    case 'PING':
      sendResponse({ pong: true, timestamp: Date.now() });
      break;
  }

  return true;
});
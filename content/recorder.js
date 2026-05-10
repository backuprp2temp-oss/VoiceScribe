const RECORDING_ERRORS = {
  NOT_SUPPORTED: 'MediaRecorder not supported',
  PERMISSION_DENIED: 'Microphone permission denied',
  NOT_FOUND: 'No microphone found',
  IN_USE: 'Microphone in use by another application',
  NO_PERMISSION: 'Microphone permission not granted',
  UNKNOWN: 'Unknown recording error'
};

const AUDIO_CONFIG = {
  SAMPLE_RATE: 16000,
  CHANNEL_COUNT: 1,
  BITRATE: 48000,
  MIME_TYPE: 'audio/webm;codecs=opus',
  CHUNK_INTERVAL: 100,
  MAX_DURATION: 300000,
  MIN_AUDIO_SIZE: 1024
};

class AudioRecorder {
  constructor(options = {}) {
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.stream = null;
    this.isRecording = false;
    this.startTime = null;
    this.duration = 0;
    this.callbacks = {
      onDataAvailable: options.onDataAvailable || null,
      onStop: options.onStop || null,
      onError: options.onError || null,
      onStart: options.onStart || null
    };
    this.durationTimer = null;
    this.maxDuration = options.maxDuration || AUDIO_CONFIG.MAX_DURATION;
  }

  static isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }

  static getSupportedMimeType() {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/mp4',
      'audio/wav'
    ];
    
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  }

  getAudioConstraints() {
    return {
      audio: {
        sampleRate: AUDIO_CONFIG.SAMPLE_RATE,
        channelCount: AUDIO_CONFIG.CHANNEL_COUNT,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    };
  }

  async start() {
    if (this.isRecording) {
      throw new Error('Already recording');
    }

    if (!AudioRecorder.isSupported()) {
      throw new Error(RECORDING_ERRORS.NOT_SUPPORTED);
    }

    try {
      const constraints = this.getAudioConstraints();
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      const mimeType = AudioRecorder.getSupportedMimeType();
      const options = mimeType ? { mimeType } : {};
      
      this.mediaRecorder = new MediaRecorder(this.stream, options);
      this.audioChunks = [];
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
          if (this.callbacks.onDataAvailable) {
            this.callbacks.onDataAvailable(event.data);
          }
        }
      };
      
      this.mediaRecorder.onstart = () => {
        this.isRecording = true;
        this.startTime = Date.now();
        this.startDurationTimer();
        if (this.callbacks.onStart) {
          this.callbacks.onStart();
        }
      };
      
      this.mediaRecorder.onerror = (event) => {
        const error = new Error(event.error || RECORDING_ERRORS.UNKNOWN);
        this.handleError(error);
      };
      
      this.mediaRecorder.onstop = () => {
        this.stopDurationTimer();
        const audioBlob = this.getAudioBlob();
        if (this.callbacks.onStop) {
          this.callbacks.onStop(audioBlob, this.duration);
        }
        this.cleanup();
      };
      
      this.mediaRecorder.start(AUDIO_CONFIG.CHUNK_INTERVAL);
      
      return true;
    } catch (error) {
      throw this.mapRecordingError(error);
    }
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.isRecording) {
        reject(new Error('Not recording'));
        return;
      }
      
      if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.onstop = () => {
          const audioBlob = this.getAudioBlob();
          this.cleanup();
          resolve(audioBlob);
        };
        
        this.mediaRecorder.stop();
        this.isRecording = false;
      } else {
        reject(new Error('MediaRecorder not in recording state'));
      }
    });
  }

  cancel() {
    this.cleanup();
    return Promise.resolve();
  }

  getAudioBlob() {
    if (this.audioChunks.length === 0) {
      return new Blob([], { type: AUDIO_CONFIG.MIME_TYPE });
    }
    
    const mimeType = AudioRecorder.getSupportedMimeType() || AUDIO_CONFIG.MIME_TYPE;
    return new Blob(this.audioChunks, { type: mimeType });
  }

  getDuration() {
    return this.duration;
  }

  getIsRecording() {
    return this.isRecording;
  }

  getAudioLevel() {
    if (!this.stream) return 0;
    
    const audioTrack = this.stream.getAudioTracks()[0];
    if (!audioTrack) return 0;
    
    const settings = audioTrack.getSettings();
    return settings.volume || 0;
  }

  mapRecordingError(error) {
    const errorMap = {
      NotAllowedError: RECORDING_ERRORS.PERMISSION_DENIED,
      PermissionDeniedError: RECORDING_ERRORS.NO_PERMISSION,
      NotFoundError: RECORDING_ERRORS.NOT_FOUND,
      NotReadableError: RECORDING_ERRORS.IN_USE
    };
    
    const message = errorMap[error.name] || RECORDING_ERRORS.UNKNOWN;
    const mappedError = new Error(message);
    mappedError.name = error.name;
    return mappedError;
  }

  handleError(error) {
    console.error('Recording error:', error);
    this.cleanup();
    if (this.callbacks.onError) {
      this.callbacks.onError(error);
    }
  }

  startDurationTimer() {
    this.durationTimer = setInterval(() => {
      if (this.startTime) {
        this.duration = Date.now() - this.startTime;
        
        if (this.duration >= this.maxDuration) {
          this.stop().catch(console.error);
        }
      }
    }, 1000);
  }

  stopDurationTimer() {
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }
  }

  cleanup() {
    this.stopDurationTimer();
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    this.startTime = null;
    this.duration = 0;
  }

  async enumerateDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audioinput');
    } catch (error) {
      console.error('Error enumerating devices:', error);
      return [];
    }
  }

  async hasMicrophone() {
    const devices = await this.enumerateDevices();
    return devices.length > 0;
  }

  setCallbacks(callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AudioRecorder, RECORDING_ERRORS, AUDIO_CONFIG };
}
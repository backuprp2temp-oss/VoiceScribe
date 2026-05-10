const PERMISSION_STATE = {
  GRANTED: 'granted',
  DENIED: 'denied',
  PROMPT: 'prompt',
  UNKNOWN: 'unknown'
};

const REQUIRED_PERMISSIONS = {
  MICROPHONE: 'microphone'
};

class PermissionManager {
  constructor() {
    this.permissionState = PERMISSION_STATE.UNKNOWN;
    this.listeners = [];
  }

  async checkMicrophonePermission() {
    try {
      const permissionStatus = await navigator.permissions.query({ 
        name: REQUIRED_PERMISSIONS.MICROPHONE 
      });
      
      this.permissionState = permissionStatus.state;
      
      permissionStatus.onchange = () => {
        this.permissionState = permissionStatus.state;
        this.notifyListeners();
      };
      
      return this.permissionState;
    } catch (error) {
      console.error('Error checking microphone permission:', error);
      return PERMISSION_STATE.UNKNOWN;
    }
  }

  async requestMicrophonePermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      this.permissionState = PERMISSION_STATE.GRANTED;
      return { success: true, state: PERMISSION_STATE.GRANTED };
    } catch (error) {
      let state = PERMISSION_STATE.DENIED;
      let message = 'Microphone permission denied';
      
      if (error.name === 'NotAllowedError') {
        state = PERMISSION_STATE.DENIED;
        message = 'Microphone access was denied. Please enable it in browser settings.';
      } else if (error.name === 'PermissionDeniedError') {
        state = PERMISSION_STATE.DENIED;
        message = 'Microphone permission denied by user.';
      } else if (error.name === 'NotFoundError') {
        message = 'No microphone found on this device.';
      } else if (error.name === 'NotReadableError') {
        message = 'Microphone is in use by another application.';
      }
      
      this.permissionState = state;
      return { success: false, state, message };
    }
  }

  async requestMicrophoneAccess() {
    const currentState = await this.checkMicrophonePermission();
    
    if (currentState === PERMISSION_STATE.GRANTED) {
      return { success: true, state: currentState };
    }
    
    if (currentState === PERMISSION_STATE.DENIED) {
      return { 
        success: false, 
        state: currentState,
        message: 'Microphone access denied. Please enable in chrome://settings/content'
      };
    }
    
    return await this.requestMicrophonePermission();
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

  notifyListeners() {
    for (const listener of this.listeners) {
      try {
        listener(this.permissionState);
      } catch (error) {
        console.error('Error in permission listener:', error);
      }
    }
  }

  getPermissionInstructions() {
    return {
      title: 'Microphone Permission Required',
      steps: [
        'Click the lock or info icon in the browser address bar',
        'Find "Microphone" in the permissions list',
        'Set it to "Allow" or "Ask"',
        'Reload this page'
      ],
      alternative: 'Go to Chrome Settings → Privacy and Security → Site Settings → Microphone'
    };
  }

  async isMicrophoneAvailable() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.some(device => device.kind === 'audioinput');
    } catch (error) {
      return false;
    }
  }
}

const permissionManager = new PermissionManager();

async function initializePermissions() {
  try {
    await permissionManager.checkMicrophonePermission();
    console.log('Permission manager initialized, current state:', permissionManager.permissionState);
  } catch (error) {
    console.error('Failed to initialize permissions:', error);
  }
}

module.exports = {
  PERMISSION_STATE,
  REQUIRED_PERMISSIONS,
  PermissionManager,
  permissionManager,
  initializePermissions
};
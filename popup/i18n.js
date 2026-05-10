const I18N = {
  defaultLocale: 'en',
  
  locales: {},
  
  currentLocale: 'en',
  
  registerLocale(locale, strings) {
    this.locales[locale] = strings;
  },
  
  setLocale(locale) {
    if (this.locales[locale]) {
      this.currentLocale = locale;
      return true;
    }
    return false;
  },
  
  t(key, params = {}) {
    const strings = this.locales[this.currentLocale] || this.locales[this.defaultLocale] || {};
    let text = strings[key] || key;
    
    for (const [param, value] of Object.entries(params)) {
      text = text.replace(`{${param}}`, value);
    }
    
    return text;
  },
  
  getAvailableLocales() {
    return Object.keys(this.locales);
  }
};

I18N.registerLocale('en', {
  appName: 'VoiceScribe',
  ready: 'Ready',
  recording: 'Recording...',
  processing: 'Processing...',
  error: 'Error',
  startRecording: 'Start Recording',
  stopRecording: 'Stop Recording',
  settings: 'Settings',
  save: 'Save',
  testConnection: 'Test Connection',
  resetDefaults: 'Reset to defaults',
  apiKey: 'Groq API Key',
  model: 'Whisper Model',
  language: 'Language',
  autoDetect: 'Auto-detect',
  autoInsert: 'Auto-insert transcription',
  punctuationMode: 'Enable punctuation commands',
  connectionSuccess: 'Connection successful',
  connectionFailed: 'Connection failed',
  settingsSaved: 'Settings saved',
  settingsReset: 'Settings reset to defaults',
  microphonePermission: 'Microphone permission required',
  noMicrophone: 'No microphone found',
  noInputFocus: 'No active text input',
  getApiKey: 'Get API key at console.groq.com',
  configured: 'Configured',
  notConfigured: 'Not configured',
  helpText: 'Click the microphone or press {shortcut} to start/stop recording.',
  apiKeyRequired: 'Please enter an API key',
  invalidApiKey: 'Invalid API key format (should start with gsk_)',
  saveFailed: 'Failed to save settings',
  saveError: 'Error saving settings'
});

I18N.registerLocale('es', {
  appName: 'VoiceScribe',
  ready: 'Listo',
  recording: 'Grabando...',
  processing: 'Procesando...',
  error: 'Error',
  startRecording: 'Iniciar grabación',
  stopRecording: 'Detener grabación',
  settings: 'Configuración',
  save: 'Guardar',
  testConnection: 'Probar conexión',
  resetDefaults: 'Restablecer valores',
  apiKey: 'Clave API de Groq',
  model: 'Modelo Whisper',
  language: 'Idioma',
  autoDetect: 'Auto-detectar',
  autoInsert: 'Insertar transcripción automáticamente',
  punctuationMode: 'Habilitar comandos de puntuación',
  connectionSuccess: 'Conexión exitosa',
  connectionFailed: 'Conexión fallida',
  settingsSaved: 'Configuración guardada',
  settingsReset: 'Configuración restablecida',
  microphonePermission: 'Se requiere permiso de micrófono',
  noMicrophone: 'No se encontró micrófono',
  noInputFocus: 'Sin entrada de texto activa',
  getApiKey: 'Obtener clave API en console.groq.com',
  configured: 'Configurado',
  notConfigured: 'No configurado',
  helpText: 'Haz clic en el micrófono o presiona {shortcut} para iniciar/detener la grabación.'
});

I18N.registerLocale('fr', {
  appName: 'VoiceScribe',
  ready: 'Prêt',
  recording: 'Enregistrement...',
  processing: 'Traitement...',
  error: 'Erreur',
  startRecording: 'Démarrer',
  stopRecording: 'Arrêter',
  settings: 'Paramètres',
  save: 'Enregistrer',
  testConnection: 'Tester connexion',
  resetDefaults: 'Réinitialiser',
  apiKey: 'Clé API Groq',
  model: 'Modèle Whisper',
  language: 'Langue',
  autoDetect: 'Auto-détecter',
  autoInsert: 'Insertion automatique',
  punctuationMode: 'Commandes de ponctuation',
  connectionSuccess: 'Connexion réussie',
  connectionFailed: 'Connexion échouée',
  settingsSaved: 'Paramètres enregistrés',
  settingsReset: 'Paramètres réinitialisés',
  microphonePermission: 'Permission microphone requise',
  noMicrophone: 'Pas de microphone',
  noInputFocus: 'Pas de champ texte actif',
  getApiKey: 'Obtenir clé API sur console.groq.com',
  configured: 'Configuré',
  notConfigured: 'Non configuré',
  helpText: 'Cliquez sur le microphone ou appuyez sur {shortcut} pour démarrer/arrêter.'
});

I18N.registerLocale('de', {
  appName: 'VoiceScribe',
  ready: 'Bereit',
  recording: 'Aufnahme...',
  processing: 'Verarbeitung...',
  error: 'Fehler',
  startRecording: 'Aufnahme starten',
  stopRecording: 'Aufnahme stoppen',
  settings: 'Einstellungen',
  save: 'Speichern',
  testConnection: 'Verbindung testen',
  resetDefaults: 'Zurücksetzen',
  apiKey: 'Groq API-Schlüssel',
  model: 'Whisper Modell',
  language: 'Sprache',
  autoDetect: 'Auto-Erkennung',
  autoInsert: 'Transkription einfügen',
  punctuationMode: 'Satzzeichenbefehle',
  connectionSuccess: 'Verbindung erfolgreich',
  connectionFailed: 'Verbindung fehlgeschlagen',
  settingsSaved: 'Einstellungen gespeichert',
  settingsReset: 'Einstellungen zurückgesetzt',
  microphonePermission: 'Mikrofonberechtigung erforderlich',
  noMicrophone: 'Kein Mikrofon gefunden',
  noInputFocus: 'Kein Textfeld aktiv',
  getApiKey: 'API-Schlüssel holen bei console.groq.com',
  configured: 'Konfiguriert',
  notConfigured: 'Nicht konfiguriert',
  helpText: 'Klicken Sie auf das Mikrofon oder drücken Sie {shortcut} zum Starten/Stoppen.'
});

window.I18N = I18N;
module.exports = I18N;
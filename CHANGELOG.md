# Changelog

All notable changes to VoiceScribe will be documented in this file.

## [1.0.0] - 2026-04-16

### Added
- Initial release
- Voice-to-text transcription via Groq API (Whisper models)
- Support for all text input types: input[type=text], textarea, contenteditable
- Floating control bar during recording
- Popup UI with settings
- Keyboard shortcut (Ctrl+Shift+S)
- Dark mode support
- Accessibility features (ARIA labels, keyboard navigation)
- Internationalization support (EN, ES, FR, DE)
- Voice commands (punctuation, new line, etc.)
- Post-processing (capitalization, smart spacing)
- Error handling with user-friendly messages
- Offline detection
- Privacy policy

### Features
- Model selection: whisper-large-v3, whisper-large-v3-turbo
- Language selection: Auto-detect + 15 languages
- Settings: API key, model, language, auto-insert, punctuation mode
- Test connection button
- Reset to defaults

### Technical
- Manifest V3
- Service worker for API calls
- Content script for DOM interaction
- Chrome storage sync
- Content Security Policy
- No audio storage (privacy-first)

---

## Future Releases (Planned)

### v1.1.0
- [ ] Batch processing for multiple dictations
- [ ] Transcription history
- [ ] Export options

### v1.2.0
- [ ] Custom vocabulary
- [ ] Translation mode

### v2.0.0
- [ ] Multi-language web UI
- [ ] Custom themes

---

*Semantic Versioning: MAJOR.MINOR.PATCH*
- MAJOR: Breaking changes
- MINOR: New features (backward compatible)
- PATCH: Bug fixes
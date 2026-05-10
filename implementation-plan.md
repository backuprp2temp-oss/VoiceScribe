# VoiceScribe - Chrome Extension Implementation Plan

A comprehensive step-by-step plan to build a Chrome extension that enables voice typing using OpenAI Whisper models via Groq API, working in any text input area inside the browser.

---

## Project Overview

**Name**: VoiceScribe  
**Purpose**: A Chrome extension that allows users to dictate text into any input field using speech-to-text powered by Groq's API (OpenAI Whisper models)  
**Key Features**:
- Works on any text input/textarea/contenteditable element
- Real-time transcription via Groq API
- Configurable API key settings
- Start/stop voice recording controls
- Visual feedback during recording
- Language selection
- Punctuation commands
- Error handling and offline indicators

---

## Phase 1: Project Setup & Foundation

### Step 1.1: Create Project Structure
```
VoiceScribe/
├── manifest.json                 # Extension manifest (V3)
├── popup/
│   ├── popup.html                # Main popup UI
│   ├── popup.css                 # Popup styling
│   └── popup.js                  # Popup logic
├── background/
│   └── service-worker.js         # Service worker for API calls
├── content/
│   ├── content-script.js         # Content script for DOM interaction
│   └── recorder.js               # Audio recording utilities
├── icons/
│   ├── icon16.png                # 16x16 icon
│   ├── icon48.png                # 48x48 icon
│   └── icon128.png               # 128x128 icon
├── styles/
│   └── injected-styles.css       # Styles injected into pages
└── README.md                     # Documentation
```

### Step 1.2: Create Manifest File
- Use Manifest V3
- Define permissions: `storage`, `activeTab`, `scripting`
- Register content scripts, service worker, and popup
- Set host permissions for `https://api.groq.com/*`

### Step 1.3: Set Up Development Environment
- Create basic `manifest.json`
- Set up icon files (placeholder or generated)
- Create empty HTML/CSS/JS files for all components
- Configure Chrome for extension loading (Developer Mode)

---

## Phase 2: Core Architecture & Permissions

### Step 2.1: Implement Chrome Storage Integration
- Create storage schema for:
  - Groq API key
  - Selected Whisper model (e.g., `whisper-large-v3`, `whisper-large-v3-turbo`)
  - Default language setting
  - User preferences (auto-insert, punctuation mode, etc.)
- Build utility functions for getting/setting storage values
- Add validation for API key format

### Step 2.2: Design Communication Architecture
Establish message passing between components:
```
Popup ↔ Service Worker ↔ Content Script ↔ Web Page
  │          │                │
  └─ Settings ─┘                └─ DOM Events
  └─ Commands ─┘                └─ Text Insertion
               └─ API Calls ────┘
```

- Define message types:
  - `START_RECORDING`
  - `STOP_RECORDING`
  - `TRANSCRIPTION_READY`
  - `INSERT_TEXT`
  - `GET_SETTINGS`
  - `UPDATE_SETTINGS`
  - `ERROR_OCCURRED`

### Step 2.3: Implement Permission Handling
- Request microphone access on first use
- Handle permission denied gracefully
- Show clear user prompts for required permissions
- Store permission state to avoid repeated prompts

---

## Phase 3: Audio Recording Module

### Step 3.1: Build Audio Recorder
- Use `MediaRecorder` API in content script
- Create recorder class with methods:
  - `start()` - Begin recording
  - `stop()` - Stop recording
  - `isRecording()` - Check state
- Handle browser compatibility checks
- Implement proper cleanup on page unload

### Step 3.2: Audio Format Configuration
- Record in WebM format (optimal for Whisper)
- Set appropriate sample rate (16kHz recommended)
- Configure bitrate for quality/size balance
- Implement chunking for long recordings (if needed)

### Step 3.3: Error Handling for Recording
- Handle microphone not available
- Handle permission denied
- Handle recording interruptions
- Provide user feedback for all error states

---

## Phase 4: Groq API Integration

### Step 4.1: Implement API Communication
- Create service worker handler for Groq API calls
- Use `fetch()` to call Groq's transcription endpoint
- Endpoint: `https://api.groq.com/openai/v1/audio/transcriptions`
- Implement proper headers (Authorization: Bearer API_KEY)
- Use FormData for audio file upload

### Step 4.2: Handle API Responses
- Parse JSON response for transcribed text
- Handle API errors (rate limits, invalid key, etc.)
- Implement retry logic for transient failures
- Add timeout handling (30s recommended)

### Step 4.3: Model Selection
- Support multiple Whisper models:
  - `whisper-large-v3` (most accurate)
  - `whisper-large-v3-turbo` (faster)
- Allow model selection in popup settings
- Store selected model in Chrome storage

### Step 4.4: Language Configuration
- Support language selection for transcription
- Pass language parameter to API
- Include "Auto-detect" option
- Store preferred language in settings

---

## Phase 5: Popup UI Development

### Step 5.1: Design Popup Layout
Create a clean, modern popup with:
- Header with app name and icon
- Main recording button (large, prominent)
- Status indicator (recording/idle/error)
- Settings gear icon
- Quick stats (API key configured, model selected)

### Step 5.2: Implement Settings Panel
Create a settings view/modal with:
- API key input field (masked, with show/hide toggle)
- Model dropdown selector
- Language dropdown selector
- Save/Cancel buttons
- "Test Connection" button to validate API key
- Reset to defaults option

### Step 5.3: Add Status Indicators
- Visual recording indicator (pulsing red dot)
- Text status ("Ready", "Recording...", "Processing...", "Error")
- Success/error toast notifications
- API key status warning if not configured

### Step 5.4: Implement Popup Logic
- Button click handlers for recording start/stop
- Settings form validation and save
- Real-time status updates from service worker
- Display transcription preview (optional)

---

## Phase 6: Content Script & DOM Integration

### Step 6.1: Active Input Detection
- Track the currently focused element
- Support input types:
  - `<input type="text">`
  - `<input type="search">`
  - `<textarea>`
  - `[contenteditable="true"]`
  - `[contenteditable=""]`
- Listen for `focus` and `blur` events
- Handle shadow DOM elements (advanced)

### Step 6.2: Floating Control Bar
- Create a small floating UI when recording:
  - Stop button
  - Status indicator
  - Cancel button (discard transcription)
- Position near the active input or fixed corner
- Make draggable for user convenience
- Auto-hide after timeout (optional)

### Step 6.3: Text Insertion Logic
- Insert transcribed text at cursor position
- Handle different element types:
  - For inputs: update `value` property
  - For contenteditable: insert at caret position
- Preserve existing text (append vs replace)
- Dispatch appropriate events (`input`, `change`)
- Handle undo/redo stack where possible

### Step 6.4: Smart Text Operations
- Append space before inserted text if needed
- Support "overwrite mode" (replace selected text)
- Handle text in iframes (if accessible)
- Respect input field constraints (maxlength, etc.)

---

## Phase 7: Voice Commands & Advanced Features

### Step 7.1: Implement Voice Commands
Recognize special phrases for control:
- "period" → "."
- "comma" → ","
- "question mark" → "?"
- "exclamation mark" → "!"
- "new line" → "\n"
- "new paragraph" → "\n\n"
- "stop recording" → Stop recording
- "select all" → Select all text in field
- "delete" → Delete selected text

### Step 7.2: Post-Processing Transcription
- Apply voice command replacements
- Capitalize first letter of sentences (optional)
- Fix spacing around punctuation
- Trim whitespace
- Support continuous mode (multiple dictations)

### Step 7.3: Keyboard Shortcuts
- Define global shortcut to start/stop recording
- Default: `Ctrl+Shift+S` (configurable)
- Register in manifest.json commands
- Handle shortcut conflicts gracefully

---

## Phase 8: Error Handling & Edge Cases

### Step 8.1: Comprehensive Error Handling
- **API Key Errors**: Show clear message to configure key
- **Network Errors**: Retry with exponential backoff
- **API Rate Limits**: Show countdown to retry
- **Audio Errors**: Fallback instructions
- **No Input Focus**: Prompt user to click a text field
- **Page Navigation**: Stop recording on navigate away

### Step 8.2: User Feedback System
- Toast notifications for all operations
- Persistent error states until dismissed
- Loading spinners during processing
- Success confirmations
- Sound feedback for start/stop (optional)

### Step 8.3: Offline & Connectivity Handling
- Detect offline state
- Queue transcription requests when offline (optional)
- Show connection status in popup
- Graceful degradation when API unavailable

---

## Phase 9: Security & Privacy

### Step 9.1: Secure API Key Storage
- Store API key in `chrome.storage.sync` (encrypted by Chrome)
- Never expose key in content scripts
- All API calls through service worker
- Clear key on extension uninstall (optional)

### Step 9.2: Audio Data Privacy
- Do not store audio recordings
- Send audio directly to Groq API (HTTPS)
- Clear audio buffers after transcription
- Document privacy policy in README

### Step 9.3: Content Security
- Follow CSP guidelines for Manifest V3
- Sanitize any user-generated content
- Prevent XSS in popup UI
- Validate all inputs

---

## Phase 10: Testing & Quality Assurance

### Step 10.1: Manual Testing Checklist
- [ ] Works on gmail.com compose
- [ ] Works on Google Docs
- [ ] Works on standard text inputs
- [ ] Works on contenteditable divs
- [ ] Works on search bars
- [ ] Settings save/load correctly
- [ ] API key validation works
- [ ] Error messages display properly
- [ ] Recording starts/stops reliably
- [ ] Text inserts at correct position
- [ ] Voice commands work
- [ ] Keyboard shortcut works
- [ ] Popup UI is responsive
- [ ] Works across multiple tabs

### Step 10.2: Cross-Browser Testing
- Test on Chrome (primary)
- Test on Edge (Chromium-based)
- Test on Brave (Chromium-based)
- Document any compatibility issues

### Step 10.3: Performance Testing
- Measure API response times
- Check memory usage during long sessions
- Test with multiple tabs open
- Verify no performance impact on pages

---

## Phase 11: Polish & User Experience

### Step 11.1: UI/UX Enhancements
- Add smooth animations/transitions
- Implement dark mode support
- Add tooltips for all controls
- Create onboarding flow for first-time users
- Add welcome/tutorial page
- Implement help/FAQ section

### Step 11.2: Accessibility
- Ensure popup is keyboard navigable
- Add ARIA labels to all controls
- Support screen readers
- Ensure sufficient color contrast
- Focus management in popup

### Step 11.3: Internationalization (Optional)
- Prepare strings for translation
- Support RTL languages
- Add language selector for UI
- Document localization process

---

## Phase 12: Documentation & Distribution

### Step 12.1: Create Documentation
- **README.md**:
  - Installation instructions
  - Setup guide (getting Groq API key)
  - Usage instructions
  - Features list
  - Troubleshooting
  - FAQ
- **PRIVACY.md**: Privacy policy
- **CHANGELOG.md**: Version history

### Step 12.2: Prepare for Chrome Web Store
- Create store listing assets:
  - Screenshots (minimum 1280x800)
  - Promotional tile image
  - Detailed description
  - Category selection
  - Privacy policy URL
- Package extension as .zip for submission
- Follow Chrome Web Store guidelines

### Step 12.3: Version Management
- Set up semantic versioning
- Create update mechanism
- Test extension updates
- Document breaking changes

---

## Phase 13: Future Enhancements (Post-Launch)

### Feature Roadmap
- [ ] **Batch Processing**: Queue multiple dictations
- [ ] **Custom Vocabulary**: Add domain-specific terms
- [ ] **Translation Mode**: Transcribe + translate
- [ ] **History**: Save recent transcriptions
- [ ] **Sync Settings**: Chrome sync across devices
- [ ] **Multi-Language Support**: Switch languages on-the-fly
- [ ] **Punctuation Auto-Correction**: Smart punctuation
- [ ] **Voice Profile**: User-specific optimization
- [ ] **Analytics**: Usage statistics (opt-in)
- [ ] **Themes**: Custom UI themes
- [ ] **Export Options**: Copy/save transcriptions
- [ ] **Integration**: Support for other STT APIs

---

## Implementation Order & Dependencies

```
Phase 1 (Setup)
    ↓
Phase 2 (Architecture) ← Core foundation
    ↓
Phase 3 (Recording) ───┐
                        ├→ Phase 4 (API Integration)
Phase 4 depends on 3 ───┘
    ↓
Phase 5 (Popup UI) ────┐
                        ├→ Phase 7 (Advanced Features)
Phase 6 (Content Script)┘
    ↓
Phase 8 (Error Handling)
    ↓
Phase 9 (Security)
    ↓
Phase 10 (Testing)
    ↓
Phase 11 (Polish)
    ↓
Phase 12 (Documentation & Launch)
    ↓
Phase 13 (Future Features)
```

---

## Key Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Manifest Version | V3 | Current standard, required by Chrome Web Store |
| Audio Format | WebM/Opus | Supported by Whisper, good quality/size |
| Storage | chrome.storage.sync | Syncs across devices, secure |
| API Communication | Service Worker | Secure, centralized, persistent |
| Content Injection | Content Scripts | Direct DOM access, isolated world |
| Recording | MediaRecorder API | Native browser support, no dependencies |

---

## Required Resources

- **Groq API Key**: Get from https://console.groq.com/
- **Whisper Models**: Available through Groq API
- **Chrome Browser**: For testing and development
- **Icons**: Create or use open-source icons
- **Documentation**: Groq API docs: https://console.groq.com/docs

---

## Risk Assessment & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Groq API downtime | High | Clear error messages, retry logic, fallback options |
| API rate limiting | Medium | Queue requests, show limits to user |
| Microphone permission denied | High | Clear instructions, graceful degradation |
| Browser compatibility | Low | Test on multiple browsers, document limitations |
| Chrome Web Store rejection | Medium | Follow guidelines, clear privacy policy |
| Security vulnerabilities | High | Never expose API key, CSP compliance |

---

## Success Criteria

- ✅ Extension installs and loads without errors
- ✅ User can configure Groq API key
- ✅ Recording starts and stops reliably
- ✅ Transcription appears in active text input
- ✅ Works on 95%+ of common text inputs
- ✅ Error handling covers all major failure modes
- ✅ UI is intuitive and accessible
- ✅ Performance is acceptable (<2s transcription delay)
- ✅ Privacy and security best practices followed
- ✅ Documentation is comprehensive

---

## Getting Started with Groq API

1. Visit https://console.groq.com/
2. Create an account or sign in
3. Navigate to API Keys section
4. Generate a new API key
5. Copy the key (you'll need it for the extension)
6. Review available Whisper models in the documentation
7. Test the API with curl or Postman before building

---

*Last Updated: April 15, 2026*  
*Version: 1.0.0*

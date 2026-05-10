# VoiceScribe

Voice typing Chrome extension using OpenAI Whisper models via Groq API.

## Features

- **Voice-to-Text**: Dictate directly into any text input field in your browser
- **Works Everywhere**: Supports input[type=text], textarea, and contenteditable elements
- **Multiple Languages**: Auto-detect or select from 16 languages
- **Whisper Models**: Choose between whisper-large-v3 (accurate) or whisper-large-v3-turbo (fast)
- **Voice Commands**: Say "period", "comma", "new line" for punctuation
- **Keyboard Shortcut**: Use Ctrl+Shift+S to start/stop recording
- **Dark Mode**: Automatic dark mode support
- **Accessible**: Full keyboard navigation and screen reader support

## Installation

### From Source (Development)

1. Open Chrome and navigate to `chrome://extensions`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked"
4. Select the `VoiceScribe` folder

### From Chrome Web Store

[VoiceScribe - Chrome Web Store] (coming soon)

## Setup Guide

### Get Your Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign in or create an account
3. Navigate to **API Keys**
4. Click **Create API Key**
5. Copy the key (starts with `gsk_`)

### Configure VoiceScribe

1. Click the VoiceScribe icon in your browser toolbar
2. Click the settings gear icon
3. Paste your API key
4. Select your preferred model (default: whisper-large-v3)
5. Choose your language (default: Auto-detect)
6. Click "Save"

## Usage

### Recording

1. Click on any text input field in a webpage
2. Click the microphone button OR press `Ctrl+Shift+S`
3. Speak your message
4. Click stop OR press `Ctrl+Shift+S` again
5. Your text will be inserted automatically!

### Voice Commands

- "period" → `.`
- "comma" → `,`
- "question mark" → `?`
- "exclamation mark" → `!`
- "new line" → newline
- "new paragraph" → double newline
- "stop recording" → stops recording immediately

### Keyboard Shortcuts

| Shortcut | Action |
|---------|--------|
| Ctrl+Shift+S | Start/Stop recording |
| Escape | Close settings |

## Supported Inputs

- `input[type="text"]`
- `input[type="search"]`
- `input[type="email"]`
- `input[type="url"]`
- `input[type="tel"]`
- `input[type="number"]`
- `textarea`
- ContentEditable elements (rich text editors)

## Privacy

VoiceScribe processes your voice through Groq's API. Your audio is:

- **Never stored** on any servers
- **Sent directly** to Groq for transcription (HTTPS)
- **Deleted immediately** after transcription

See [PRIVACY.md](PRIVACY.md) for details.

## Troubleshooting

### "No active text input"
Click on a text field before starting to record.

### "Microphone permission denied"
1. Click the lock icon in your browser address bar
2. Find "Microphone" in permissions
3. Set to "Allow"
4. Refresh the page

### "API key not configured"
Open settings and enter your Groq API key.

### "Connection failed"
1. Check your internet connection
2. Verify your API key is correct
3. Try again in a few moments

### Rate limit exceeded
Wait a few seconds before trying again.

## Supported Browsers

- Chrome (primary)
- Edge (Chromium-based)
- Brave (Chromium-based)

## Version

Current: **1.0.0**

## License

MIT License

## Support

Report issues at: https://github.com/voicescribe/issues
# Privacy Policy

**Last Updated:** April 2026  
**Version:** 1.0.0

## Overview

VoiceScribe is a Chrome extension that enables voice typing by processing your speech through OpenAI's Whisper models via Groq's API. This privacy policy explains how your data is handled.

## Data Collection

### What We Collect

**Audio Data:**
- Voice recordings are sent to Groq's API for transcription
- Audio is processed in real-time and **never stored** on our servers
- After transcription, audio buffers are immediately cleared from memory

**Settings Data:**
- Your API key is stored in Chrome's encrypted storage (`chrome.storage.sync`)
- Model and language preferences are stored locally
- No sensitive data is transmitted to external servers (except Groq API)

### What We Don't Collect

- We do **not** collect browsing history
- We do **not** track your typing patterns
- We do **not** store audio recordings
- We do **not** sell or share your data

## Data Handling

### Audio Processing

1. When you start recording, audio is captured locally in your browser
2. Audio is buffered and sent directly to Groq's API via HTTPS
3. Transcription text is returned to the extension
4. Audio buffers are immediately cleared from memory
5. No audio data persists after the session

### API Key

- Stored using Chrome's `chrome.storage.sync` API
- Encrypted by Chrome's security infrastructure
- Only used for authenticating requests to Groq API
- Never exposed to content scripts or web pages

### Storage

- All settings stored locally in your browser
- Syncs across your Chrome instances (optional)
- Can be cleared by uninstalling the extension

## Third-Party Services

### Groq API

Your audio is sent to Groq's servers for transcription. Groq's privacy policy applies:

- **Data Processing:** Groq processes audio to generate text transcriptions
- **Data Retention:** Refer to [Groq Privacy Policy](https://groq.com/privacy)
- **HTTPS Only:** All connections use encrypted HTTPS

## User Rights

You can:

- **Delete Data:** Uninstall the extension clears all local data
- **Export Settings:** View/backup your settings via Chrome's extension settings
- **Disable Sync:** Turn off Chrome sync in browser settings

## Children's Privacy

This extension is not intended for children under 13. We do not knowingly collect information from children.

## Changes to Policy

We may update this policy periodically. Any changes will be reflected in the "Last Updated" date above.

## Contact

For privacy concerns, contact: privacy@voicescribe.app

---

*This extension is provided AS IS without warranty of any kind.*
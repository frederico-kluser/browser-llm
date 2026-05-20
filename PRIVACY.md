# Privacy

**Browser LLM collects nothing about you.** This document explains exactly
what the app does and does not do on the network.

## What we collect

Nothing. There is:

- No analytics SDK (no Firebase Analytics, Mixpanel, Amplitude, Segment, etc.).
- No crash reporter (no Sentry, Crashlytics, Bugsnag, etc.).
- No remote config service.
- No advertising identifier (IDFA, GAID) access.
- No telemetry pings, "anonymous usage" pings, or A/B testing service.
- No account system. We don't know who you are. We can't.

## What the app does on the network

The app makes outbound network requests only in three situations:

1. **You navigate.** When you type a URL or follow a link, the WebView
   (WKWebView on iOS, System WebView/Chromium on Android) makes the request,
   just like any browser. We don't proxy it, intercept it, or log it.

2. **Model download (one-time per model).** On first launch — or whenever you
   pick a new model in Settings — the app downloads the GGUF weights from
   Hugging Face. The request goes directly from your device to
   `huggingface.co` over HTTPS. We don't operate any download server.

3. **(Future) Model manifest refresh.** Phase 3 will fetch a small JSON file
   from `https://frederico-kluser.github.io/browser-llm/manifest.json` to
   discover new models without shipping an app update. This is a static file
   served by GitHub Pages; the only thing the request reveals is that *some*
   install opened the app today (no user ID, no install ID, no IP-linked
   account).

## What the AI assistant sees

The on-device LLM only sees the prompt you (or a preset like "Summarize this
page") send it. For page-aware presets, the prompt includes the text extracted
from the page by Mozilla's [Readability.js](https://github.com/mozilla/readability).

**This data never leaves your device.** The model runs natively via
[`llama.rn`](https://github.com/mybigday/llama.rn) / `llama.cpp` on your phone's
CPU/GPU. The app has a "Show me what the assistant sees" debug screen so you
can inspect the exact prompt before sending it.

## Permissions we request

| Platform | Permission | Why |
|---|---|---|
| Android | `INTERNET` | Browser navigation + model download. |
| Android | `ACCESS_NETWORK_STATE` | Detect Wi-Fi vs cellular for download gating. |
| Android | `FOREGROUND_SERVICE` | Allow the model download to keep running when the app is backgrounded. |
| Android | `WAKE_LOCK` | Keep CPU awake during long-running inference. |
| iOS | (none beyond defaults) | Network access is allowed by default; model download uses background URLSession. |

We do **not** request location, contacts, camera, microphone, or storage
permissions.

## Local data

The app stores the following on the device sandbox only (never uploaded):

- Tabs and current URL.
- Browsing history (unless incognito is on).
- Bookmarks.
- Downloaded model files (`*.gguf`).
- App settings (default search engine, model choice, theme).

You can delete all of this from Settings → "Clear all data".

## Questions

Open an issue at https://github.com/frederico-kluser/browser-llm/issues.

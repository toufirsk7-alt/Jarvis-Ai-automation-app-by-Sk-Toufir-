# Jarvis AI Assistant — Android Source (Toufir Sk)

Package: `com.toufirsk.jarvis`

## Key Modules
- `WakeWordEngine.kt`: Offline `"Hey Arvis"` / `"Hey Jarvis"` listener with automatic 8-second no-action standby timeout.
- `OfflineActionRouter.kt`: Zero-network phone controller (apps, calls, music, volume, Android TextToSpeech).
- `JarvisAccessibilityService.kt`: Screen UI node reader, Auto YouTube Ad Skipper, and ZeroTap macro executor.
- `JarvisNotificationListener.kt`: Reads WhatsApp, call, and system alerts hands-free.
- `WhatsAppSchedulerWorker.kt`: Exact-time WhatsApp message dispatch worker.
- `AiAppBridgePlugin.kt`: Connects directly to native Gemini, ChatGPT, and Claude apps without requiring an API key.

## Building a Standalone `.apk` on GitHub (No `.zip`)
Push this repository to GitHub with `main` branch. The `.github/workflows/build-apk.yml` workflow builds `Jarvis-Assistant-ToufirSk.apk` and attaches it directly to GitHub Releases.

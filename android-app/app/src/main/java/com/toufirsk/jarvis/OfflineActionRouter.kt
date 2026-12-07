package com.toufirsk.jarvis

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.speech.tts.TextToSpeech
import android.view.KeyEvent
import java.util.Locale

/**
 * Deterministic 100% Offline Voice & System Action Router for Toufir Sk.
 * Executes app launches, calls, media track/volume controls, and Offline TTS
 * without internet access or LLM inference.
 */
class OfflineActionRouter(private val context: Context) {

    private var tts: TextToSpeech? = null

    init {
        tts = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                tts?.language = Locale.US
            }
        }
    }

    fun speakOffline(message: String) {
        tts?.speak(message, TextToSpeech.QUEUE_FLUSH, null, "jarvis-offline-tts")
    }

    fun handleCommand(rawCommand: String): Boolean {
        val cmd = rawCommand.lowercase(Locale.US).trim()
        val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

        return when {
            cmd.contains("skip ad") -> {
                val clicked = JarvisAccessibilityService.instance?.clickNodeByText("Skip Ad") == true
                speakOffline(if (clicked) "Skipped ad." else "No skip button found.")
                true
            }
            cmd.contains("volume up") -> {
                audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI)
                speakOffline("Volume increased.")
                true
            }
            cmd.contains("volume down") -> {
                audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI)
                speakOffline("Volume decreased.")
                true
            }
            cmd.contains("next track") || cmd.contains("next song") -> {
                dispatchMediaKey(audio, KeyEvent.KEYCODE_MEDIA_NEXT)
                speakOffline("Skipping to next track.")
                true
            }
            cmd.contains("pause music") -> {
                dispatchMediaKey(audio, KeyEvent.KEYCODE_MEDIA_PAUSE)
                speakOffline("Playback paused.")
                true
            }
            cmd.contains("play music") -> {
                dispatchMediaKey(audio, KeyEvent.KEYCODE_MEDIA_PLAY)
                speakOffline("Resuming playback.")
                true
            }
            cmd.startsWith("open ") -> {
                val appQuery = cmd.removePrefix("open ").trim()
                launchKnownApp(appQuery)
            }
            cmd.startsWith("call ") -> {
                val numberOrName = cmd.removePrefix("call ").trim()
                val intent = Intent(Intent.ACTION_CALL, Uri.parse("tel:$numberOrName"))
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
                true
            }
            cmd == "go home" -> {
                JarvisAccessibilityService.instance?.performGlobalHome()
                true
            }
            cmd == "go back" -> {
                JarvisAccessibilityService.instance?.performGlobalBack()
                true
            }
            else -> false
        }
    }

    private fun dispatchMediaKey(audio: AudioManager, keyCode: Int) {
        audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, keyCode))
        audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, keyCode))
    }

    private fun launchKnownApp(appName: String): Boolean {
        val pkg = when {
            appName.contains("whatsapp") -> "com.whatsapp"
            appName.contains("youtube") -> "com.google.android.youtube"
            appName.contains("spotify") -> "com.spotify.music"
            appName.contains("gemini") -> "com.google.android.apps.bard"
            appName.contains("chatgpt") -> "com.openai.chatgpt"
            appName.contains("claude") -> "com.anthropic.claude"
            else -> null
        } ?: return false

        val launchIntent = context.packageManager.getLaunchIntentForPackage(pkg) ?: return false
        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(launchIntent)
        speakOffline("Opening $appName.")
        return true
    }
}

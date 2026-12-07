package com.toufirsk.jarvis

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.view.KeyEvent
import java.util.Locale

/**
 * Deterministic 100% Offline Voice, System Settings & Device Admin Action Router for Toufir Sk.
 * Executes app launches, calls, media controls, WRITE_SETTINGS system modifications,
 * and Device Admin screen locking without internet access or LLM inference.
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
            cmd.contains("lock screen") || cmd.contains("lock phone") -> {
                val locked = JarvisDeviceAdminReceiver.lockScreenNow(context)
                if (!locked) {
                    speakOffline("Device Admin is disabled. Please activate Jarvis Device Admin first.")
                }
                true
            }
            cmd.contains("auto brightness on") -> writeSystemInt(
                Settings.System.SCREEN_BRIGHTNESS_MODE,
                Settings.System.SCREEN_BRIGHTNESS_MODE_AUTOMATIC,
                "Auto brightness enabled."
            )
            cmd.contains("auto brightness off") -> writeSystemInt(
                Settings.System.SCREEN_BRIGHTNESS_MODE,
                Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL,
                "Auto brightness disabled."
            )
            cmd.contains("auto rotate on") -> writeSystemInt(
                Settings.System.ACCELEROMETER_ROTATION,
                1,
                "Screen auto-rotate enabled."
            )
            cmd.contains("auto rotate off") -> writeSystemInt(
                Settings.System.ACCELEROMETER_ROTATION,
                0,
                "Screen auto-rotate locked."
            )
            cmd.contains("screen timeout 2") -> writeSystemInt(
                Settings.System.SCREEN_OFF_TIMEOUT,
                120_000,
                "Screen timeout set to 2 minutes."
            )
            cmd.contains("screen timeout 60") || cmd.contains("screen timeout 1") -> writeSystemInt(
                Settings.System.SCREEN_OFF_TIMEOUT,
                60_000,
                "Screen timeout set to 60 seconds."
            )
            cmd.startsWith("brightness ") -> {
                val pct = cmd.removePrefix("brightness ").trim().toIntOrNull()?.coerceIn(5, 100)
                if (pct != null) {
                    val value = (pct * 255) / 100
                    writeSystemInt(
                        Settings.System.SCREEN_BRIGHTNESS,
                        value,
                        "Brightness set to $pct percent."
                    )
                } else false
            }
            cmd.contains("silent mode") -> {
                audio.ringerMode = AudioManager.RINGER_MODE_SILENT
                speakOffline("Ringer set to silent mode.")
                true
            }
            cmd.contains("vibrate mode") -> {
                audio.ringerMode = AudioManager.RINGER_MODE_VIBRATE
                speakOffline("Ringer set to vibrate mode.")
                true
            }
            cmd.contains("normal mode") -> {
                audio.ringerMode = AudioManager.RINGER_MODE_NORMAL
                speakOffline("Ringer restored to normal.")
                true
            }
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

    private fun writeSystemInt(settingKey: String, value: Int, spokenConfirmation: String): Boolean {
        if (!Settings.System.canWrite(context)) {
            val intent = Intent(
                Settings.ACTION_MANAGE_WRITE_SETTINGS,
                Uri.parse("package:${context.packageName}")
            ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
            context.startActivity(intent)
            speakOffline("Please grant Modify System Settings permission.")
            return true
        }
        Settings.System.putInt(context.contentResolver, settingKey, value)
        speakOffline(spokenConfirmation)
        return true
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

package com.toufirsk.jarvis

import android.os.Handler
import android.os.Looper

/**
 * Lightweight Offline Keyword Spotter & State Machine for Toufir Sk's Jarvis Assistant.
 *
 * Supports custom wake phrases (e.g. "hey guy") plus built-in "hey arvis" / "hey jarvis".
 * Runs 100% locally and enforces a strict 8,000 ms timeout returning to STANDBY (idle)
 * independently of any online LLM or API connection.
 */
class WakeWordEngine(
    private val onStateChanged: (Phase, Long) -> Unit,
    private val onCommandCaptured: (String) -> Unit
) {
    enum class Phase { STANDBY, ACTIVE }

    companion object {
        const val IDLE_TIMEOUT_MS = 8_000L
        private val DEFAULT_REGEX =
            Regex("""\b(hey[\s,]+a?rvis|hey[\s,]+jarvis)\b""", RegexOption.IGNORE_CASE)
    }

    @Volatile
    var customWakeWord: String = "Hey Guy"

    private val handler = Handler(Looper.getMainLooper())
    private var phase: Phase = Phase.STANDBY
    private val timeoutRunnable = Runnable {
        phase = Phase.STANDBY
        onStateChanged(Phase.STANDBY, 0L)
    }

    fun onTranscriptReceived(transcript: String) {
        val cleaned = transcript.trim()
        if (cleaned.isEmpty()) return

        val customPattern = customWakeWord.trim()
        val customRegex = if (customPattern.length >= 2) {
            Regex("""\b${Regex.escape(customPattern)}\b""", RegexOption.IGNORE_CASE)
        } else null

        val match = customRegex?.find(cleaned) ?: DEFAULT_REGEX.find(cleaned)
        if (match != null) {
            armActiveWindow()
            val trailing = cleaned.substring(match.range.last + 1).trim(' ', ',', '.', '!')
            if (trailing.isNotEmpty()) {
                onCommandCaptured(trailing)
            }
            return
        }

        if (phase == Phase.ACTIVE) {
            armActiveWindow()
            onCommandCaptured(cleaned)
        }
    }

    private fun armActiveWindow() {
        phase = Phase.ACTIVE
        handler.removeCallbacks(timeoutRunnable)
        handler.postDelayed(timeoutRunnable, IDLE_TIMEOUT_MS)
        onStateChanged(Phase.ACTIVE, IDLE_TIMEOUT_MS)
    }

    fun forceStandby() {
        handler.removeCallbacks(timeoutRunnable)
        phase = Phase.STANDBY
        onStateChanged(Phase.STANDBY, 0L)
    }
}

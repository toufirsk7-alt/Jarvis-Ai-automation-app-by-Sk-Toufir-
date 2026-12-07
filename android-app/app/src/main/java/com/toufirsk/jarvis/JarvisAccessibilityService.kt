package com.toufirsk.jarvis

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Core Accessibility Service for on-screen automation, ZeroTap UI macros,
 * offline YouTube ad skipping, and AI App Bridge screen reading.
 */
class JarvisAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: JarvisAccessibilityService? = null
            private set

        @Volatile
        var autoSkipYouTubeAds: Boolean = true
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val root = rootInActiveWindow ?: return
        val pkg = event?.packageName?.toString() ?: ""

        // 1. Offline Auto YouTube Ad Skipper (zero network / zero AI required)
        if (autoSkipYouTubeAds && pkg == "com.google.android.youtube") {
            val skipNodes = root.findAccessibilityNodeInfosByText("Skip Ad") +
                root.findAccessibilityNodeInfosByText("Skip Ads")
            for (node in skipNodes) {
                if (node.isClickable && node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                    break
                }
            }
        }
    }

    /**
     * Clicks any visible button matching [targetText] without using AI or network.
     */
    fun clickNodeByText(targetText: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val matches = root.findAccessibilityNodeInfosByText(targetText)
        for (node in matches) {
            var current: AccessibilityNodeInfo? = node
            while (current != null) {
                if (current.isClickable) {
                    return current.performAction(AccessibilityNodeInfo.ACTION_CLICK)
                }
                current = current.parent
            }
        }
        return false
    }

    fun performGlobalHome() = performGlobalAction(GLOBAL_ACTION_HOME)
    fun performGlobalBack() = performGlobalAction(GLOBAL_ACTION_BACK)
    fun performGlobalRecents() = performGlobalAction(GLOBAL_ACTION_RECENTS)

    fun openYouTubeAndPlaySong(context: android.content.Context, query: String) {
        val intent = android.content.Intent(
            android.content.Intent.ACTION_VIEW,
            android.net.Uri.parse("https://www.youtube.com/results?search_query=${java.net.URLEncoder.encode(query, "UTF-8")}")
        ).apply {
            setPackage("com.google.android.youtube")
            addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }

    override fun onInterrupt() {
        // Maintain stability without crashing on OEM accessibility interrupts
    }

    override fun onDestroy() {
        instance = null
        super.onDestroy()
    }
}

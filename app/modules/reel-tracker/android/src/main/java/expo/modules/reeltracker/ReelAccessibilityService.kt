package expo.modules.reeltracker

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class ReelAccessibilityService : AccessibilityService() {

    private var currentReelSignature: String? = null
    private var reelEnterTimestamp: Long = 0
    private val MIN_WATCH_TIME_MS = 2000L // 2 seconds minimum to count as a genuine view

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.packageName != "com.instagram.android") return

        val rootNode = rootInActiveWindow ?: return

        if (isReelsViewer(rootNode)) {
            val newSignature = extractReelIdentifier(rootNode)

            if (newSignature != null && newSignature != currentReelSignature) {
                val now = System.currentTimeMillis()

                // Only increment if user dwelled on the previous reel for at least 2 seconds
                if (now - reelEnterTimestamp >= MIN_WATCH_TIME_MS && currentReelSignature != null) {
                    incrementReelCount()
                }

                currentReelSignature = newSignature
                reelEnterTimestamp = now
            }
        }
    }

    private fun isReelsViewer(root: AccessibilityNodeInfo): Boolean {
        // Robust heuristic: check for audio pills or reel action layout text
        return root.findAccessibilityNodeInfosByText("Reels").isNotEmpty() 
            || root.findAccessibilityNodeInfosByText("Audio").isNotEmpty()
    }

    private fun extractReelIdentifier(root: AccessibilityNodeInfo): String? {
        // Use visible author name / audio text to differentiate reels
        val textList = mutableListOf<String>()
        collectText(root, textList)
        return if (textList.isNotEmpty()) textList.joinToString("_").hashCode().toString() else null
    }

    private fun collectText(node: AccessibilityNodeInfo?, list: MutableList<String>) {
        if (node == null) return
        node.text?.let { list.add(it.toString()) }
        for (i in 0 until node.childCount) {
            collectText(node.getChild(i), list)
        }
    }

    private fun incrementReelCount() {
        val prefs = getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
        val todayCount = prefs.getInt("today_count", 0) + 1
        prefs.edit().putInt("today_count", todayCount).apply()
    }

    override fun onInterrupt() {}
}

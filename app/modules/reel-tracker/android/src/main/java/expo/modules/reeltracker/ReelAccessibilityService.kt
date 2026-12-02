package expo.modules.reeltracker

import android.accessibilityservice.AccessibilityService
import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import expo.modules.reeltracker.InstagramReelParser.Companion.INSTAGRAM_PACKAGE
import expo.modules.reeltracker.InstagramReelParser.Result

class ReelAccessibilityService : AccessibilityService() {
    private val countStore by lazy { ReelCountStore.from(this) }
    private val power by lazy { getSystemService(PowerManager::class.java) }
    private val keyguard by lazy { getSystemService(KeyguardManager::class.java) }
    private val parser = InstagramReelParser()
    private val dwell = ReelDwellTracker()
    private val handler = Handler(Looper.getMainLooper())
    private val handlerToken = Any()
    private var scheduledDwell: ReelDwellTracker.PendingDwell? = null
    private var position: Position? = null
    private var connected = false
    private var watchingWindows = false

    private data class Position(
        val pager: InstagramAccessibilitySnapshot.Pager,
        val index: Int,
        val scrollPageIdentity: Int? = null,
    ) {
        val reelKey = ReelDwellTracker.ReelKey(pager.windowId, index)
    }

    private val screenOff = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            if (intent.action == Intent.ACTION_SCREEN_OFF) suspendVisit()
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        if (!connected) registerReceiver(screenOff, IntentFilter(Intent.ACTION_SCREEN_OFF))
        connected = true
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent) {
        if (event.eventType == AccessibilityEvent.TYPE_WINDOWS_CHANGED) {
            if (watchingWindows) suspendVisit()
            return
        }
        if (!canTrack()) {
            suspendVisit()
            return
        }
        if (event.packageName?.toString() != INSTAGRAM_PACKAGE) {
            if (watchingWindows && event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) suspendVisit()
            return
        }
        if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) suspendVisit()

        val scroll = if (event.eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED) {
            InstagramAccessibilitySnapshot.readScroll(event) ?: run {
                suspendVisit()
                return
            }
        } else null

        val frame = InstagramAccessibilitySnapshot.read(rootInActiveWindow, scroll, readWindows = { windows })
        when (val result = parser.parse(event.packageName) { frame?.snapshot }) {
            is Result.Viewer -> {
                val pager = frame?.pager
                if (frame == null || pager == null || result.windowId != event.windowId) {
                    suspendVisit()
                    return
                }
                if (position?.pager?.let { it != pager } == true) suspendVisit()

                val index = result.pageIndex
                if (index != null) {
                    val scrollPageIdentity = if (scroll != null) frame.visiblePageIdentity else position?.takeIf {
                        it.pager == pager && it.index == index && it.scrollPageIdentity == frame.visiblePageIdentity
                    }?.scrollPageIdentity
                    val next = Position(pager, index, scrollPageIdentity)
                    position = next
                    dwell.observe(next.reelKey, SystemClock.elapsedRealtime())
                } else if (position?.scrollPageIdentity != frame.visiblePageIdentity || frame.visiblePageIdentity == null
                ) {
                    suspendVisit()
                }
                schedulePendingDwell()
            }
            Result.NotViewer -> clearVisit()
            Result.Unknown, Result.OutsideInstagram -> suspendVisit()
        }
    }

    private fun schedulePendingDwell() {
        val pending = dwell.pendingDwell
        watchWindowChanges(pending != null)
        if (pending === scheduledDwell) return
        cancelConfirmation()
        if (pending == null) return

        scheduledDwell = pending
        val remainingMs = (pending.deadlineMs - SystemClock.elapsedRealtime()).coerceAtLeast(0)
        handler.postAtTime({ confirmDwell(pending) }, handlerToken, SystemClock.uptimeMillis() + remainingMs)
    }

    private fun confirmDwell(expected: ReelDwellTracker.PendingDwell) {
        if (scheduledDwell !== expected || dwell.pendingDwell !== expected) return
        scheduledDwell = null
        if (!canTrack()) {
            suspendVisit()
            return
        }

        val frame = InstagramAccessibilitySnapshot.read(rootInActiveWindow, refresh = true, readWindows = { windows })
        val result = parser.parse(INSTAGRAM_PACKAGE) { frame?.snapshot }
        val pager = frame?.pager
        val previous = position
        if (result !is Result.Viewer || frame == null || pager == null || !canTrack()) {
            if (result == Result.NotViewer) clearVisit() else suspendVisit()
            return
        }

        // Only a still-visible pager with uninterrupted positional evidence can reuse a scroll index.
        val next = result.pageIndex?.let { index ->
            previous?.takeIf { it.pager == pager && it.index == index } ?: Position(pager, index)
        } ?: previous?.takeIf {
            it.pager == pager && it.scrollPageIdentity != null && it.scrollPageIdentity == frame.visiblePageIdentity
        }
        if (next == null) {
            suspendVisit()
            return
        }
        position = next
        val now = SystemClock.elapsedRealtime()
        if (previous?.pager != pager) {
            // A rebuilt pager may represent the same visit, but breaks continuous visibility.
            dwell.suspend()
            dwell.observe(next.reelKey, now)
        } else if (dwell.confirm(expected, next.reelKey, now)) {
            countStore.incrementTodayCount()
        }
        schedulePendingDwell()
    }

    private fun canTrack() = connected && power?.isInteractive == true && keyguard?.isKeyguardLocked == false

    private fun watchWindowChanges(watch: Boolean) {
        if (watchingWindows == watch) return
        val info = serviceInfo ?: return
        // Window changes may have no package; widen event delivery only during a pending dwell.
        // Events from other packages are rejected before their source or window tree is read.
        info.packageNames = if (watch) null else arrayOf(INSTAGRAM_PACKAGE)
        info.eventTypes = if (watch) {
            info.eventTypes or AccessibilityEvent.TYPE_WINDOWS_CHANGED
        } else {
            info.eventTypes and AccessibilityEvent.TYPE_WINDOWS_CHANGED.inv()
        }
        // A fast exit and return must not be coalesced into a single notification.
        info.notificationTimeout = if (watch) 0 else 100
        serviceInfo = info
        watchingWindows = watch
    }

    private fun cancelConfirmation() {
        handler.removeCallbacksAndMessages(handlerToken)
        scheduledDwell = null
    }

    private fun suspendVisit() {
        position = null
        dwell.suspend()
        cancelConfirmation()
        watchWindowChanges(false)
    }

    private fun clearVisit() {
        suspendVisit()
        dwell.clear()
    }

    override fun onInterrupt() = suspendVisit()

    override fun onUnbind(intent: Intent?): Boolean {
        disconnect()
        return super.onUnbind(intent)
    }

    override fun onDestroy() {
        disconnect()
        super.onDestroy()
    }

    private fun disconnect() {
        if (connected) unregisterReceiver(screenOff)
        connected = false
        clearVisit()
    }
}

package expo.modules.reeltracker

/** Tracks visits on one caller using timestamps from a monotonic clock. */
internal class ReelDwellTracker {
    // The pager's accessibility node can be rebuilt while the same page stays open.
    data class ReelKey(val windowId: Int, val pageIndex: Int)

    class PendingDwell internal constructor(val reelKey: ReelKey, val deadlineMs: Long)

    private class Visit(val reelKey: ReelKey, var counted: Boolean = false)

    private var visit: Visit? = null

    var pendingDwell: PendingDwell? = null
        private set

    fun observe(reelKey: ReelKey, nowMs: Long) {
        val currentVisit = visit
        if (currentVisit?.reelKey == reelKey) {
            if (currentVisit.counted || pendingDwell != null) return
        } else {
            visit = Visit(reelKey)
        }
        pendingDwell = PendingDwell(reelKey, nowMs + MIN_DWELL_MS)
    }

    /** A gap breaks continuous dwell but preserves whether the current visit already counted. */
    fun suspend() {
        pendingDwell = null
    }

    fun clear() {
        visit = null
        pendingDwell = null
    }

    /** A timeout can confirm only the exact pending dwell that scheduled it. */
    fun confirm(expected: PendingDwell, revalidatedKey: ReelKey?, nowMs: Long): Boolean {
        if (pendingDwell !== expected) return false

        if (revalidatedKey == null) {
            suspend()
            return false
        }
        if (revalidatedKey != expected.reelKey) {
            observe(revalidatedKey, nowMs)
            return false
        }
        if (nowMs < expected.deadlineMs) return false

        checkNotNull(visit).counted = true
        pendingDwell = null
        return true
    }

    private companion object {
        const val MIN_DWELL_MS = 2_000L
    }
}

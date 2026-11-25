package expo.modules.reeltracker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotSame
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class ReelDwellTrackerTest {
    private val tracker = ReelDwellTracker()

    @Test
    fun sameReelConfirmsAtTwoSecondsWithoutAnotherObservation() {
        tracker.observe("a", 100)
        val pending = pendingDwell()

        assertEquals(2_100L, pending.deadlineMs)
        assertFalse(tracker.confirm(pending, "a", 2_099))
        assertSame(pending, tracker.pendingDwell)
        assertTrue(tracker.confirm(pending, "a", 2_100))
        assertFalse(tracker.confirm(pending, "a", 2_101))
    }

    @Test
    fun duplicateSnapshotsKeepTheOriginalDeadlineAndCountOnce() {
        tracker.observe("a", 0)
        val pending = pendingDwell()
        tracker.observe("a", 750)
        tracker.observe("a", 1_999)

        assertSame(pending, tracker.pendingDwell)
        assertTrue(tracker.confirm(pending, "a", 2_000))
        tracker.observe("a", 4_000)
        assertNull(tracker.pendingDwell)
    }

    @Test
    fun quickSkipsOnlyCountTheReelThatStaysLongEnough() {
        tracker.observe("a", 0)
        val first = pendingDwell()
        tracker.observe("b", 1_999)
        val second = pendingDwell()
        tracker.observe("c", 2_500)
        val third = pendingDwell()

        assertFalse(tracker.confirm(first, "c", 2_501))
        assertFalse(tracker.confirm(second, "c", 3_999))
        assertFalse(tracker.confirm(third, "c", 4_499))
        assertTrue(tracker.confirm(third, "c", 4_500))
    }

    @Test
    fun unidentifiableReelAtTimeoutBreaksContinuity() {
        tracker.observe("a", 0)
        val beforeGap = pendingDwell()

        assertFalse(tracker.confirm(beforeGap, null, 2_000))
        assertNull(tracker.pendingDwell)

        tracker.observe("a", 2_300)
        val afterGap = pendingDwell()
        assertNotSame(beforeGap, afterGap)
        assertFalse(tracker.confirm(beforeGap, "a", 4_300))
        assertFalse(tracker.confirm(afterGap, "a", 4_299))
        assertTrue(tracker.confirm(afterGap, "a", 4_300))
    }

    @Test
    fun overlayRestartsAnUncountedDwellAfterItCloses() {
        tracker.observe("a", 0)
        val beforeOverlay = pendingDwell()
        tracker.suspend()
        assertNull(tracker.pendingDwell)

        tracker.observe("a", 1_800)
        val afterOverlay = pendingDwell()
        assertFalse(tracker.confirm(beforeOverlay, "a", 2_000))
        assertFalse(tracker.confirm(afterOverlay, "a", 3_799))
        assertTrue(tracker.confirm(afterOverlay, "a", 3_800))
    }

    @Test
    fun overlayPreservesAConfirmedVisitUntilAnotherReelIsIdentified() {
        tracker.observe("a", 0)
        assertTrue(tracker.confirm(pendingDwell(), "a", 2_000))

        tracker.suspend()
        tracker.observe("a", 5_000)
        assertNull(tracker.pendingDwell)

        tracker.observe("b", 5_500)
        tracker.observe("a", 6_000)
        assertTrue(tracker.confirm(pendingDwell(), "a", 8_000))
    }

    @Test
    fun replacementDiscoveredAtTimeoutStartsAtRevalidation() {
        tracker.observe("a", 0)
        val first = pendingDwell()

        assertFalse(tracker.confirm(first, "b", 2_100))
        val replacement = pendingDwell()
        assertEquals("b", replacement.reelKey)
        assertEquals(4_100L, replacement.deadlineMs)

        assertFalse(tracker.confirm(first, "a", 4_100))
        assertSame(replacement, tracker.pendingDwell)
        assertTrue(tracker.confirm(replacement, "b", 4_100))
    }

    @Test
    fun resetDropsConfirmedVisitAndPendingTimeout() {
        tracker.observe("a", 0)
        assertTrue(tracker.confirm(pendingDwell(), "a", 2_000))
        tracker.clear()

        tracker.observe("a", 3_000)
        val beforeReset = pendingDwell()
        tracker.clear()
        assertNull(tracker.pendingDwell)

        tracker.observe("a", 4_000)
        val afterReset = pendingDwell()
        assertFalse(tracker.confirm(beforeReset, "a", 6_000))
        assertTrue(tracker.confirm(afterReset, "a", 6_000))
    }

    private fun pendingDwell() = checkNotNull(tracker.pendingDwell)
}

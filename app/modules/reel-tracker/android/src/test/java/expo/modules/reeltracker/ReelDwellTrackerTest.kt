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
    private val firstReel = ReelDwellTracker.ReelKey(windowId = 42, pageIndex = 0)
    private val secondReel = firstReel.copy(pageIndex = 1)
    private val thirdReel = firstReel.copy(pageIndex = 2)

    @Test
    fun sameReelConfirmsAtTwoSecondsWithoutAnotherObservation() {
        tracker.observe(firstReel, 100)
        val pending = pendingDwell()

        assertEquals(2_100L, pending.deadlineMs)
        assertFalse(tracker.confirm(pending, firstReel, 2_099))
        assertSame(pending, tracker.pendingDwell)
        assertTrue(tracker.confirm(pending, firstReel, 2_100))
        assertFalse(tracker.confirm(pending, firstReel, 2_101))
    }

    @Test
    fun duplicateSnapshotsKeepTheOriginalDeadlineAndCountOnce() {
        tracker.observe(firstReel, 0)
        val pending = pendingDwell()
        tracker.observe(firstReel, 750)
        tracker.observe(firstReel, 1_999)

        assertSame(pending, tracker.pendingDwell)
        assertTrue(tracker.confirm(pending, firstReel, 2_000))
        tracker.observe(firstReel, 4_000)
        assertNull(tracker.pendingDwell)
    }

    @Test
    fun quickSkipsOnlyCountTheReelThatStaysLongEnough() {
        tracker.observe(firstReel, 0)
        val first = pendingDwell()
        tracker.observe(secondReel, 1_999)
        val second = pendingDwell()
        tracker.observe(thirdReel, 2_500)
        val third = pendingDwell()

        assertFalse(tracker.confirm(first, thirdReel, 2_501))
        assertFalse(tracker.confirm(second, thirdReel, 3_999))
        assertFalse(tracker.confirm(third, thirdReel, 4_499))
        assertTrue(tracker.confirm(third, thirdReel, 4_500))
    }

    @Test
    fun unidentifiableReelAtTimeoutBreaksContinuity() {
        tracker.observe(firstReel, 0)
        val beforeGap = pendingDwell()

        assertFalse(tracker.confirm(beforeGap, null, 2_000))
        assertNull(tracker.pendingDwell)

        tracker.observe(firstReel, 2_300)
        val afterGap = pendingDwell()
        assertNotSame(beforeGap, afterGap)
        assertFalse(tracker.confirm(beforeGap, firstReel, 4_300))
        assertFalse(tracker.confirm(afterGap, firstReel, 4_299))
        assertTrue(tracker.confirm(afterGap, firstReel, 4_300))
    }

    @Test
    fun overlayRestartsAnUncountedDwellAfterItCloses() {
        tracker.observe(firstReel, 0)
        val beforeOverlay = pendingDwell()
        tracker.suspend()
        assertNull(tracker.pendingDwell)

        tracker.observe(firstReel, 1_800)
        val afterOverlay = pendingDwell()
        assertFalse(tracker.confirm(beforeOverlay, firstReel, 2_000))
        assertFalse(tracker.confirm(afterOverlay, firstReel, 3_799))
        assertTrue(tracker.confirm(afterOverlay, firstReel, 3_800))
    }

    @Test
    fun overlayPreservesAConfirmedVisitUntilAnotherReelIsIdentified() {
        tracker.observe(firstReel, 0)
        assertTrue(tracker.confirm(pendingDwell(), firstReel, 2_000))

        tracker.suspend()
        tracker.observe(firstReel.copy(), 5_000)
        assertNull(tracker.pendingDwell)

        tracker.observe(secondReel, 5_500)
        tracker.observe(firstReel, 6_000)
        assertTrue(tracker.confirm(pendingDwell(), firstReel, 8_000))
    }

    @Test
    fun samePageIndexInAnotherViewerWindowStartsANewVisit() {
        tracker.observe(firstReel, 0)
        assertTrue(tracker.confirm(pendingDwell(), firstReel, 2_000))

        val otherWindow = firstReel.copy(windowId = 43)
        tracker.observe(otherWindow, 3_000)
        assertTrue(tracker.confirm(pendingDwell(), otherWindow, 5_000))
    }

    @Test
    fun replacementDiscoveredAtTimeoutStartsAtRevalidation() {
        tracker.observe(firstReel, 0)
        val first = pendingDwell()

        assertFalse(tracker.confirm(first, secondReel, 2_100))
        val replacement = pendingDwell()
        assertEquals(secondReel, replacement.reelKey)
        assertEquals(4_100L, replacement.deadlineMs)

        assertFalse(tracker.confirm(first, firstReel, 4_100))
        assertSame(replacement, tracker.pendingDwell)
        assertTrue(tracker.confirm(replacement, secondReel, 4_100))
    }

    @Test
    fun resetDropsConfirmedVisitAndPendingTimeout() {
        tracker.observe(firstReel, 0)
        assertTrue(tracker.confirm(pendingDwell(), firstReel, 2_000))
        tracker.clear()

        tracker.observe(firstReel, 3_000)
        val beforeReset = pendingDwell()
        tracker.clear()
        assertNull(tracker.pendingDwell)

        tracker.observe(firstReel, 4_000)
        val afterReset = pendingDwell()
        assertFalse(tracker.confirm(beforeReset, firstReel, 6_000))
        assertTrue(tracker.confirm(afterReset, firstReel, 6_000))
    }

    private fun pendingDwell() = checkNotNull(tracker.pendingDwell)
}

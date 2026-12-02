package expo.modules.reeltracker

import expo.modules.reeltracker.InstagramReelParser.Companion.INSTAGRAM_PACKAGE
import expo.modules.reeltracker.InstagramReelParser.Companion.PAGER_RESOURCE_ID
import expo.modules.reeltracker.InstagramReelParser.Node
import expo.modules.reeltracker.InstagramReelParser.Result
import expo.modules.reeltracker.InstagramReelParser.Scroll
import expo.modules.reeltracker.InstagramReelParser.Snapshot
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class InstagramReelParserTest {
    private val parser = InstagramReelParser()
    private val windowId = 42

    @Test
    fun ignoresEventsFromOtherPackagesBeforeReadingTheTree() {
        val result = parser.parse("com.example.other") { error("Snapshot must stay unread") }
        assertEquals(Result.OutsideInstagram, result)
    }

    @Test
    fun changesToControlsAndCollectionSizeDoNotChangeTheCurrentPage() {
        val before = parse(pager(pageIndex = 3), scroll = scroll(pageIndex = 3))
        val controls = Node(children = listOf(Node(), Node(), Node()))
        val after = parse(
            pager(pageIndex = 3, controls = listOf(controls)).copy(collectionSize = 30),
            scroll = scroll(pageIndex = 3).copy(itemCount = 30),
        )

        // The snapshot does not receive captions, likes, durations, or other text.
        assertEquals(Result.Viewer(windowId, 3), before)
        assertEquals(before, after)
        assertNotEquals(before, parse(pager(), scroll = scroll(pageIndex = 4)))
    }

    @Test
    fun confirmsAVisibleCollectionPageWithoutNeedingAScrollEvent() {
        assertEquals(Result.Viewer(windowId, 3), parse(pager(pageIndex = 3)))

        val invalidPager = pager(pageIndex = 3).copy(collectionSize = 2)
        assertEquals(Result.Unknown, parse(invalidPager))
        assertEquals(Result.Unknown, parse(invalidPager, scroll = scroll(3)))

        val ambiguousPager = pager(pageIndex = 3).copy(
            children = pager(pageIndex = 3).children + pager(pageIndex = 4).children,
        )
        assertEquals(Result.Unknown, parse(ambiguousPager))
        assertEquals(Result.Unknown, parse(ambiguousPager, scroll = scroll(3)))
    }

    @Test
    fun ignoresFeedAndProfileGridsEvenIfAnInactivePagerIsPresent() {
        val feed = Node(resourceId = "synthetic-feed", fillsViewport = true)
        val profileGrid = Node(resourceId = "synthetic-profile-grid", fillsViewport = true)
        val hiddenPager = pager().copy(visible = false)

        assertEquals(Result.NotViewer, parse(feed, hiddenPager, scroll = scroll(3)))
        assertEquals(Result.NotViewer, parse(profileGrid))
        assertEquals(Result.NotViewer, parse(pager().copy(resourceId = "other:id/clips_viewer_view_pager")))
    }

    @Test
    fun aShrunkenPagerSuspendsTheVisitWithoutProvingAnExit() {
        val fullScreen = pager(pageIndex = 3)
        val shrunk = fullScreen.copy(fillsViewport = false)

        assertEquals(Result.Viewer(windowId, 3), parse(fullScreen))
        assertEquals(Result.Unknown, parse(shrunk))
        assertEquals(Result.Unknown, parse(shrunk, scroll = scroll(3)))
        assertEquals(Result.NotViewer, parse(Node()))
    }

    @Test
    fun doesNotIdentifyAReelWhenAnOverlayOrAmbiguousRootIsPresent() {
        val modal = Node(modal = true)
        assertEquals(Result.Unknown, parse(pager(), modal, scroll = scroll(3)))
        assertEquals(Result.Unknown, parse(pager(), obscured = true))
        assertEquals(Result.Unknown, parse(pager(), pager()))
        assertEquals(Result.Unknown, parser.parse(INSTAGRAM_PACKAGE) { null })
        assertEquals(Result.Unknown, parser.parse(INSTAGRAM_PACKAGE) {
            Snapshot("com.example.other", windowId, pager())
        })
    }

    @Test
    fun requiresTheActivePagerAndAValidSettledScrollRange() {
        val position = scroll(pageIndex = 3)

        assertEquals(Result.Viewer(windowId, null), parse(pager(), scroll = position.copy(
            sourceResourceId = "synthetic-comments",
        )))
        assertEquals(Result.Unknown, parse(pager(), scroll = position.copy(windowId = 27)))
        assertEquals(Result.Unknown, parse(pager(), scroll = position.copy(fromIndex = 2)))
        assertEquals(Result.Unknown, parse(pager(), scroll = position.copy(itemCount = 3)))
        assertEquals(Result.Unknown, parse(pager(), scroll = scroll(pageIndex = -1)))
        assertEquals(Result.Unknown, parse(pager(pageIndex = 4), scroll = position))
    }

    private fun parse(
        vararg nodes: Node,
        scroll: Scroll? = null,
        obscured: Boolean = false,
    ): Result = parser.parse(INSTAGRAM_PACKAGE) {
        Snapshot(INSTAGRAM_PACKAGE, windowId, Node(children = nodes.toList()), scroll, obscured)
    }

    private fun pager(pageIndex: Int? = null, controls: List<Node> = emptyList()): Node = Node(
        resourceId = PAGER_RESOURCE_ID,
        fillsViewport = true,
        collectionSize = 10,
        children = listOf(Node(fillsViewport = true, collectionItemIndex = pageIndex, children = controls)),
    )

    private fun scroll(pageIndex: Int): Scroll = Scroll(
        sourceResourceId = PAGER_RESOURCE_ID,
        windowId = windowId,
        fromIndex = pageIndex,
        toIndex = pageIndex,
        itemCount = 10,
    )
}

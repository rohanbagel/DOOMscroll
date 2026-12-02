package expo.modules.reeltracker

/** Identifies a position in the active Reels pager using accessibility metadata only. */
internal class InstagramReelParser {
    data class Snapshot(
        val packageName: CharSequence?,
        val windowId: Int,
        val root: Node,
        val scroll: Scroll? = null,
        val obscured: Boolean = false,
    )

    data class Node(
        val resourceId: String? = null,
        val visible: Boolean = true,
        // Relative to the active window for a pager, or to the pager itself for its page.
        val fillsViewport: Boolean = false,
        val modal: Boolean = false,
        val collectionItemIndex: Int? = null,
        val collectionSize: Int? = null,
        val children: List<Node> = emptyList(),
    )

    data class Scroll(
        val sourceResourceId: String?,
        val windowId: Int,
        val fromIndex: Int,
        val toIndex: Int,
        val itemCount: Int,
    )

    sealed interface Result {
        data object OutsideInstagram : Result
        data object NotViewer : Result
        data object Unknown : Result

        // A position identifies the current visit within this pager window. The host owns its lifetime.
        data class Viewer(val windowId: Int, val pageIndex: Int?) : Result
    }

    fun parse(eventPackage: CharSequence?, readSnapshot: () -> Snapshot?): Result {
        if (eventPackage?.toString() != INSTAGRAM_PACKAGE) return Result.OutsideInstagram

        val snapshot = readSnapshot() ?: return Result.Unknown
        if (snapshot.packageName?.toString() != INSTAGRAM_PACKAGE) return Result.Unknown
        if (snapshot.obscured || !snapshot.root.visible || snapshot.windowId < 0) return Result.Unknown

        var pager: Node? = null
        var hasVisiblePager = false
        val pending = ArrayDeque<Node>()
        pending.addLast(snapshot.root)
        while (pending.isNotEmpty()) {
            val node = pending.removeLast()
            if (!node.visible) continue
            if (node.modal) return Result.Unknown
            if (node.resourceId == PAGER_RESOURCE_ID) {
                hasVisiblePager = true
                if (node.fillsViewport) {
                    if (pager != null) return Result.Unknown
                    pager = node
                }
            }
            pending.addAll(node.children)
        }

        // Comments can shrink the pager below the viewport threshold while leaving the Reel open.
        val visiblePager = pager ?: return if (hasVisiblePager) Result.Unknown else Result.NotViewer
        val visiblePages = visiblePager.children.filter { it.visible && it.fillsViewport }
        if (visiblePages.size > 1) return Result.Unknown
        val reportedIndex = visiblePages.singleOrNull()?.collectionItemIndex
        val collectionSize = visiblePager.collectionSize
        if (reportedIndex != null && (reportedIndex < 0 ||
                (collectionSize != null && reportedIndex >= collectionSize))) {
            return Result.Unknown
        }
        val collectionIndex = reportedIndex.takeIf { collectionSize != null }

        val scroll = snapshot.scroll
        if (scroll?.sourceResourceId != PAGER_RESOURCE_ID) {
            return Result.Viewer(snapshot.windowId, collectionIndex)
        }

        if (scroll.windowId != snapshot.windowId || scroll.fromIndex != scroll.toIndex ||
            scroll.toIndex < 0 || scroll.toIndex >= scroll.itemCount ||
            (collectionSize != null && scroll.toIndex >= collectionSize) ||
            (collectionIndex != null && collectionIndex != scroll.toIndex)
        ) {
            return Result.Unknown
        }

        return Result.Viewer(snapshot.windowId, scroll.toIndex)
    }

    companion object {
        const val INSTAGRAM_PACKAGE = "com.instagram.android"

        // Reported for specific Instagram builds by Reel Block and Brainrot. Instagram exposes
        // this as a private view ID, and compatibility has yet to be verified on our target devices.
        const val PAGER_RESOURCE_ID = "$INSTAGRAM_PACKAGE:id/clips_viewer_view_pager"
    }
}

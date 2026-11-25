package expo.modules.reeltracker

import android.graphics.Rect
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo
import expo.modules.reeltracker.InstagramReelParser.Companion.INSTAGRAM_PACKAGE
import expo.modules.reeltracker.InstagramReelParser.Companion.PAGER_RESOURCE_ID
import expo.modules.reeltracker.InstagramReelParser.Node
import expo.modules.reeltracker.InstagramReelParser.Scroll
import expo.modules.reeltracker.InstagramReelParser.Snapshot

@Suppress("DEPRECATION") // Node and window objects are pooled on older Android versions.
internal object InstagramAccessibilitySnapshot {
    data class Pager(val windowId: Int, val nodeIdentity: Int, val bounds: Rect)
    data class Frame(val snapshot: Snapshot, val pager: Pager?, val visiblePageIdentity: Int?)
    data class ScrollEvidence(val scroll: Scroll, val nodeIdentity: Int)

    fun readScroll(event: AccessibilityEvent): ScrollEvidence? {
        if (event.packageName?.toString() != INSTAGRAM_PACKAGE) return null
        val source = event.source ?: return null
        return try {
            if (!source.isInInstagramWindow(event.windowId) || source.viewIdResourceName != PAGER_RESOURCE_ID) {
                return null
            }
            ScrollEvidence(
                Scroll(PAGER_RESOURCE_ID, event.windowId, event.fromIndex, event.toIndex, event.itemCount),
                source.hashCode(),
            )
        } finally {
            source.recycle()
        }
    }

    fun read(
        root: AccessibilityNodeInfo?,
        scroll: ScrollEvidence? = null,
        refresh: Boolean = false,
        readWindows: () -> List<AccessibilityWindowInfo>,
    ): Frame? {
        if (root == null) return null
        return try {
            val windowId = root.windowId
            if (windowId < 0 || !root.isInInstagramWindow(windowId) ||
                (refresh && (!root.refresh() || !root.isInInstagramWindow(windowId)))
            ) return null

            val window = root.window ?: return null
            val layer = window.layer
            val viewport = try {
                if (!window.isActive || !window.isFocused || window.type != AccessibilityWindowInfo.TYPE_APPLICATION) {
                    return null
                }
                Rect().also(window::getBoundsInScreen)
            } finally {
                window.recycle()
            }
            if (viewport.isEmpty) return null

            val reader = TreeReader(windowId, viewport, refresh)
            val tree = reader.read(root, 0) ?: return null
            val pager = reader.pager
            if (scroll != null && (pager == null || scroll.nodeIdentity != pager.nodeIdentity)) return null
            val obscured = pager != null && isObscured(windowId, layer, pager.bounds, readWindows())
            Frame(Snapshot(INSTAGRAM_PACKAGE, windowId, tree, scroll = scroll?.scroll, obscured = obscured),
                pager, reader.visiblePageIdentity)
        } finally {
            root.recycle()
        }
    }

    private fun isObscured(windowId: Int, layer: Int, bounds: Rect, windows: List<AccessibilityWindowInfo>): Boolean {
        // Ignore system bars along the edges; a window covering the interior interrupts dwell.
        val interior = Rect(bounds).apply { inset(width() / 10, height() / 10) }
        val overlay = Rect()
        return try {
            windows.any { window ->
                if (window.id == windowId || window.layer <= layer) return@any false
                window.getBoundsInScreen(overlay)
                !overlay.isEmpty && Rect.intersects(interior, overlay)
            }
        } finally {
            windows.forEach(AccessibilityWindowInfo::recycle)
        }
    }

    private class TreeReader(val windowId: Int, val viewport: Rect, val refresh: Boolean) {
        private var remainingNodes = MAX_NODES
        var pager: Pager? = null
            private set
        var visiblePageIdentity: Int? = null
            private set

        fun read(
            node: AccessibilityNodeInfo,
            depth: Int,
            pageViewport: Rect? = null,
            collection: CollectionAxis? = null,
        ): Node? {
            if (depth > MAX_DEPTH || remainingNodes-- <= 0 || !node.isInInstagramWindow(windowId)) return null
            val isPager = node.viewIdResourceName == PAGER_RESOURCE_ID
            if (refresh && (isPager || pageViewport != null) &&
                (!node.refresh() || !node.isInInstagramWindow(windowId))
            ) return null
            if (!node.isVisibleToUser) return Node(visible = false)

            val bounds = Rect().also(node::getBoundsInScreen)
            val fillsViewport = when {
                isPager -> bounds.covers(viewport, 75)
                pageViewport != null -> bounds.covers(pageViewport, 90)
                else -> false
            }
            val pagerViewport = if (isPager && fillsViewport) {
                pager = Pager(windowId, node.hashCode(), bounds)
                Rect(bounds).apply {
                    if (!intersect(viewport)) return null
                }
            } else null
            val axis = if (pagerViewport != null) node.collectionAxis() else null
            val childCount = node.childCount
            if (childCount > remainingNodes) return null
            val children = ArrayList<Node>(childCount)
            var pageIdentity: Int? = null
            var visiblePages = 0
            for (index in 0 until childCount) {
                val child = node.getChild(index) ?: return null
                try {
                    val childNode = read(child, depth + 1, pagerViewport, axis) ?: return null
                    children.add(childNode)
                    if (pagerViewport != null && childNode.visible && childNode.fillsViewport) {
                        visiblePages++
                        pageIdentity = child.hashCode()
                    }
                } finally {
                    child.recycle()
                }
            }
            if (pagerViewport != null) visiblePageIdentity = pageIdentity.takeIf { visiblePages == 1 }

            return Node(
                resourceId = if (isPager) PAGER_RESOURCE_ID else null,
                fillsViewport = fillsViewport,
                modal = node.className?.toString() in DIALOG_CLASSES,
                collectionItemIndex = collection?.indexOf(node.collectionItemInfo),
                collectionSize = axis?.size,
                children = children,
            )
        }
    }

    private data class CollectionAxis(val size: Int, val vertical: Boolean) {
        fun indexOf(item: AccessibilityNodeInfo.CollectionItemInfo?): Int? = when {
            item == null -> null
            vertical && item.rowSpan == 1 -> item.rowIndex
            !vertical && item.columnSpan == 1 -> item.columnIndex
            else -> null
        }
    }

    private fun AccessibilityNodeInfo.collectionAxis(): CollectionAxis? {
        val info = collectionInfo ?: return null
        return when {
            info.rowCount > 0 && info.columnCount == 1 -> CollectionAxis(info.rowCount, vertical = true)
            info.columnCount > 0 && info.rowCount == 1 -> CollectionAxis(info.columnCount, vertical = false)
            else -> null
        }
    }

    private fun AccessibilityNodeInfo.isInInstagramWindow(windowId: Int) =
        this.windowId == windowId && packageName?.toString() == INSTAGRAM_PACKAGE

    private fun Rect.covers(viewport: Rect, percent: Int): Boolean {
        val intersection = Rect(this)
        return intersection.intersect(viewport) &&
            intersection.width().toLong() * 100 >= viewport.width().toLong() * percent &&
            intersection.height().toLong() * 100 >= viewport.height().toLong() * percent
    }

    private const val MAX_NODES = 192
    private const val MAX_DEPTH = 24
    private val DIALOG_CLASSES = setOf("android.app.Dialog", "android.app.AlertDialog", "android.widget.PopupWindow")
}

package expo.modules.reeltracker

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import android.view.accessibility.AccessibilityManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReelTrackerModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("ReelTracker")

        Function("isAccessibilityEnabled") {
            val context = appContext.reactContext ?: return@Function false
            val manager = context.getSystemService(AccessibilityManager::class.java)
                ?: return@Function false
            val tracker = ComponentName(context, ReelAccessibilityService::class.java)

            manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK)
                .any { service ->
                    val info = service.resolveInfo?.serviceInfo ?: return@any false
                    info.packageName == tracker.packageName && info.name == tracker.className
                }
        }

        Function("openAccessibilitySettings") {
            val context = checkNotNull(appContext.reactContext) { "Android context unavailable" }
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        }

        Function("getTodayReelCount") {
            val context = appContext.reactContext ?: return@Function 0
            ReelCountStore.from(context).getTodayCount()
        }

        Function<Unit>("resetTodayReelCount") {
            val context = appContext.reactContext ?: return@Function
            ReelCountStore.from(context).resetTodayCount()
        }

        Function("getPersonalStats") {
            val context = checkNotNull(appContext.reactContext) { "Android context unavailable" }
            val stats = ReelCountStore.from(context).getPersonalStats()
            mapOf(
                "days" to stats.days.map { day -> mapOf("date" to day.date, "count" to day.count) },
                "historyDays" to stats.historyDays.map { day ->
                    mapOf("date" to day.date, "count" to day.count, "hours" to day.hours)
                },
                "legacyCount" to stats.legacyCount,
            )
        }
    }
}

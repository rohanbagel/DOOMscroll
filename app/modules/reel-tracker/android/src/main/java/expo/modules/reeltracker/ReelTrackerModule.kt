package expo.modules.reeltracker

import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReelTrackerModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("ReelTracker")

        Function("isAccessibilityEnabled") {
            val context = appContext.reactContext ?: return@Function false
            val enabled = Settings.Secure.getInt(
                context.contentResolver,
                Settings.Secure.ACCESSIBILITY_ENABLED, 0
            )
            return@Function enabled == 1
        }

        Function("openAccessibilitySettings") {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            appContext.reactContext?.startActivity(intent)
        }

        Function("getTodayReelCount") {
            val context = appContext.reactContext ?: return@Function 0
            val prefs = context.getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
            return@Function prefs.getInt("today_count", 0)
        }

        Function<Unit>("resetTodayReelCount") {
            val context = appContext.reactContext ?: return@Function
            val prefs = context.getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE)
            prefs.edit().putInt("today_count", 0).apply()
        }
    }
}

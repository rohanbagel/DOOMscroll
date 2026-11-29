package expo.modules.reeltracker

import android.content.Context
import android.content.SharedPreferences
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone

internal class ReelCountStore(
    private val preferences: SharedPreferences,
    private val now: () -> Long = System::currentTimeMillis,
    private val timeZone: () -> TimeZone = TimeZone::getDefault,
) {
    data class DayCount(val date: String, val count: Int, val hours: List<Int>? = null)
    data class PersonalStats(val days: List<DayCount>, val legacyCount: Int, val historyDays: List<DayCount>)

    fun getTodayCount(): Int = synchronized(lock) {
        val key = dayKey(localDate().isoDate())
        migrateLegacyCount()
        preferences.getInt(key, 0)
    }

    fun incrementTodayCount() = synchronized(lock) {
        val local = localTime()
        val date = local.isoDate()
        val key = dayKey(date)
        val hour = hourKey(date, local.get(Calendar.HOUR_OF_DAY))
        migrateLegacyCount()
        preferences.edit()
            .putInt(key, preferences.getInt(key, 0) + 1)
            .putInt(hour, preferences.getInt(hour, 0) + 1)
            .apply()
    }

    fun resetTodayCount() = synchronized(lock) {
        val date = localDate().isoDate()
        migrateLegacyCount()
        val edit = preferences.edit().remove(dayKey(date))
        for (hour in 0..23) edit.remove(hourKey(date, hour))
        edit.apply()
    }

    fun getPersonalStats(): PersonalStats = synchronized(lock) {
        val date = localDate()
        val legacyCount = migrateLegacyCount()
        val historyDays = List(14) {
            val isoDate = date.isoDate()
            val count = preferences.getInt(dayKey(isoDate), 0)
            val hours = if (count > 0) List(24) { hour -> preferences.getInt(hourKey(isoDate, hour), 0) } else null
            DayCount(isoDate, count, hours?.takeIf { it.any { count -> count > 0 } }).also {
                date.add(Calendar.DATE, -1)
            }
        }
        PersonalStats(historyDays.take(7).map { it.copy(hours = null) }, legacyCount, historyDays)
    }

    private fun migrateLegacyCount(): Int {
        if (preferences.contains(LEGACY_COUNT)) return preferences.getInt(LEGACY_COUNT, 0)
        if (!preferences.contains(OLD_TODAY_COUNT)) return 0

        val count = preferences.getInt(OLD_TODAY_COUNT, 0)
        // Keep the original value as a recovery source if the async copy is interrupted.
        preferences.edit().putInt(LEGACY_COUNT, count).apply()
        return count
    }

    private fun localTime(): Calendar = GregorianCalendar(timeZone(), Locale.ROOT).apply { timeInMillis = now() }

    private fun localDate(): Calendar {
        val local = localTime()
        // Perform date arithmetic in UTC after taking the device's local calendar date.
        return GregorianCalendar(UTC, Locale.ROOT).apply {
            clear()
            set(local.get(Calendar.YEAR), local.get(Calendar.MONTH), local.get(Calendar.DAY_OF_MONTH))
        }
    }

    private fun dayKey(date: String) = "reel_count_$date"
    private fun hourKey(date: String, hour: Int) = "reel_hour_${date}_$hour"

    private fun Calendar.isoDate() = String.format(
        Locale.ROOT, "%04d-%02d-%02d", get(Calendar.YEAR), get(Calendar.MONTH) + 1, get(Calendar.DAY_OF_MONTH),
    )

    companion object {
        private const val OLD_TODAY_COUNT = "today_count"
        private const val LEGACY_COUNT = "legacy_count"
        private val UTC = TimeZone.getTimeZone("UTC")
        // The accessibility service and Expo module share these preferences in one process.
        private val lock = Any()

        fun from(context: Context) = ReelCountStore(
            context.getSharedPreferences("doomscroll_prefs", Context.MODE_PRIVATE),
        )
    }
}

package expo.modules.reeltracker

import android.content.SharedPreferences
import java.lang.reflect.Proxy
import java.time.Instant
import java.util.TimeZone
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import org.junit.Assert.assertEquals
import org.junit.Test

class ReelCountStoreTest {
    private val utc = TimeZone.getTimeZone("UTC")
    private var zone = utc
    private var now = Instant.parse("2026-01-01T00:00:00Z").toEpochMilli()

    @Test
    fun recordsLocalHoursAlongsideExistingDailyTotals() {
        zone = TimeZone.getTimeZone("America/Los_Angeles")
        val store = storeWith(mutableMapOf("reel_count_2025-12-31" to 4))
        assertEquals(null, store.getPersonalStats().historyDays.first().hours)

        now = Instant.parse("2026-01-01T07:59:00Z").toEpochMilli()
        store.incrementTodayCount()
        now = Instant.parse("2026-01-01T08:00:00Z").toEpochMilli()
        store.incrementTodayCount()

        val history = store.getPersonalStats().historyDays
        assertEquals(14, history.size)
        assertEquals(1, history[0].hours?.get(0))
        assertEquals(5, history[1].count)
        assertEquals(1, history[1].hours?.sum())
        assertEquals(1, history[1].hours?.get(23))

        store.resetTodayCount()
        val reset = store.getPersonalStats().historyDays
        assertEquals(0, reset[0].count)
        assertEquals(null, reset[0].hours)
        assertEquals(1, reset[1].hours?.get(23))
    }

    @Test
    fun migratesTheUndatedCountOnceAndKeepsTheOriginalValue() {
        val values = mutableMapOf("today_count" to 14)
        val store = storeWith(values)

        store.incrementTodayCount()
        assertEquals(1, store.getTodayCount())
        assertEquals(14, store.getPersonalStats().legacyCount)
        assertEquals(14, values["legacy_count"])
        assertEquals(14, values["today_count"])

        val restarted = storeWith(values)
        assertEquals(14, restarted.getPersonalStats().legacyCount)
        assertEquals(1, restarted.getTodayCount())

        // Simulate a restart from the original persisted data before the copy reached disk.
        val interruptedMigration = storeWith(mutableMapOf("today_count" to 14))
        assertEquals(14, interruptedMigration.getPersonalStats().legacyCount)
        assertEquals(0, interruptedMigration.getTodayCount())
    }

    @Test
    fun rollsOverAtLocalMidnightAndOnlyResetsTheCurrentDate() {
        zone = TimeZone.getTimeZone("America/Los_Angeles")
        val store = storeWith(mutableMapOf("today_count" to 14))
        now = Instant.parse("2026-01-01T07:59:59Z").toEpochMilli()
        repeat(2) { store.incrementTodayCount() }

        now = Instant.parse("2026-01-01T08:00:00Z").toEpochMilli()
        assertEquals(0, store.getTodayCount())
        store.incrementTodayCount()
        assertEquals(1, store.getTodayCount())
        store.resetTodayCount()
        val stats = store.getPersonalStats()

        assertEquals(14, stats.legacyCount)
        assertEquals(
            listOf("2026-01-01", "2025-12-31", "2025-12-30", "2025-12-29", "2025-12-28", "2025-12-27", "2025-12-26"),
            stats.days.map { it.date },
        )
        assertEquals(listOf(0, 2, 0, 0, 0, 0, 0), stats.days.map { it.count })

        now = Instant.parse("2026-01-07T08:00:00Z").toEpochMilli()
        assertEquals(List(7) { 0 }, store.getPersonalStats().days.map { it.count })
        now = Instant.parse("2026-01-01T07:59:59Z").toEpochMilli()
        assertEquals(2, store.getTodayCount())
    }

    @Test
    fun usesTheCurrentTimeZoneAndConsecutiveCalendarDates() {
        now = Instant.parse("2011-12-30T10:01:00Z").toEpochMilli()
        val store = storeWith()
        store.incrementTodayCount()
        assertEquals("2011-12-30", store.getPersonalStats().days.first().date)

        zone = TimeZone.getTimeZone("Pacific/Apia")
        val stats = store.getPersonalStats()
        assertEquals(0, stats.legacyCount)
        assertEquals(ReelCountStore.DayCount("2011-12-31", 0), stats.days[0])
        assertEquals(ReelCountStore.DayCount("2011-12-30", 1), stats.days[1])
        assertEquals(ReelCountStore.DayCount("2011-12-29", 0), stats.days[2])
    }

    @Test
    fun serializesIncrementsAcrossStoreInstances() {
        val values = mutableMapOf("today_count" to 14)
        val serviceStore = storeWith(values)
        val moduleStore = storeWith(values)
        val workers = Executors.newFixedThreadPool(4)
        try {
            workers.invokeAll(List(4) { worker ->
                Callable {
                    val store = if (worker % 2 == 0) serviceStore else moduleStore
                    repeat(100) { store.incrementTodayCount() }
                }
            }).forEach { it.get() }
        } finally {
            workers.shutdownNow()
        }
        val stats = moduleStore.getPersonalStats()
        assertEquals(400, stats.days.first().count)
        assertEquals(14, stats.legacyCount)
    }

    private fun storeWith(values: MutableMap<String, Int> = mutableMapOf()) = ReelCountStore(
        preferencesFor(values), now = { now }, timeZone = { zone },
    )

    private fun preferencesFor(values: MutableMap<String, Int>): SharedPreferences =
        proxy<SharedPreferences> { _, method, args ->
            when (method) {
                "contains" -> values.containsKey(args[0])
                "getInt" -> values[args[0]] ?: args[1]
                "edit" -> editorFor(values)
                else -> error("Unexpected SharedPreferences method $method")
            }
        }

    private fun editorFor(values: MutableMap<String, Int>): SharedPreferences.Editor {
        val updates = mutableMapOf<String, Int?>()
        return proxy<SharedPreferences.Editor> { editor, method, args ->
            when (method) {
                "putInt" -> editor.also { updates[args[0] as String] = args[1] as Int }
                "remove" -> editor.also { updates[args[0] as String] = null }
                "apply" -> updates.forEach { (key, value) ->
                    if (value == null) values.remove(key) else values[key] = value
                }
                else -> error("Unexpected SharedPreferences.Editor method $method")
            }
        }
    }

    private inline fun <reified T : Any> proxy(crossinline invoke: (Any, String, Array<out Any?>) -> Any?): T =
        Proxy.newProxyInstance(T::class.java.classLoader, arrayOf(T::class.java)) { proxy, method, args ->
            invoke(proxy, method.name, args ?: emptyArray())
        } as T
}

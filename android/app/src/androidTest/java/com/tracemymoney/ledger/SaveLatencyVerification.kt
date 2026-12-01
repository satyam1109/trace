package com.tracemymoney.ledger

import android.app.Instrumentation
import android.os.SystemClock
import android.view.View
import android.widget.Button
import android.widget.EditText
import androidx.room.Room
import org.json.JSONObject
import java.util.UUID
import java.util.concurrent.TimeUnit

/** Synthetic-only measurement of the actual popup Save listener, including dismissal. */
object SaveLatencyVerification {
    fun run(test: Instrumentation, repository: LedgerRepository, expect: (Boolean, String) -> Unit) {
        val prefix = "save-latency-${UUID.randomUUID()}-"
        // The outer runner rejects physical hardware. Only these new fixture IDs are removed.
        repository.snapshot() // Open the existing emulator database and complete any migrations.
        val db = Room.databaseBuilder(test.targetContext, LedgerDatabase::class.java, "ledger.db").build()
        val cipher = PayloadCipher()
        val fixtureIds = mutableListOf<String>()
        val preferences = repository.preferences()
        val storedPreferences = db.planning().find("preferences")
        val storedPlan = db.planning().find("finance.live")
        data class Timing(val feedback: Long, val closed: Long)
        fun elapsed(action: () -> Unit): Long {
            val start = SystemClock.elapsedRealtime(); action()
            return SystemClock.elapsedRealtime() - start
        }
        fun until(timeout: Long = 30_000, condition: () -> Boolean) {
            val end = SystemClock.elapsedRealtime() + timeout
            while (!condition()) { check(SystemClock.elapsedRealtime() < end) { "Timed out measuring Save" }; Thread.sleep(10) }
        }
        fun control(activity: PaymentPromptActivity, label: String): View {
            val matches = arrayListOf<View>()
            activity.paymentWindow.decorView.findViewsWithText(matches, label,
                View.FIND_VIEWS_WITH_TEXT or View.FIND_VIEWS_WITH_CONTENT_DESCRIPTION)
            return matches.first { it.contentDescription?.toString() == label || (it as? android.widget.TextView)?.text?.toString() == label }
        }
        fun seed(count: Int, demo: Boolean = false): String {
            var last = ""
            db.runInTransaction {
                repeat(count) {
                    val id = prefix + fixtureIds.size
                    val now = System.currentTimeMillis()
                    val data = JSONObject().put("id", id).put("source", "sms").put("currency", "INR")
                        .put("amountPaise", 100).put("bank", "HDFC Bank").put("account", "1234")
                        .put("method", "UPI").put("recipient", "Synthetic save benchmark")
                        .put("vendorName", "Synthetic save benchmark").put("category", "expense")
                        .put("expenseCategory", "food").put("categorySource", "uncategorised")
                        .put("remarks", "").put("reference", "").put("receivedAt", now)
                        .put("transactionAt", JSONObject.NULL).put("autoSaveAt", now + 5000)
                        .put("confirmed", true).put("demo", demo).put("location", JSONObject.NULL)
                        .put("locationStatus", if (demo) "sample" else "not_requested")
                    db.transactions().insert(StoredTransaction().apply {
                        this.id = id; receivedAt = now; this.demo = demo
                        payload = cipher.encrypt(id, data.toString())
                    })
                    fixtureIds.add(id); last = id
                }
            }
            return last
        }
        fun popupSave(id: String, pause: Long): Timing {
            val activity = test.startActivitySync(PaymentPromptActivity.launchIntent(test.targetContext, id)) as PaymentPromptActivity
            try {
                until { activity.paymentWindow.decorView.hasWindowFocus() }
                // Let the entrance finish before touching the summary.
                Thread.sleep(550)
                test.runOnMainSync { control(activity, "Show payment details").performClick() }
                Thread.sleep(320)
                val note = "Synthetic remarks ${System.nanoTime()}"
                test.runOnMainSync { (control(activity, "Payment remarks") as EditText).setText(note) }
                repository.checkBudgets() // Keep a real full-history calculation off the Save queue.
                if (pause < 0) repository.executor.submit {}.get(30, TimeUnit.SECONDS)
                else if (pause > 0) Thread.sleep(pause)
                val start = SystemClock.elapsedRealtime()
                test.runOnMainSync { (control(activity, "Save") as Button).performClick() }
                until { var visible = false; test.runOnMainSync {
                    val matches = arrayListOf<View>()
                    activity.paymentWindow.decorView.findViewsWithText(matches, "Expense saved", View.FIND_VIEWS_WITH_TEXT)
                    visible = matches.any { it.visibility == View.VISIBLE }
                }; visible }
                val feedback = SystemClock.elapsedRealtime() - start
                check(repository.find(id)?.optString("remarks") == note) { "Save lost the final remarks" }
                check(!activity.isFinishing) { "Success feedback was not visible before closing" }
                until { activity.isFinishing }
                return Timing(feedback, SystemClock.elapsedRealtime() - start)
            } finally {
                test.runOnMainSync { if (!activity.isFinishing) activity.finish() }
                repository.executor.submit {}.get(30, TimeUnit.SECONDS)
                repository.awaitBudgetChecks()
            }
        }
        try {
            val measurementPreferences = JSONObject(preferences.toString())
                .put("theme", preferences.optString("theme", "dark"))
                .put("currency", preferences.optString("currency", "INR"))
                .put("thresholds", preferences.optJSONArray("thresholds") ?: org.json.JSONArray("[70,90,100]"))
                .put("appLock", false).put("paymentPopups", true)
            repository.savePreferences(measurementPreferences)
            val planning = JSONObject(repository.planning(false).toString())
            planning.put("version", 1)
            for (key in listOf("months", "defaults")) if (!planning.has(key)) planning.put(key, JSONObject())
            for (key in listOf("categories", "goals", "contributions", "repayments")) if (!planning.has(key)) planning.put(key, org.json.JSONArray())
            val month = java.text.SimpleDateFormat("yyyy-MM", java.util.Locale.US).format(java.util.Date())
            planning.getJSONObject("months").put("INR:$month", JSONObject().put("budget", 10_000_000_000L)
                .put("limits", JSONObject()).put("savingsTarget", JSONObject.NULL))
            repository.savePlanning(false, planning)
            val live = seed(1)
            val demo = seed(1, true)
            for (added in listOf(0, 250, 500)) {
                val count = db.transactions().all().count { !it.demo }
                val oneRow = elapsed { repository.find(live) }
                val budget = elapsed { repository.checkBudgets() }
                repository.awaitBudgetChecks()
                val demoUpdate = elapsed { repository.update(demo, "Synthetic save benchmark", remarks = "Demo-only measurement") }
                val liveUpdate = elapsed { repository.update(live, "Synthetic save benchmark", remarks = "Live measurement") }
                val immediate = popupSave(live, 0)
                val afterTypingPause = popupSave(live, 350)
                // A one-second pause lets the ordinary draft autosave finish.
                val settled = popupSave(live, 1000)
                expect(true, "Save timing: liveRows=$count addedRows=$added findMs=$oneRow budgetRequestMs=$budget demoUpdateMs=$demoUpdate liveUpdateMs=$liveUpdate popupImmediateMs=${immediate.closed} popupTypingPauseMs=${afterTypingPause.closed} popupOneSecondPauseMs=${settled.closed} feedbackImmediateMs=${immediate.feedback} feedbackTypingPauseMs=${afterTypingPause.feedback} feedbackOneSecondPauseMs=${settled.feedback}")
                if (added < 500) seed(250)
            }
        } finally {
            repository.executor.submit {}.get(30, TimeUnit.SECONDS)
            repository.awaitBudgetChecks()
            db.runInTransaction { fixtureIds.forEach { db.transactions().delete(it) } }
            if (storedPreferences != null) db.planning().save(storedPreferences)
            else db.openHelper.writableDatabase.execSQL("DELETE FROM planning WHERE `key` = 'preferences'")
            if (storedPlan != null) db.planning().save(storedPlan)
            else db.openHelper.writableDatabase.execSQL("DELETE FROM planning WHERE `key` = 'finance.live'")
            db.close()
        }
    }
}

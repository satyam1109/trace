package com.tracemymoney.ledger

import android.app.Instrumentation
import android.app.NotificationManager
import androidx.room.Room
import org.json.JSONArray
import org.json.JSONObject

/** Verifies the asynchronous repository path, not just the notification calculator. */
object BackgroundBudgetVerification {
    fun run(test: Instrumentation, repo: LedgerRepository, expect: (Boolean, String) -> Unit) {
        val context = test.targetContext
        repo.snapshot()
        val db = Room.databaseBuilder(context, LedgerDatabase::class.java, "ledger.db").build()
        val priorPreferences = db.planning().find("preferences")
        val priorPlan = db.planning().find("finance.live")
        val category = "custom_budgetqueue_${System.nanoTime()}"
        val month = java.text.SimpleDateFormat("yyyy-MM", java.util.Locale.US).format(java.util.Date())
        val key = BudgetAlerts.markerKey("INR", month, category, 10000)
        val markers = context.getSharedPreferences("ledger.budgetAlerts", 0)
        var id: String? = null
        try {
            repo.savePreferences(JSONObject().put("theme", "dark").put("currency", "INR").put("name", "")
                .put("alerts", true).put("thresholds", JSONArray("[70,90,100]")).put("appLock", false))
            val plan = JSONObject(repo.planning(false).toString()).put("version", 1)
            for (name in listOf("months", "defaults")) if (!plan.has(name)) plan.put(name, JSONObject())
            for (name in listOf("categories", "goals", "contributions", "repayments")) if (!plan.has(name)) plan.put(name, JSONArray())
            plan.getJSONObject("months").put("INR:$month", JSONObject().put("budget", 10_000_000_000L)
                .put("limits", JSONObject().put(category, 10000)).put("savingsTarget", JSONObject.NULL))
            plan.getJSONArray("categories").put(JSONObject().put("id", category)
                .put("name", "Synthetic budget queue").put("icon", "tag").put("color", "#8F9FC4"))
            repo.savePlanning(false, plan); repo.awaitBudgetChecks()
            val item = repo.createManual(JSONObject().put("amount", "80.00").put("method", "CASH")
                .put("recipient", "Synthetic background budget").put("category", "expense").put("expenseCategory", category)
                .put("remarks", "").put("occurredAt", System.currentTimeMillis()).put("demo", false).put("currency", "INR"))
            id = item.getString("id")
            repo.awaitBudgetChecks()
            expect(markers.getInt(key, 0) == 70, "A committed live expense triggers its category budget alert on the background worker")
            markers.edit().remove(key).commit()
            repo.update(id, "Synthetic background budget", remarks = "Remarks-only edit")
            repo.awaitBudgetChecks()
            expect(!markers.contains(key), "Remarks-only changes do not schedule another budget calculation")
            repo.update(id, "Synthetic background budget", expenseCategory = "other")
            repo.awaitBudgetChecks()
            expect(!markers.contains(key), "Removing an expense from a category uses the latest reduced category total")
            repo.update(id, "Synthetic background budget", expenseCategory = category)
            repo.awaitBudgetChecks()
            expect(markers.getInt(key, 0) == 70, "A category change still recalculates and delivers the correct threshold")
        } finally {
            repo.awaitBudgetChecks()
            id?.let { db.transactions().delete(it) }
            for ((keyName, previous) in listOf("preferences" to priorPreferences, "finance.live" to priorPlan)) {
                if (previous != null) db.planning().save(previous)
                else db.openHelper.writableDatabase.execSQL("DELETE FROM planning WHERE `key` = ?", arrayOf(keyName))
            }
            context.getSystemService(NotificationManager::class.java).cancel(key.hashCode())
            markers.edit().remove(key).commit()
            db.close()
        }
    }
}

package com.tracemymoney.ledger

import android.app.Activity
import android.app.Instrumentation
import android.app.NotificationManager
import android.content.Intent
import android.os.SystemClock
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject
import java.io.FileInputStream

/** Exercises the actual RN switch, encrypted preference and native launch path on the synthetic AVD. */
class PopupControlsVerification(
    private val test: Instrumentation,
    private val repo: LedgerRepository,
    private val expect: (Boolean, String) -> Unit
) {
    private fun shell(command: String) = test.uiAutomation.executeShellCommand(command).use {
        FileInputStream(it.fileDescriptor).use { stream -> stream.readBytes().toString(Charsets.UTF_8) }
    }
    private fun until(timeout: Long = 8000, condition: () -> Boolean): Boolean {
        val end = SystemClock.elapsedRealtime() + timeout
        while (SystemClock.elapsedRealtime() < end) { if (condition()) return true; Thread.sleep(100) }
        return false
    }
    private fun nodes(root: AccessibilityNodeInfo?): List<AccessibilityNodeInfo> = if (root == null) emptyList() else
        listOf(root) + (0 until root.childCount).flatMap { nodes(root.getChild(it)) }
    private fun find(label: String): AccessibilityNodeInfo? {
        val matches = nodes(test.uiAutomation.rootInActiveWindow).filter {
            it.isVisibleToUser && (it.contentDescription?.toString() == label || it.text?.toString() == label)
        }
        return matches.firstOrNull { it.className?.toString()?.endsWith("Switch") == true }
            ?: matches.firstOrNull { it.isCheckable && it.isClickable }
            ?: matches.firstOrNull { it.isClickable } ?: matches.firstOrNull()
    }
    private fun visible(packageName: String) = shell("dumpsys activity activities")
        .split(Regex("\\* Hist\\s+#\\d+:" )).drop(1).any {
            it.substringBefore('\n').contains(" $packageName/") && it.contains("mVisibleRequested=true mVisible=true")
        }
    private fun click(label: String) {
        check(until { find(label) != null }) { "Missing control: $label" }
        var node = find(label)!!
        repeat(6) {
            if (node.isClickable) { check(node.performAction(AccessibilityNodeInfo.ACTION_CLICK)); return }
            node = node.parent ?: error("Control is not clickable: $label")
        }
        error("Control is not clickable: $label")
    }
    private fun finish(activity: Activity) {
        test.runOnMainSync { if (!activity.isFinishing) activity.finish() }
        check(until { activity.isDestroyed })
    }
    fun run() {
        val prior = JSONObject(repo.preferences().toString()).apply {
            if (!has("theme")) put("theme", "dark")
            if (!has("currency")) put("currency", "INR")
            if (!has("name")) put("name", "")
            if (!has("thresholds")) put("thresholds", JSONArray(listOf(70, 90, 100)))
        }
        check(!prior.optBoolean("appLock", false)) { "Synthetic AVD must have app lock disabled" }
        val ids = mutableListOf<String>()
        var host: Activity? = null
        var popup: Activity? = null
        val manager = test.targetContext.getSystemService(NotificationManager::class.java)
        try {
            // Missing new preference must preserve existing users' popup behaviour.
            repo.savePreferences(JSONObject(prior.toString()).apply { remove("paymentPopups") })
            shell("appops set com.tracemymoney SYSTEM_ALERT_WINDOW allow")
            host = test.startActivitySync(Intent(test.targetContext, com.tracemymoney.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            check(until(20000) { find("Home") != null })
            click("Settings"); click("Payment detection")
            expect(until { find("Show payment popups")?.isChecked == true }, "Existing settings default to automatic popups without a data migration")
            click("Show payment popups")
            expect(until { repo.preferences().has("paymentPopups") && !repo.preferences().getBoolean("paymentPopups") }, "The real Android popup switch persists false in the encrypted preferences")
            shell("am start -W -a android.settings.SETTINGS")
            val tx = repo.ingest("VM-HDFCBK", "Your A/c XX1234 debited by INR 240.00 to Popup Controls Cafe via UPI. Ref ${System.nanoTime()}.", System.currentTimeMillis(), true).getJSONObject("transaction")
            val id = tx.getString("id"); ids.add(id)
            val monitor = test.addMonitor(PaymentPromptActivity::class.java.name, null, false)
            try {
                PaymentNotifications.show(test.targetContext, id)
                expect(monitor.waitForActivityWithTimeout(1600) == null, "Popup off prevents the production automatic payment activity from opening")
                expect(repo.find(id)?.getLong("amountPaise") == 24000L, "The payment stays saved when automatic cards are disabled")
                expect(visible("com.android.settings") && !visible("com.tracemymoney"), "Popup off keeps the previous screen visible and MoneyNoted's homepage hidden")
                check(until { manager.activeNotifications.any { it.id == id.hashCode() } }) { "Private notification did not become available" }
                val alert = manager.activeNotifications.firstOrNull { it.id == id.hashCode() }
                expect(alert != null, "Popup off keeps the separate notification fallback")
                test.runOnMainSync { alert!!.notification.contentIntent.send() }
                popup = monitor.waitForActivityWithTimeout(3000) ?: error("Explicit notification review did not open")
                expect(until { find("Show payment details") != null }, "A deliberate notification tap can still review a payment with auto popups off")
                finish(popup!!); popup = null
                // An intent queued just before the preference changed must not show a card.
                popup = test.startActivitySync(PaymentPromptActivity.launchIntent(test.targetContext, id))
                expect(until { popup!!.isDestroyed }, "The native card rechecks the preference and closes a stale automatic launch")
                popup = null
            } finally { test.removeMonitor(monitor) }
            finish(host!!); host = null
            host = test.startActivitySync(Intent(test.targetContext, com.tracemymoney.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            check(until(20000) { find("Settings") != null })
            click("Settings"); click("Payment detection")
            expect(until { find("Show payment popups")?.isChecked == false }, "Popup-off choice survives destroying and reopening the native React Native screen")
            click("Show payment popups")
            expect(until { repo.preferences().optBoolean("paymentPopups", false) }, "The same native switch can re-enable automatic cards")
            shell("am start -W -a android.settings.SETTINGS")
            val enabledMonitor = test.addMonitor(PaymentPromptActivity::class.java.name, null, false)
            try {
                PaymentNotifications.show(test.targetContext, ids.first())
                popup = enabledMonitor.waitForActivityWithTimeout(3000) ?: error("Re-enabled popup did not open")
                expect(until { find("Show payment details") != null }, "Re-enabling restores native automatic payment cards")
            } finally { test.removeMonitor(enabledMonitor) }
        } finally {
            popup?.let { finish(it) }; host?.let { finish(it) }
            ids.forEach { PaymentNotifications.cancel(test.targetContext, it); repo.discard(it) }
            repo.savePreferences(prior)
        }
    }
}

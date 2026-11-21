package com.tracemymoney.ledger

import android.app.Activity
import android.app.Instrumentation
import android.content.Intent
import android.location.Criteria
import android.location.Location
import android.location.LocationManager
import android.os.Bundle
import android.os.SystemClock
import android.view.KeyEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.room.Room
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Actual foreground popup actions and a real synthetic SMS; isolated AVD only. */
object LocationVerification {
    fun run(test: Instrumentation, phase: String, reference: String, repo: LedgerRepository, expect: (Boolean, String) -> Unit) {
        val context = test.targetContext
        fun nodes(root: AccessibilityNodeInfo?): List<AccessibilityNodeInfo> = if (root == null) emptyList() else listOf(root) + (0 until root.childCount).flatMap { nodes(root.getChild(it)) }
        fun find(label: String) = nodes(test.uiAutomation.rootInActiveWindow).firstOrNull { it.isVisibleToUser && (it.contentDescription?.toString() == label || it.text?.toString() == label) }
        fun until(timeout: Long = 10000, check: () -> Boolean): Boolean { val end = SystemClock.elapsedRealtime() + timeout; while (SystemClock.elapsedRealtime() < end) { if (check()) return true; Thread.sleep(100) }; return false }
        fun click(label: String) { check(until { find(label) != null }) { "Missing location control: $label" }; var n = find(label)!!; repeat(5) { if (n.isClickable) { check(n.performAction(AccessibilityNodeInfo.ACTION_CLICK)); return }; n = n.parent ?: error("Cannot click $label") }; error("Cannot click $label") }
        fun shell(command: String) = test.uiAutomation.executeShellCommand(command).use { fd -> android.os.ParcelFileDescriptor.AutoCloseInputStream(fd).use { it.readBytes().toString(Charsets.UTF_8) } }
        fun finish(activity: Activity?) { if (activity != null) { test.runOnMainSync { if (!activity.isFinishing) activity.finish() }; until { activity.isDestroyed } } }
        fun open(id: String): Activity {
            val activity = test.startActivitySync(PaymentPromptActivity.launchIntent(context, id).putExtra("userInitiated", true))
            check(until { (activity as PaymentPromptActivity).paymentWindow.decorView.hasWindowFocus() && find("Show payment details") != null })
            click("Show payment details")
            check(until { find("Add current location") != null })
            return activity
        }
        val prior = JSONObject(repo.preferences().toString()).apply {
            if (!has("theme")) put("theme", "dark")
            if (!has("currency")) put("currency", "INR")
            if (!has("name")) put("name", "")
            if (!has("thresholds")) put("thresholds", JSONArray(listOf(70,90,100)))
        }
        val oldDetection = repo.detectionEnabled
        val legacy = context.getSharedPreferences("ledger.settings", 0)
        val hadLegacy = legacy.contains("locationEnabled"); val oldLegacy = legacy.getBoolean("locationEnabled", false)
        val ids = mutableListOf<String>()
        var host: Activity? = null; var popup: Activity? = null
        val manager = context.getSystemService(LocationManager::class.java)
        var mockAdded = false
        try {
            check(!prior.optBoolean("appLock", false))
            repo.savePreferences(JSONObject(prior.toString()).put("paymentPopups", false))
            host = test.startActivitySync(Intent(context, com.tracemymoney.MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            check(until(20000) { find("Home") != null })
            if (phase == "location-denied") {
                check(!PaymentLocation.foregroundGranted(context))
                val item = repo.ingest("VM-HDFCBK", "Your A/c XX1234 debited by INR 1.00 to Optional Location via UPI. Ref ${System.nanoTime()}.", System.currentTimeMillis(), false).getJSONObject("transaction")
                val id = item.getString("id"); ids.add(id)
                popup = open(id)
                expect(repo.find(id)!!.isNull("location"), "Opening and expanding a payment card does not collect location")
                click("Add current location")
                Thread.sleep(11000)
                expect(!popup!!.isFinishing, "Android location permission pauses the popup countdown beyond ten seconds")
                test.sendKeyDownUpSync(KeyEvent.KEYCODE_BACK)
                expect(until { find("Add current location")?.isEnabled == true }, "Cancelling permission returns to the saved payment with a retry button")
                expect(repo.find(id)!!.let { it.isNull("location") && it.getLong("amountPaise") == 100L }, "Declining location keeps the payment amount and stores no coordinates")
                return
            }
            check(phase == "location" && PaymentLocation.foregroundGranted(context))
            @Suppress("DEPRECATION")
            manager.addTestProvider(LocationManager.NETWORK_PROVIDER, false, false, false, false, true, true, false, Criteria.POWER_LOW, Criteria.ACCURACY_COARSE)
            mockAdded = true
            manager.setTestProviderEnabled(LocationManager.NETWORK_PROVIDER, true)
            val fix = Location(LocationManager.NETWORK_PROVIDER).apply { latitude = 28.6139; longitude = 77.2090; accuracy = 2000f; time = System.currentTimeMillis(); elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos() }
            manager.setTestProviderLocation(LocationManager.NETWORK_PROVIDER, fix)
            repo.detectionEnabled = true
            legacy.edit().putBoolean("locationEnabled", true).commit()
            shell("am start -W -a android.settings.SETTINGS")
            check(reference.matches(Regex("\\d{6,20}")))
            val identity = "HDFC Bank|1234|$reference|32100"
            val id = "sms-" + MessageDigest.getInstance("SHA-256").digest(identity.toByteArray()).joinToString("") { "%02x".format(it) }
            ids.add(id)
            test.sendStatus(0, Bundle().apply { putString("ready", "inject-location-sms") })
            expect(until { repo.find(id) != null }, "An actual emulator SMS broadcast still saves its payment")
            expect(repo.find(id)!!.let { it.isNull("location") && it.getString("locationStatus") == "not_requested" }, "SMS arrival never adds location even when the obsolete automatic-location flag was on")
            manager.setTestProviderLocation(LocationManager.NETWORK_PROVIDER, fix.apply { time = System.currentTimeMillis(); elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos() })
            popup = open(id)
            expect(repo.find(id)!!.isNull("location"), "Even granted location permission does not trigger capture when the popup opens")
            click("Add current location")
            expect(until { repo.find(id)?.optJSONObject("location") != null }, "The user's native popup button attaches one approximate foreground fix")
            val saved = repo.find(id)!!; val loc = saved.getJSONObject("location")
            expect(saved.getLong("amountPaise") == 32100L && loc.getString("source") == "user_request" && loc.getBoolean("approximate"), "Location keeps the payment amount and marks explicit user-request provenance")
            expect(kotlin.math.abs(loc.getDouble("latitude") * 100 - kotlin.math.round(loc.getDouble("latitude") * 100)) < 0.00001 && loc.getDouble("accuracyMeters") >= 1500 && loc.getLong("capturedAt") >= saved.getLong("receivedAt"), "The estimate is rounded and timestamped when added, independently of payment time")
            expect(until { find("Add current location")?.isEnabled == false }, "A saved location is not repeatedly refreshed by the popup")
            repo.update(id, "Location Cafe", "expense", "food", "Keep my note")
            expect(repo.find(id)!!.getJSONObject("location").toString() == loc.toString(), "Editing remarks and category preserves the saved location")
            val db = Room.databaseBuilder(context, LedgerDatabase::class.java, "ledger.db").build()
            try { val payload = db.transactions().find(id)!!.payload; expect(!payload.startsWith("{") && JSONObject(PayloadCipher().decrypt(id,payload)).getJSONObject("location").toString() == loc.toString(), "The explicitly added coordinates persist inside the encrypted payload") } finally { db.close() }
            val latch = CountDownLatch(1); var result: PaymentLocation.Capture? = null
            test.runOnMainSync { PaymentLocation.capture(popup!!, { false }) { result = it; latch.countDown() } }
            check(latch.await(7, TimeUnit.SECONDS))
            expect(result!!.location == null && result!!.status == "foreground_required", "The location helper rejects a non-foreground request before accepting coordinates")
            val cancelled = CountDownLatch(1)
            test.runOnMainSync { PaymentLocation.capture(popup!!, { true }) { result = it; cancelled.countDown() }.cancel() }
            check(cancelled.await(7, TimeUnit.SECONDS))
            expect(result!!.location == null && result!!.status == "cancelled", "Cancelling an unfinished foreground request delivers no coordinates")
            expect(!PaymentLocation.fresh(Location(fix).apply { elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos() - 120_000_000_000L }) && !PaymentLocation.fresh(Location(fix).apply { elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos() + 120_000_000_000L }), "Stale and future fixes are rejected")
            repo.discard(id); repo.attachLocation(id, PaymentLocation.Capture(loc, "captured"))
            expect(repo.find(id) == null, "A late location result cannot recreate a discarded payment")
        } finally {
            finish(popup); finish(host)
            ids.forEach { PaymentNotifications.cancel(context,it); repo.discard(it) }
            repo.detectionEnabled = oldDetection; repo.savePreferences(prior)
            if (hadLegacy) legacy.edit().putBoolean("locationEnabled",oldLegacy).commit() else legacy.edit().remove("locationEnabled").commit()
            if (mockAdded) try { manager.removeTestProvider(LocationManager.NETWORK_PROVIDER) } catch (_: Exception) { }
        }
    }
}

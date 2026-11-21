package com.tracemymoney.ledger

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicBoolean

/** One bounded approximate fix after a user tap; caller cancels on pause/destroy. */
object PaymentLocation {
    data class Capture(val location: JSONObject?, val status: String)
    private val main = Handler(Looper.getMainLooper())
    private const val MAX_FIX_AGE_MS = 30_000L
    private const val TIMEOUT_MS = 5_000L

    fun foregroundGranted(context: Context) = ContextCompat.checkSelfPermission(context,
        Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
    fun servicesEnabled(context: Context): Boolean = try {
        LocationManagerCompat.isLocationEnabled(context.getSystemService(LocationManager::class.java))
    } catch (_: Exception) { false }

    fun capture(activity: Activity, isForeground: () -> Boolean, complete: (Capture) -> Unit): CancellationSignal {
        val request = CancellationSignal()
        // Defer even cached/error results so the caller first owns its cancel handle.
        main.post { captureOnMain(activity, isForeground, request, complete) }
        return request
    }

    @SuppressLint("MissingPermission") // Checked before access and again before accepting a fix.
    private fun captureOnMain(activity: Activity, isForeground: () -> Boolean, request: CancellationSignal, complete: (Capture) -> Unit) {
        val signals = mutableListOf<CancellationSignal>()
        val finished = AtomicBoolean(false)
        var timeout: Runnable? = null
        fun visible() = isForeground() && !activity.isFinishing && !activity.isDestroyed
        fun finish(location: Location?, status: String) {
            if (!finished.compareAndSet(false, true)) return
            timeout?.let { main.removeCallbacks(it) }
            request.setOnCancelListener(null)
            signals.forEach { try { it.cancel() } catch (_: Exception) { } }
            val allowed = visible() && !request.isCanceled && foregroundGranted(activity)
            val accepted = location?.takeIf { allowed && fresh(it) }
            val payload = accepted?.let {
                JSONObject().put("latitude", kotlin.math.round(it.latitude * 100) / 100)
                    .put("longitude", kotlin.math.round(it.longitude * 100) / 100)
                    .put("accuracyMeters", maxOf(1500.0, it.accuracy.toDouble()))
                    .put("fixAt", it.time).put("capturedAt", System.currentTimeMillis())
                    .put("approximate", true).put("source", "user_request")
            }
            complete(Capture(payload, when {
                request.isCanceled -> "cancelled"
                !visible() -> "foreground_required"
                !foregroundGranted(activity) -> "permission_required"
                payload != null -> "captured"
                else -> status
            }))
        }
        // Post instead of finishing within cancel(): changing its listener from
        // inside a CancellationSignal callback could wait on that same callback.
        request.setOnCancelListener { main.post { finish(null, "cancelled") } }
        if (request.isCanceled) { finish(null, "cancelled"); return }
        if (!visible()) { finish(null, "foreground_required"); return }
        if (!foregroundGranted(activity)) { finish(null, "permission_required"); return }
        if (!servicesEnabled(activity)) { finish(null, "services_disabled"); return }
        val manager = activity.getSystemService(LocationManager::class.java)
        try {
            val providers = manager.getProviders(true).filter { it == LocationManager.NETWORK_PROVIDER || it == "fused" }
            if (providers.isEmpty()) { finish(null, "unavailable"); return }
            val recent = providers.mapNotNull { manager.getLastKnownLocation(it) }.filter { fresh(it) }.minByOrNull { it.accuracy }
            if (recent != null) { finish(recent, "unavailable"); return }
            var pending = providers.size
            timeout = Runnable { finish(null, "unavailable") }
            main.postDelayed(timeout!!, TIMEOUT_MS)
            providers.forEach { provider ->
                if (!finished.get()) {
                    val signal = CancellationSignal().also { signals.add(it) }
                    LocationManagerCompat.getCurrentLocation(manager, provider, signal, ContextCompat.getMainExecutor(activity)) { location ->
                        if (location != null && fresh(location)) finish(location, "unavailable")
                        else if (--pending == 0) finish(null, "unavailable")
                    }
                }
            }
        } catch (_: SecurityException) { finish(null, "permission_required") }
        catch (_: Exception) { finish(null, "unavailable") }
    }

    fun fresh(location: Location): Boolean {
        val age = (SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos) / 1_000_000
        return location.latitude.isFinite() && location.longitude.isFinite() &&
            location.latitude in -90.0..90.0 && location.longitude in -180.0..180.0 &&
            location.hasAccuracy() && location.accuracy.isFinite() && location.accuracy >= 0 &&
            location.elapsedRealtimeNanos > 0 && age in 0..MAX_FIX_AGE_MS
    }
}

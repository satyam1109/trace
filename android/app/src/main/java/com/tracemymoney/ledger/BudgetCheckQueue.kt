package com.tracemymoney.ledger

import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

/** One optional calculation worker, separate from durable ledger writes. */
internal class BudgetCheckQueue(
    private val delayMs: Long = 150,
    private val check: (isCurrent: () -> Boolean, publish: (() -> Unit) -> Unit) -> Unit
) : AutoCloseable {
    private val lock = Any()
    private val worker = Executors.newSingleThreadScheduledExecutor { task ->
        Thread(task, "MoneyNoted-budget-check").apply { isDaemon = true; priority = Thread.NORM_PRIORITY - 1 }
    }
    private var revision = 0L
    private var pending: ScheduledFuture<*>? = null

    fun invalidate() = synchronized(lock) {
        revision++
        pending?.cancel(false)
        pending = null
    }

    fun request() = synchronized(lock) {
        revision++
        val requested = revision
        pending?.cancel(false)
        pending = worker.schedule({
            val current = { synchronized(lock) { revision == requested } }
            if (current()) check(current) { action ->
                // A later edit or reset cannot publish a notification from an old snapshot.
                synchronized(lock) { if (revision == requested) action() }
            }
        }, delayMs, TimeUnit.MILLISECONDS)
    }

    internal fun awaitIdle() { synchronized(lock) { pending }?.get(30, TimeUnit.SECONDS) }
    override fun close() { invalidate(); worker.shutdownNow() }
}

package com.tracemymoney.ledger

import java.util.concurrent.Executor

/** Captured immutable drafts survive Activity destruction; queued stale drafts are replaced. */
internal class PopupDraftWriter<T>(
    private val executor: Executor,
    private val persist: (T) -> Unit,
    private val result: (T, Exception?) -> Unit
) {
    private val lock = Any()
    private var pending: T? = null
    private var running = false

    fun submit(draft: T) {
        synchronized(lock) {
            pending = draft
            if (running) return
            running = true
        }
        executor.execute {
            while (true) {
                val next = synchronized(lock) {
                    val value = pending
                    pending = null
                    if (value == null) running = false
                    value
                } ?: break
                val error = try { persist(next); null } catch (e: Exception) { e }
                result(next, error)
            }
        }
    }
}

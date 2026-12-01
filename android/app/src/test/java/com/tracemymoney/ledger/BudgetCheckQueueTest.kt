package com.tracemymoney.ledger

import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

class BudgetCheckQueueTest {
    @Test fun repeatedRequestsAreCombinedIntoOneCalculation() {
        val runs = AtomicInteger()
        BudgetCheckQueue(100) { _, publish -> publish { runs.incrementAndGet() } }.use { queue ->
            repeat(20) { queue.request() }
            queue.awaitIdle()
            assertEquals(1, runs.get())
        }
    }
    @Test fun anOldSnapshotCannotPublishAfterANewerEdit() {
        val started = CountDownLatch(1); val release = CountDownLatch(1)
        val runs = AtomicInteger(); val published = mutableListOf<Int>()
        BudgetCheckQueue(0) { current, publish ->
            val run = runs.incrementAndGet()
            if (run == 1) { started.countDown(); check(release.await(3, TimeUnit.SECONDS)); assertFalse(current()) }
            publish { published.add(run) }
        }.use { queue ->
            queue.request(); assertTrue(started.await(3, TimeUnit.SECONDS))
            queue.request(); release.countDown(); queue.awaitIdle()
            assertEquals(listOf(2), published)
        }
    }
    @Test fun resetInvalidatesACalculationAlreadyInProgress() {
        val started = CountDownLatch(1); val release = CountDownLatch(1); val finished = CountDownLatch(1)
        val published = AtomicInteger()
        BudgetCheckQueue(0) { _, publish ->
            started.countDown(); check(release.await(3, TimeUnit.SECONDS))
            publish { published.incrementAndGet() }; finished.countDown()
        }.use { queue ->
            queue.request(); assertTrue(started.await(3, TimeUnit.SECONDS))
            queue.invalidate(); release.countDown(); assertTrue(finished.await(3, TimeUnit.SECONDS))
            assertEquals(0, published.get())
        }
    }
}

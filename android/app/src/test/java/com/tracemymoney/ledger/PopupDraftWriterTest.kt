package com.tracemymoney.ledger

import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.Executor

class PopupDraftWriterTest {
    @Test fun queuedEditsSaveOnlyTheLatestCapturedDraft() {
        val jobs = mutableListOf<Runnable>()
        val writes = mutableListOf<String>()
        val writer = PopupDraftWriter<String>(Executor { jobs.add(it) }, { writes.add(it) }) { _, error -> assertNull(error) }
        writer.submit("first"); writer.submit("second"); writer.submit("final remarks")
        assertEquals(1, jobs.size)
        jobs.removeAt(0).run()
        assertEquals(listOf("final remarks"), writes)
    }
    @Test fun editsDuringAnActiveWriteAreCoalescedWithoutLosingTheFinalText() {
        val jobs = mutableListOf<Runnable>()
        val writes = mutableListOf<String>()
        lateinit var writer: PopupDraftWriter<String>
        writer = PopupDraftWriter(Executor { jobs.add(it) }, { value ->
            writes.add(value)
            if (value == "first") { writer.submit("intermediate"); writer.submit("last") }
        }) { _, error -> assertNull(error) }
        writer.submit("first"); jobs.removeAt(0).run()
        assertEquals(listOf("first", "last"), writes)
    }
    @Test fun failureIsReportedAndTheSameDraftCanBeRetried() {
        val jobs = mutableListOf<Runnable>()
        val results = mutableListOf<Exception?>()
        var fail = true
        val writer = PopupDraftWriter<String>(Executor { jobs.add(it) }, { if (fail) throw IllegalStateException("Storage unavailable") }) { _, error -> results.add(error) }
        writer.submit("remarks"); jobs.removeAt(0).run()
        assertNotNull(results[0])
        fail = false
        writer.submit("remarks"); jobs.removeAt(0).run()
        assertNull(results[1])
    }
}

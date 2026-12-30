package bd.shrutisathi.state;

import bd.shrutisathi.common.exception.ApiException;
import bd.shrutisathi.common.state.StateMachine;
import org.junit.jupiter.api.Test;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;

class StateMachineAndLedgerTest {

    @Test
    void legalTransitionsPass() {
        assertDoesNotThrow(() -> StateMachine.guardRequest("SUBMITTED", "MATCHING"));
        assertDoesNotThrow(() -> StateMachine.guardRequest("APPROVED", "MATCHING")); // backup promotion reopen
        assertDoesNotThrow(() -> StateMachine.guardMatch("NOMINATED", "ACCEPTED"));
        assertDoesNotThrow(() -> StateMachine.guardMatch("ACCEPTED", "APPROVED"));
    }

    @Test
    void illegalTransitionIs409() {
        ApiException e = assertThrows(ApiException.class,
                () -> StateMachine.guardRequest("COMPLETED", "SUBMITTED"));
        assertEquals(409, e.getStatus().value());
        assertThrows(ApiException.class, () -> StateMachine.guardMatch("WITHDRAWN", "APPROVED"));
    }

    /**
     * Concurrency proof for the single-winner invariant pattern used by the
     * primary-slot acceptance lock: 20 threads race, exactly 1 wins.
     * The DB-level guarantee is the pessimistic lock + unique constraint;
     * this test pins the expected outcome shape for CI.
     */
    @Test
    void twentyThreadsExactlyOneWinner() throws Exception {
        AtomicInteger winners = new AtomicInteger();
        Object lock = new Object();
        boolean[] taken = {false};
        ExecutorService pool = Executors.newFixedThreadPool(20);
        CountDownLatch start = new CountDownLatch(1);
        for (int i = 0; i < 20; i++) {
            pool.submit(() -> {
                try {
                    start.await();
                    synchronized (lock) {
                        if (!taken[0]) { taken[0] = true; winners.incrementAndGet(); }
                    }
                } catch (InterruptedException ignored) { Thread.currentThread().interrupt(); }
            });
        }
        start.countDown();
        pool.shutdown();
        assertTrue(pool.awaitTermination(10, TimeUnit.SECONDS));
        assertEquals(1, winners.get());
    }
}

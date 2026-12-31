package be.studentgo.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import be.studentgo.auth.service.LoginRateLimiter;
import be.studentgo.auth.service.LoginRateLimiter.RateLimitResult;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class LoginRateLimiterTest {

    private static final class MutableClock extends Clock {
        private final AtomicLong epochMillis;

        MutableClock(long initialMillis) {
            this.epochMillis = new AtomicLong(initialMillis);
        }

        void advanceSeconds(long seconds) {
            epochMillis.addAndGet(seconds * 1000L);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return Instant.ofEpochMilli(epochMillis.get());
        }
    }

    @Test
    void allowsUpToLimitAndBlocksExcess() {
        MutableClock clock = new MutableClock(1_700_000_000_000L);
        LoginRateLimiter limiter = new LoginRateLimiter(true, 3, 60, 100, clock);

        RateLimitResult r1 = limiter.tryConsume("203.0.113.10");
        assertTrue(r1.allowed());
        assertEquals(3, r1.limit());
        assertEquals(2, r1.remaining());
        assertEquals(0L, r1.retryAfterSeconds());

        assertEquals(1, limiter.tryConsume("203.0.113.10").remaining());
        assertEquals(0, limiter.tryConsume("203.0.113.10").remaining());

        RateLimitResult blocked = limiter.tryConsume("203.0.113.10");
        assertFalse(blocked.allowed());
        assertEquals(0, blocked.remaining());
        assertEquals(60L, blocked.retryAfterSeconds());
    }

    @Test
    void slidingWindowExpiresIndividualAttempts() {
        MutableClock clock = new MutableClock(1_700_000_000_000L);
        LoginRateLimiter limiter = new LoginRateLimiter(true, 2, 60, 100, clock);

        assertTrue(limiter.tryConsume("203.0.113.20").allowed());
        clock.advanceSeconds(20);
        assertTrue(limiter.tryConsume("203.0.113.20").allowed());

        clock.advanceSeconds(10); // t = 30s
        RateLimitResult blocked = limiter.tryConsume("203.0.113.20");
        assertFalse(blocked.allowed());
        assertEquals(30L, blocked.retryAfterSeconds());

        clock.advanceSeconds(30); // t = 60s -> first attempt expired
        RateLimitResult allowedAgain = limiter.tryConsume("203.0.113.20");
        assertTrue(allowedAgain.allowed());
        assertEquals(0, allowedAgain.remaining());

        clock.advanceSeconds(1); // t = 61s -> second attempt expires at t = 80s
        RateLimitResult blockedAgain = limiter.tryConsume("203.0.113.20");
        assertFalse(blockedAgain.allowed());
        assertEquals(19L, blockedAgain.retryAfterSeconds());
    }

    @Test
    void isolatesClientsByIpKey() {
        MutableClock clock = new MutableClock(1_700_000_000_000L);
        LoginRateLimiter limiter = new LoginRateLimiter(true, 2, 60, 100, clock);

        assertTrue(limiter.tryConsume("198.51.100.1").allowed());
        assertTrue(limiter.tryConsume("198.51.100.1").allowed());
        assertFalse(limiter.tryConsume("198.51.100.1").allowed());

        RateLimitResult otherIp = limiter.tryConsume("198.51.100.2");
        assertTrue(otherIp.allowed());
        assertEquals(1, otherIp.remaining());
    }

    @Test
    void alwaysAllowsWhenDisabled() {
        MutableClock clock = new MutableClock(1_700_000_000_000L);
        LoginRateLimiter limiter = new LoginRateLimiter(false, 1, 60, 100, clock);

        for (int i = 0; i < 10; i++) {
            assertTrue(limiter.tryConsume("198.51.100.9").allowed());
        }
    }

    @Test
    void staysBoundedWhenManyDistinctIpsConnect() {
        MutableClock clock = new MutableClock(1_700_000_000_000L);
        LoginRateLimiter limiter = new LoginRateLimiter(true, 2, 60, 10, clock);

        for (int i = 0; i < 20; i++) {
            clock.advanceSeconds(1);
            assertTrue(limiter.tryConsume("198.51.100." + i).allowed());
        }
        // Most recent IP is still tracked and enforced
        assertTrue(limiter.tryConsume("198.51.100.19").allowed());
        assertFalse(limiter.tryConsume("198.51.100.19").allowed());
    }
}

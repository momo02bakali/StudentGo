package be.studentgo.auth.service;

import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Comparator;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * In-memory per-IP sliding-window rate limiter protecting login endpoints
 * against brute-force attempts and BCrypt CPU exhaustion.
 */
@Service
public class LoginRateLimiter {

    public record RateLimitResult(boolean allowed, int limit, int remaining, long retryAfterSeconds) {}

    private static final class Bucket {
        final Deque<Long> timestamps;
        volatile long lastSeenMillis;

        Bucket(int initialCapacity, long now) {
            this.timestamps = new ArrayDeque<>(initialCapacity);
            this.lastSeenMillis = now;
        }
    }

    private final boolean enabled;
    private final int maxAttempts;
    private final long windowMillis;
    private final int maxTrackedKeys;
    private final Clock clock;
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong requestCount = new AtomicLong();

    @Autowired
    public LoginRateLimiter(
        @Value("${app.rate-limit.login.enabled:true}") boolean enabled,
        @Value("${app.rate-limit.login.max-attempts:10}") int maxAttempts,
        @Value("${app.rate-limit.login.window-seconds:60}") long windowSeconds,
        @Value("${app.rate-limit.login.max-tracked-ips:10000}") int maxTrackedKeys
    ) {
        this(enabled, maxAttempts, windowSeconds, maxTrackedKeys, Clock.systemUTC());
    }

    public LoginRateLimiter(
        boolean enabled,
        int maxAttempts,
        long windowSeconds,
        int maxTrackedKeys,
        Clock clock
    ) {
        this.enabled = enabled;
        this.maxAttempts = Math.max(1, maxAttempts);
        this.windowMillis = Math.max(1L, windowSeconds) * 1000L;
        this.maxTrackedKeys = Math.max(10, maxTrackedKeys);
        this.clock = clock;
    }

    public RateLimitResult tryConsume(String rawKey) {
        if (!enabled) {
            return new RateLimitResult(true, maxAttempts, maxAttempts, 0L);
        }

        String key = (rawKey == null || rawKey.isBlank()) ? "unknown" : rawKey.trim();
        long now = clock.millis();
        long cutoff = now - windowMillis;

        long count = requestCount.incrementAndGet();
        if ((count & 255L) == 0L || buckets.size() >= maxTrackedKeys) {
            evictExpired(cutoff);
        }
        if (buckets.size() >= maxTrackedKeys && !buckets.containsKey(key)) {
            evictLeastRecentlyActive();
        }

        RateLimitResult[] holder = new RateLimitResult[1];
        buckets.compute(key, (k, bucket) -> {
            if (bucket == null) {
                bucket = new Bucket(maxAttempts + 1, now);
            }
            bucket.lastSeenMillis = now;
            while (!bucket.timestamps.isEmpty() && bucket.timestamps.peekFirst() <= cutoff) {
                bucket.timestamps.pollFirst();
            }
            if (bucket.timestamps.size() >= maxAttempts) {
                long oldest = bucket.timestamps.peekFirst();
                long waitMillis = Math.max(1L, (oldest + windowMillis) - now);
                long retryAfterSeconds = (waitMillis + 999L) / 1000L;
                holder[0] = new RateLimitResult(false, maxAttempts, 0, retryAfterSeconds);
            } else {
                bucket.timestamps.addLast(now);
                int remaining = Math.max(0, maxAttempts - bucket.timestamps.size());
                holder[0] = new RateLimitResult(true, maxAttempts, remaining, 0L);
            }
            return bucket;
        });

        return holder[0];
    }

    public void reset() {
        buckets.clear();
    }

    private void evictExpired(long cutoff) {
        for (Map.Entry<String, Bucket> entry : buckets.entrySet()) {
            if (entry.getValue().lastSeenMillis <= cutoff) {
                buckets.computeIfPresent(entry.getKey(), (k, bucket) -> {
                    while (!bucket.timestamps.isEmpty() && bucket.timestamps.peekFirst() <= cutoff) {
                        bucket.timestamps.pollFirst();
                    }
                    return bucket.timestamps.isEmpty() ? null : bucket;
                });
            }
        }
    }

    private void evictLeastRecentlyActive() {
        int toEvict = Math.max(1, maxTrackedKeys / 10);
        List<String> victims = buckets.entrySet().stream()
            .sorted(Comparator.comparingLong(e -> e.getValue().lastSeenMillis))
            .limit(toEvict)
            .map(Map.Entry::getKey)
            .toList();
        victims.forEach(buckets::remove);
    }
}

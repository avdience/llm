export interface RetryConfig {
    maxRetries: number;
    baseDelayMs: number;
}
/**
 * Retry with exponential backoff, then failover.
 *
 * 1. Call primaryFn up to maxRetries+1 times on retryable errors (429, 5xx).
 * 2. If all attempts fail and failoverFn is provided, call failoverFn once.
 * 3. Non-retryable errors (401, 400, etc.) throw immediately.
 */
export declare function withRetry<T>(primaryFn: () => Promise<T>, failoverFn: (() => Promise<T>) | null, config: RetryConfig): Promise<T>;

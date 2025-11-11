/**
 * Retry utility with exponential backoff
 * Provides resilient retry logic for network operations
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  factor?: number;
  jitter?: boolean;
  retryable?: (error: any, attempt?: number) => boolean;
}

const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'retryable'>> & { retryable?: (error: any) => boolean } = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 16000, // 16 seconds
  factor: 2,
  jitter: true,
};

/**
 * Check if an error is retryable
 */
function isRetryableError(error: any): boolean {
  // Network errors (no response)
  if (!error || error.name === 'NetworkError' || error.name === 'TypeError') {
    return true;
  }

  // Fetch errors with status codes
  if (error.status) {
    // Retry on 5xx server errors
    if (error.status >= 500 && error.status < 600) {
      return true;
    }
    // Retry on 408 (Request Timeout) and 429 (Too Many Requests)
    if (error.status === 408 || error.status === 429) {
      return true;
    }
    // Don't retry on 4xx client errors (except 408, 429)
    return false;
  }

  // Timeout errors
  if (error.name === 'TimeoutError' || error.message?.includes('timeout')) {
    return true;
  }

  // Abort errors are not retryable
  if (error.name === 'AbortError') {
    return false;
  }

  // Default: retry on unknown errors
  return true;
}

/**
 * Calculate delay with exponential backoff and optional jitter
 */
function calculateDelay(attempt: number, options: Required<Omit<RetryOptions, 'retryable'>> & { retryable?: (error: any) => boolean }): number {
  const delay = Math.min(
    options.initialDelay * Math.pow(options.factor, attempt),
    options.maxDelay
  );

  if (options.jitter) {
    // Add random jitter (±25%) to prevent thundering herd
    const jitterAmount = delay * 0.25;
    const jitter = (Math.random() * 2 - 1) * jitterAmount;
    return Math.max(0, delay + jitter);
  }

  return delay;
}

/**
 * Retry a function with exponential backoff
 * @param fn - Function to retry (should return a Promise)
 * @param options - Retry configuration options
 * @returns Promise that resolves with the function result or rejects with the last error
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const retryable = options.retryable || isRetryableError;

  let lastError: any;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Check if error is retryable
      // retryable is always a function (either options.retryable or isRetryableError)
      // options.retryable can accept (error, attempt), isRetryableError only accepts (error)
      // Since attempt is optional in the type, we can always pass it
      const shouldRetry = retryable(error, attempt);

      if (!shouldRetry) {
        throw error;
      }

      // Don't wait after the last attempt
      if (attempt < opts.maxRetries) {
        const delay = calculateDelay(attempt, opts);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  // All retries exhausted
  throw lastError;
}


export const IDEMPOTENCY_HEADER = "Idempotency-Key";
export const PAYMENT_TIMEOUT_MS = 30000;

/**
 * Generates a RFC 4122 UUID v4 using Web Crypto API with a secure getRandomValues fallback.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  // Fallback for environments where randomUUID is unavailable
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

/**
 * Builds axios/fetch headers object carrying Idempotency-Key when provided.
 */
export function buildIdempotencyHeaders(
  idempotencyKey?: string,
): Record<string, string> | undefined {
  return idempotencyKey ? { [IDEMPOTENCY_HEADER]: idempotencyKey } : undefined;
}

/**
 * Extracts backend error code from either Axios errors or RTK Query errors.
 */
export function getPaymentErrorCode(err: unknown): string {
  if (!err || typeof err !== "object") return "";
  const anyErr = err as {
    response?: { data?: { error?: { code?: string }; code?: string } };
    data?: { error?: { code?: string }; code?: string };
  };
  return (
    anyErr.response?.data?.error?.code ||
    anyErr.response?.data?.code ||
    anyErr.data?.error?.code ||
    anyErr.data?.code ||
    ""
  );
}

/**
 * Extracts HTTP status code from either Axios errors or RTK Query errors.
 */
export function getPaymentHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const anyErr = err as {
    response?: { status?: number };
    status?: number | string;
  };
  if (typeof anyErr.response?.status === "number") return anyErr.response.status;
  if (typeof anyErr.status === "number") return anyErr.status;
  return undefined;
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });

export interface ExecuteWithIdempotencyOptions {
  key: string;
  maxRetries?: number;
  retryDelayMs?: number;
  onProcessingRetry?: (attempt: number) => void;
  onRotateKey?: () => void;
  onConcurrentConflict?: () => void;
}

/**
 * Executes a payment/refund/reversal mutation with strict Idempotency-Key semantics:
 * - Auto-retries 409 REQUEST_IN_PROGRESS with the SAME key (up to maxRetries).
 * - Keeps the SAME key on network timeouts and 4xx errors (so user can edit/retry safely).
 * - Rotates to a fresh key ONLY after success (200/201) or 409 IDEMPOTENCY_KEY_MISMATCH.
 * - Triggers onConcurrentConflict on CONCURRENT_PAYMENT_CONFLICT / CONCURRENT_DEPOSIT_CONFLICT.
 */
export async function executeWithIdempotency<T>(
  action: (idempotencyKey: string) => Promise<T>,
  options: ExecuteWithIdempotencyOptions,
): Promise<T> {
  const {
    key,
    maxRetries = 3,
    retryDelayMs = 1800,
    onProcessingRetry,
    onRotateKey,
    onConcurrentConflict,
  } = options;

  let attempt = 0;

  while (true) {
    try {
      const result = await action(key);
      // Payment succeeded (including 200/201 with Idempotency-Replayed: true) -> fresh key for next attempt
      onRotateKey?.();
      return result;
    } catch (err: unknown) {
      const status = getPaymentHttpStatus(err);
      const code = getPaymentErrorCode(err);

      // 409 REQUEST_IN_PROGRESS -> auto-retry with the exact same key
      if (status === 409 && code === "REQUEST_IN_PROGRESS" && attempt < maxRetries) {
        attempt += 1;
        onProcessingRetry?.(attempt);
        await wait(retryDelayMs);
        continue;
      }

      // 409 IDEMPOTENCY_KEY_MISMATCH -> generate a fresh key for the user's next attempt
      if (status === 409 && code === "IDEMPOTENCY_KEY_MISMATCH") {
        onRotateKey?.();
      }

      // 409 CONCURRENT_*_CONFLICT -> prompt caller to refresh updated balance
      if (
        status === 409 &&
        (code === "CONCURRENT_PAYMENT_CONFLICT" ||
          code === "CONCURRENT_DEPOSIT_CONFLICT")
      ) {
        onConcurrentConflict?.();
      }

      // Network timeout, connection drop, and 4xx errors keep the same key intentionally
      throw err;
    }
  }
}

/**
 * Returns user-friendly title & message for known payment idempotency/concurrency conflicts,
 * or null if the error is not one of those special conflict codes.
 */
export function describePaymentConflictError(
  err: unknown,
): { title: string; message: string; isConflict: boolean } | null {
  const status = getPaymentHttpStatus(err);
  const code = getPaymentErrorCode(err);

  if (status === 409 && code === "REQUEST_IN_PROGRESS") {
    return {
      title: "Still Processing",
      message:
        "Your payment is still being processed on the server. Please wait a moment and tap Confirm again to check the result safely without double-charging.",
      isConflict: true,
    };
  }

  if (
    status === 409 &&
    (code === "CONCURRENT_PAYMENT_CONFLICT" || code === "CONCURRENT_DEPOSIT_CONFLICT")
  ) {
    return {
      title: "Balance Updated by Another Admin",
      message:
        "Another admin updated this record at the same time. The screen has been refreshed — please verify the updated balance before retrying.",
      isConflict: true,
    };
  }

  if (status === 409 && code === "IDEMPOTENCY_KEY_MISMATCH") {
    return {
      title: "New Attempt Required",
      message:
        "Payment details changed after a previous completed request. A fresh request key has been generated — please review the details and confirm again for a new payment.",
      isConflict: true,
    };
  }

  return null;
}

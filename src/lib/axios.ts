import axios, {
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type QueuedRequest = {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
};

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("residoz_access_token");
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let isRedirectingToLogin = false;
let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: unknown, newAccessToken: string | null) => {
  failedQueue.forEach((prom) => {
    if (error || !newAccessToken) {
      prom.reject(error);
    } else {
      prom.resolve(newAccessToken);
    }
  });
  failedQueue = [];
};

const clearStoredAuth = () => {
  localStorage.removeItem("residoz_access_token");
  localStorage.removeItem("residoz_refresh_token");
  localStorage.removeItem("residoz_user");
  localStorage.removeItem("residoz_profile");
  localStorage.removeItem("residoz_tenant");
};

export const handleSessionExpired = () => {
  if (isRedirectingToLogin) return;
  isRedirectingToLogin = true;

  // Clear all auth tokens and stored credentials
  clearStoredAuth();

  // Broadcast event so App.tsx handles SPA navigation to /login without full reload
  window.dispatchEvent(new CustomEvent("residoz:session_expired"));

  setTimeout(() => {
    isRedirectingToLogin = false;
  }, 2000);
};

const isExpiredTokenMessage = (text: string): boolean => {
  const lower = text.toLowerCase();
  return (
    lower.includes("jwt expired") ||
    lower.includes("invalid or expired access token") ||
    lower.includes("token expired") ||
    lower.includes("session expired")
  );
};

const isAuthEndpointExcludedFromRefresh = (url: string): boolean => {
  return (
    url.includes("/api/auth/login") ||
    url.includes("/api/auth/refresh") ||
    url.includes("/api/auth/logout")
  );
};

const attachBearerToken = (config: AxiosRequestConfig, token: string) => {
  const headers = (config.headers ?? {}) as Record<string, unknown>;
  if (typeof (headers as { set?: (k: string, v: string) => void }).set === "function") {
    (headers as { set: (k: string, v: string) => void }).set(
      "Authorization",
      `Bearer ${token}`,
    );
  } else {
    headers.Authorization = `Bearer ${token}`;
  }
  config.headers = headers as AxiosRequestConfig["headers"];
};

const requestTokenRefresh = async (): Promise<string> => {
  const storedRefreshToken = localStorage.getItem("residoz_refresh_token");
  const hasActiveSession = Boolean(
    storedRefreshToken || localStorage.getItem("residoz_user"),
  );

  if (!hasActiveSession) {
    throw new Error("No active session available to refresh");
  }

  // Use raw axios so refresh never re-enters `api`'s interceptors
  const refreshUrl = baseURL
    ? `${baseURL.replace(/\/$/, "")}/api/auth/refresh`
    : "/api/auth/refresh";

  const response = await axios.post(
    refreshUrl,
    storedRefreshToken ? { refreshToken: storedRefreshToken } : {},
    {
      withCredentials: true,
      headers: { "Content-Type": "application/json" },
      timeout: 15000,
    },
  );

  const payload = response.data;
  if (payload && payload.success === false) {
    throw new Error(payload.message || "Refresh token rejected");
  }

  const newAccessToken: string | undefined =
    payload?.data?.accessToken ?? payload?.accessToken;
  const newRefreshToken: string | undefined =
    payload?.data?.refreshToken ?? payload?.refreshToken;

  if (!newAccessToken) {
    throw new Error("Refresh response did not include an access token");
  }

  localStorage.setItem("residoz_access_token", newAccessToken);
  if (newRefreshToken) {
    localStorage.setItem("residoz_refresh_token", newRefreshToken);
  }

  // Notify App.tsx so Redux auth state stays synchronized without circular imports
  window.dispatchEvent(
    new CustomEvent("residoz:token_refreshed", {
      detail: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    }),
  );

  return newAccessToken;
};

const refreshAndRetryRequest = (
  originalRequest: RetryableRequestConfig,
): Promise<AxiosResponse> => {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      failedQueue.push({ resolve, reject });
    }).then((newAccessToken) => {
      originalRequest._retry = true;
      attachBearerToken(originalRequest, newAccessToken);
      return api(originalRequest);
    });
  }

  originalRequest._retry = true;
  isRefreshing = true;

  return requestTokenRefresh()
    .then((newAccessToken) => {
      processQueue(null, newAccessToken);
      attachBearerToken(originalRequest, newAccessToken);
      return api(originalRequest);
    })
    .catch((refreshError) => {
      processQueue(refreshError, null);
      console.warn(
        "Token refresh failed. Clearing session and redirecting to /login",
      );
      handleSessionExpired();
      return Promise.reject(refreshError);
    })
    .finally(() => {
      isRefreshing = false;
    });
};

api.interceptors.response.use(
  (response) => {
    // Handle backends returning HTTP 200 wrapper with an expired token error
    if (
      response.data &&
      response.data.success === false &&
      typeof response.data.message === "string" &&
      isExpiredTokenMessage(response.data.message)
    ) {
      const originalRequest = response.config as RetryableRequestConfig;
      const url = originalRequest?.url || "";

      if (isAuthEndpointExcludedFromRefresh(url) || originalRequest?._retry) {
        if (!url.includes("/api/auth/login")) {
          handleSessionExpired();
        }
        return response;
      }

      return refreshAndRetryRequest(originalRequest);
    }
    return response;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      const message = typeof data?.message === "string" ? data.message : "";
      const errorText = typeof data?.error === "string" ? data.error : "";
      const originalRequest = error.config as RetryableRequestConfig | undefined;
      const url = originalRequest?.url || "";

      // 1. Account Suspended Check
      const errorCode = data?.error?.code || data?.code;
      if (errorCode === "ACCOUNT_SUSPENDED") {
        console.warn("Account suspended. Clearing session and routing to /login");
        clearStoredAuth();
        window.dispatchEvent(new CustomEvent("residoz:account_suspended"));
        return Promise.reject(error);
      }

      // 2. Subscription Expired Check (Rule 6: Read-Only Preservation)
      if (errorCode === "SUBSCRIPTION_EXPIRED") {
        // Do NOT log the user out - read-only access and data exports are strictly preserved!
        window.dispatchEvent(
          new CustomEvent("residoz:subscription_expired", {
            detail: data?.error?.details || data?.details || null,
          }),
        );
        return Promise.reject(error);
      }

      // 3. Bed Limit Exceeded Check (Rule 2: Zero Data Loss / Upgrade Dialog)
      if (errorCode === "PLAN_BED_LIMIT_EXCEEDED") {
        window.dispatchEvent(
          new CustomEvent("residoz:bed_limit_exceeded", {
            detail: data?.error?.details || data?.details || null,
          }),
        );
        return Promise.reject(error);
      }

      // 4. Property Limit Exceeded Check (Rule 3: Multi-property tier check)
      if (errorCode === "PLAN_PROPERTY_LIMIT_EXCEEDED") {
        window.dispatchEvent(
          new CustomEvent("residoz:property_limit_exceeded", {
            detail: data?.error?.details || data?.details || null,
          }),
        );
        return Promise.reject(error);
      }

      const isSessionExpired =
        status === 401 ||
        isExpiredTokenMessage(message) ||
        isExpiredTokenMessage(errorText);

      if (!isSessionExpired) {
        return Promise.reject(error);
      }

      // Never attempt refresh for login, refresh, or logout endpoints
      if (isAuthEndpointExcludedFromRefresh(url)) {
        if (url.includes("/api/auth/refresh")) {
          handleSessionExpired();
        }
        return Promise.reject(error);
      }

      // Already retried once after refresh — avoid infinite loop and log out cleanly
      if (!originalRequest || originalRequest._retry) {
        console.warn(
          "Session expired after refresh retry. Clearing session and redirecting to /login",
        );
        handleSessionExpired();
        return Promise.reject(error);
      }

      return refreshAndRetryRequest(originalRequest);
    }
    return Promise.reject(error);
  },
);

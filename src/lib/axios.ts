import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL;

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

export const handleSessionExpired = () => {
  if (isRedirectingToLogin) return;
  isRedirectingToLogin = true;

  // Clear all auth tokens and stored credentials
  localStorage.removeItem("residoz_access_token");
  localStorage.removeItem("residoz_refresh_token");
  localStorage.removeItem("residoz_user");
  localStorage.removeItem("residoz_profile");

  // Broadcast event so any active Redux listener can reset state
  window.dispatchEvent(new CustomEvent("residoz:session_expired"));

  // Navigate to login if not already there
  if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }

  setTimeout(() => {
    isRedirectingToLogin = false;
  }, 2000);
};

api.interceptors.response.use(
  (response) => {
    // Check if backend returned a 200 OK wrapper containing an expired token error
    if (
      response.data &&
      response.data.success === false &&
      typeof response.data.message === "string"
    ) {
      const msg = response.data.message.toLowerCase();
      if (
        msg.includes("jwt expired") ||
        msg.includes("invalid or expired access token") ||
        msg.includes("token expired") ||
        msg.includes("session expired")
      ) {
        handleSessionExpired();
      }
    }
    return response;
  },
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      const message = (
        typeof data?.message === "string" ? data.message : ""
      ).toLowerCase();
      const errorText = (
        typeof data?.error === "string" ? data.error : ""
      ).toLowerCase();
      const url = error.config?.url || "";

      // Avoid redirecting when failing login attempt (e.g. wrong password)
      const isLoginRequest = url.includes("/api/auth/login");

      const isSessionExpired =
        status === 401 ||
        message.includes("jwt expired") ||
        message.includes("invalid or expired access token") ||
        message.includes("token expired") ||
        message.includes("session expired") ||
        errorText.includes("jwt expired");

      if (!isLoginRequest && isSessionExpired) {
        console.warn(
          "Session expired or token invalid. Clearing session and redirecting to /login",
        );
        handleSessionExpired();
      }
    }
    return Promise.reject(error);
  },
);

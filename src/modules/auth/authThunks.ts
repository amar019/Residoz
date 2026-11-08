import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

import { loginAPI, logoutAllAPI, logoutAPI } from "./authAPI";

import type {
    LoginCredentials,
    LoginResponseData,
} from "./auth.types";

export const loginThunk = createAsyncThunk<
    LoginResponseData,
    LoginCredentials,
    { rejectValue: string }
>(
    "auth/login",
    async (credentials, { rejectWithValue }) => {
        try {
            const response = await loginAPI(credentials);

            if (!response.success) {
                return rejectWithValue(response.message);
            }

            // Role restriction: Only SUPER_ADMIN and PG_ADMIN are permitted to log in through the admin dashboard
            const userRole = response.data?.user?.role;
            const isAuthorizedAdmin = userRole === "SUPER_ADMIN" || userRole === "PG_ADMIN";

            if (!isAuthorizedAdmin) {
                // Do not persist any tokens or credentials for unauthorized roles
                localStorage.removeItem("residoz_access_token");
                localStorage.removeItem("residoz_refresh_token");
                localStorage.removeItem("residoz_user");
                localStorage.removeItem("residoz_profile");

                return rejectWithValue("Access Denied. This login is only for PG Admins.");
            }

            if (response.data.accessToken) {
                localStorage.setItem("residoz_access_token", response.data.accessToken);
            }
            if (response.data.refreshToken) {
                localStorage.setItem("residoz_refresh_token", response.data.refreshToken);
            }
            localStorage.setItem("residoz_user", JSON.stringify(response.data.user));
            localStorage.setItem("residoz_profile", JSON.stringify(response.data.profile));

            return response.data;
        } catch (error: unknown) {
            localStorage.removeItem("residoz_access_token");
            localStorage.removeItem("residoz_refresh_token");
            localStorage.removeItem("residoz_user");
            localStorage.removeItem("residoz_profile");

            if (axios.isAxiosError(error)) {
                if (error.response?.status === 429) {
                    return rejectWithValue(
                        "Too many requests. Rate limit is 20 requests per 15 minutes. Please wait before retrying.",
                    );
                }
                const message =
                    error.response?.data?.message ??
                    error.message ??
                    "Login failed. Please check your credentials.";

                return rejectWithValue(message);
            }

            return rejectWithValue(
                "An unexpected error occurred. Please try again.",
            );
        }
    },
);

export const logoutThunk = createAsyncThunk<
    void,
    void,
    { rejectValue: string }
>(
    "auth/logout",
    async () => {
        try {
            const refreshToken = localStorage.getItem("residoz_refresh_token") || undefined;
            await logoutAPI(refreshToken);
        } catch (error: unknown) {
            console.error("Logout request error:", error);
        } finally {
            localStorage.removeItem("residoz_access_token");
            localStorage.removeItem("residoz_refresh_token");
            localStorage.removeItem("residoz_user");
            localStorage.removeItem("residoz_profile");
            localStorage.removeItem("residoz_tenant");
        }
    },
);

export const logoutAllThunk = createAsyncThunk<
    void,
    void,
    { rejectValue: string }
>(
    "auth/logoutAll",
    async (_, { rejectWithValue }) => {
        try {
            await logoutAllAPI();
        } catch (error: unknown) {
            if (axios.isAxiosError(error)) {
                return rejectWithValue(
                    error.response?.data?.message ?? "Failed to revoke all sessions",
                );
            }
            return rejectWithValue("Failed to revoke all sessions");
        } finally {
            localStorage.removeItem("residoz_access_token");
            localStorage.removeItem("residoz_refresh_token");
            localStorage.removeItem("residoz_user");
            localStorage.removeItem("residoz_profile");
            localStorage.removeItem("residoz_tenant");
        }
    },
);

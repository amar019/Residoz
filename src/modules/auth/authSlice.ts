import { createSlice } from "@reduxjs/toolkit";
import { loginThunk, logoutThunk, logoutAllThunk } from "./authThunks";
import type {
    AuthUser,
    LoginResponseData,
    UserProfile,
} from "./auth.types";

export interface AuthState {
    user: AuthUser | null;
    profile: UserProfile | null;
    accessToken: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
}

const getStoredItem = <T>(key: string): T | null => {
    try {
        const item = localStorage.getItem(key);
        return item ? (JSON.parse(item) as T) : null;
    } catch {
        return null;
    }
};

const savedToken = localStorage.getItem("residoz_access_token");
const savedRefreshToken = localStorage.getItem("residoz_refresh_token");
const savedUser = getStoredItem<AuthUser>("residoz_user");
const savedProfile = getStoredItem<UserProfile>("residoz_profile");

// Only SUPER_ADMIN and PG_ADMIN are permitted to have authenticated sessions in this portal
const isValidAdmin = Boolean(
    savedUser && (savedUser.role === "SUPER_ADMIN" || savedUser.role === "PG_ADMIN")
);

// If an unauthorized role was stored in localStorage, purge it immediately
if (savedUser && !isValidAdmin) {
    try {
        localStorage.removeItem("residoz_access_token");
        localStorage.removeItem("residoz_refresh_token");
        localStorage.removeItem("residoz_user");
        localStorage.removeItem("residoz_profile");
    } catch {
        // Ignore localStorage restrictions
    }
}

const initialState: AuthState = {
    user: isValidAdmin ? savedUser : null,
    profile: isValidAdmin ? savedProfile : null,
    accessToken: isValidAdmin ? (savedToken || null) : null,
    refreshToken: isValidAdmin ? (savedRefreshToken || null) : null,
    isAuthenticated: Boolean(isValidAdmin && savedToken),
    isLoading: false,
    error: null,
};

const authSlice = createSlice({
    name: "auth",
    initialState,

    reducers: {
        clearAuthError(state) {
            state.error = null;
        },

        setMockAuth(state, action: { payload?: LoginResponseData }) {
            const data: LoginResponseData = action.payload || {
                user: {
                    _id: "65ab1234567890abcdef",
                    mobile: "+919876543210",
                    role: "PG_ADMIN",
                    status: "ACTIVE",
                    tenantId: "65ab999888777",
                    lastLoginAt: new Date().toISOString(),
                },
                profile: {
                    firstName: "John",
                    lastName: "Doe",
                },
                accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demoTokenPayload",
                refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demoRefreshTokenPayload",
            };

            state.user = data.user;
            state.profile = data.profile;
            state.accessToken = data.accessToken || null;
            state.refreshToken = data.refreshToken || null;
            state.isAuthenticated = true;
            state.isLoading = false;
            state.error = null;

            if (data.accessToken) localStorage.setItem("residoz_access_token", data.accessToken);
            if (data.refreshToken) localStorage.setItem("residoz_refresh_token", data.refreshToken);
            localStorage.setItem("residoz_user", JSON.stringify(data.user));
            localStorage.setItem("residoz_profile", JSON.stringify(data.profile));
        },

        clearAuth(state) {
            state.user = null;
            state.profile = null;
            state.accessToken = null;
            state.refreshToken = null;
            state.isAuthenticated = false;
            state.isLoading = false;
            state.error = null;
            localStorage.removeItem("residoz_access_token");
            localStorage.removeItem("residoz_refresh_token");
            localStorage.removeItem("residoz_user");
            localStorage.removeItem("residoz_profile");
            localStorage.removeItem("residoz_tenant");
        },
    },

    extraReducers: (builder) => {
        builder
            // Login
            .addCase(loginThunk.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(loginThunk.fulfilled, (state, action) => {
                const userRole = action.payload.user?.role;
                if (userRole === "SUPER_ADMIN" || userRole === "PG_ADMIN") {
                    state.isLoading = false;
                    state.user = action.payload.user;
                    state.profile = action.payload.profile;
                    state.accessToken = action.payload.accessToken ?? null;
                    state.refreshToken = action.payload.refreshToken ?? null;
                    state.isAuthenticated = true;
                    state.error = null;
                } else {
                    state.isLoading = false;
                    state.user = null;
                    state.profile = null;
                    state.accessToken = null;
                    state.refreshToken = null;
                    state.isAuthenticated = false;
                    state.error = "Access Denied. This login is only for PG Admins.";
                }
            })
            .addCase(loginThunk.rejected, (state, action) => {
                state.isLoading = false;
                state.user = null;
                state.profile = null;
                state.accessToken = null;
                state.refreshToken = null;
                state.isAuthenticated = false;
                state.error = action.payload ?? "Login failed. Please check your credentials.";
            })
            // Logout
            .addCase(logoutThunk.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(logoutThunk.fulfilled, (state) => {
                state.user = null;
                state.profile = null;
                state.accessToken = null;
                state.refreshToken = null;
                state.isAuthenticated = false;
                state.isLoading = false;
                state.error = null;
            })
            .addCase(logoutThunk.rejected, (state) => {
                state.user = null;
                state.profile = null;
                state.accessToken = null;
                state.refreshToken = null;
                state.isAuthenticated = false;
                state.isLoading = false;
            })
            // Logout All
            .addCase(logoutAllThunk.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(logoutAllThunk.fulfilled, (state) => {
                state.user = null;
                state.profile = null;
                state.accessToken = null;
                state.refreshToken = null;
                state.isAuthenticated = false;
                state.isLoading = false;
                state.error = null;
            })
            .addCase(logoutAllThunk.rejected, (state, action) => {
                state.user = null;
                state.profile = null;
                state.accessToken = null;
                state.refreshToken = null;
                state.isAuthenticated = false;
                state.isLoading = false;
                state.error = action.payload ?? null;
            });
    },
});

export const { clearAuthError, clearAuth, setMockAuth } = authSlice.actions;

export default authSlice.reducer;

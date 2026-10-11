import { api } from "../../lib/axios";

import type { ApiResponse } from "../../types/api.types";

import type {
    LoginCredentials,
    LoginResponseData,
    RefreshResponseData,
} from "./auth.types";

export const loginAPI = async (
    credentials: LoginCredentials,
): Promise<ApiResponse<LoginResponseData>> => {
    const response = await api.post<
        ApiResponse<LoginResponseData>
    >("/api/auth/login", credentials);

    return response.data;
};

export const refreshAPI = async (
    refreshToken?: string,
): Promise<ApiResponse<RefreshResponseData>> => {
    const response = await api.post<
        ApiResponse<RefreshResponseData>
    >("/api/auth/refresh", refreshToken ? { refreshToken } : {});

    return response.data;
};

export const logoutAPI = async (
    refreshToken?: string,
): Promise<ApiResponse<null>> => {
    const response = await api.post<ApiResponse<null>>(
        "/api/auth/logout",
        refreshToken ? { refreshToken } : {},
    );

    return response.data;
};

export const logoutAllAPI = async (): Promise<ApiResponse<null>> => {
    const response = await api.post<ApiResponse<null>>("/api/auth/logout-all");

    return response.data;
};

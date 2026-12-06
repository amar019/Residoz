import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type { Property } from "../../types/property.types";
import type { DashboardAnalyticsData } from "../../types/analytics.types";
import { getDashboardAnalyticsAPI } from "./dashboardAPI";
import { getPropertiesAPI } from "../properties/propertyAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export const getCurrentMonthString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export interface DashboardState {
  analyticsData: DashboardAnalyticsData | null;
  properties: Property[];
  propertiesLoaded: boolean;
  isPropertiesLoading: boolean;
  propertiesLastFetchedAt: number | null;
  selectedMonth: string;
  selectedPropertyId: string;
  isInitialLoadDone: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
  loadedParams: { propertyId: string; month: string } | null;
  lastFetchedAt: number | null;
  activeRequestId: string | null;
}

const initialState: DashboardState = {
  analyticsData: null,
  properties: [],
  propertiesLoaded: false,
  isPropertiesLoading: false,
  propertiesLastFetchedAt: null,
  selectedMonth: getCurrentMonthString(),
  selectedPropertyId: "ALL",
  isInitialLoadDone: false,
  isLoading: false,
  isRefreshing: false,
  errorMessage: null,
  loadedParams: null,
  lastFetchedAt: null,
  activeRequestId: null,
};

export const fetchDashboardPropertiesThunk = createAsyncThunk<
  Property[],
  void,
  { rejectValue: string }
>("dashboard/fetchProperties", async (_, { rejectWithValue }) => {
  try {
    const res = await getPropertiesAPI();
    if (res.success && Array.isArray(res.data)) {
      return res.data;
    }
    return [];
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to load properties"));
  }
});

export interface FetchDashboardAnalyticsArg {
  propertyId?: string;
  month?: string;
  isInitial?: boolean;
}

export const fetchDashboardAnalyticsThunk = createAsyncThunk<
  {
    data: DashboardAnalyticsData;
    propertyId: string;
    month: string;
    isInitial: boolean;
  },
  FetchDashboardAnalyticsArg | undefined,
  { rejectValue: string }
>("dashboard/fetchAnalytics", async (arg, { rejectWithValue }) => {
  const isInitial = Boolean(arg?.isInitial);
  const propId = arg?.propertyId ?? "ALL";
  const monthVal = arg?.month ?? "";

  try {
    const res = isInitial
      ? await getDashboardAnalyticsAPI()
      : await getDashboardAnalyticsAPI({
          propertyId: propId !== "ALL" ? propId : undefined,
          month: monthVal.trim() || undefined,
        });

    if (res.success && res.data) {
      const responseMonth =
        res.data.filter?.month || res.data.rent?.month || res.data.month;
      const resolvedMonth = isInitial
        ? responseMonth || getCurrentMonthString()
        : monthVal || responseMonth || getCurrentMonthString();

      return {
        data: res.data,
        propertyId: isInitial ? "ALL" : propId,
        month: resolvedMonth,
        isInitial,
      };
    }

    return rejectWithValue(
      res.message ||
        (isInitial
          ? "Unable to load dashboard analytics."
          : "Unable to refresh dashboard analytics."),
    );
  } catch (err: unknown) {
    return rejectWithValue(
      extractApiErrorMessage(
        err,
        isInitial ? "Failed to load dashboard metrics" : "Failed to refresh dashboard metrics",
      ),
    );
  }
});

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setSelectedMonth(state, action: PayloadAction<string>) {
      state.selectedMonth = action.payload;
    },
    setSelectedPropertyId(state, action: PayloadAction<string>) {
      state.selectedPropertyId = action.payload;
    },
    invalidateDashboardCache(state) {
      state.lastFetchedAt = null;
      state.propertiesLastFetchedAt = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardPropertiesThunk.pending, (state) => {
        state.isPropertiesLoading = true;
      })
      .addCase(fetchDashboardPropertiesThunk.fulfilled, (state, action) => {
        state.isPropertiesLoading = false;
        state.properties = action.payload;
        state.propertiesLoaded = true;
        state.propertiesLastFetchedAt = Date.now();
      })
      .addCase(fetchDashboardPropertiesThunk.rejected, (state) => {
        state.isPropertiesLoading = false;
      })
      .addCase(fetchDashboardAnalyticsThunk.pending, (state, action) => {
        state.activeRequestId = action.meta.requestId;
        state.errorMessage = null;
        if (!state.isInitialLoadDone && !state.analyticsData) {
          state.isLoading = true;
        } else {
          state.isRefreshing = true;
        }
      })
      .addCase(fetchDashboardAnalyticsThunk.fulfilled, (state, action) => {
        if (state.activeRequestId && state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.activeRequestId = null;
        state.isLoading = false;
        state.isRefreshing = false;
        state.errorMessage = null;
        state.analyticsData = action.payload.data;
        state.lastFetchedAt = Date.now();
        state.loadedParams = {
          propertyId: action.payload.propertyId,
          month: action.payload.month,
        };
        if (action.payload.isInitial && !state.isInitialLoadDone) {
          state.selectedMonth = action.payload.month;
          state.isInitialLoadDone = true;
        }
      })
      .addCase(fetchDashboardAnalyticsThunk.rejected, (state, action) => {
        if (state.activeRequestId && state.activeRequestId !== action.meta.requestId) {
          return;
        }
        state.activeRequestId = null;
        state.isLoading = false;
        state.isRefreshing = false;
        state.errorMessage = action.payload || "Failed to load dashboard metrics";
      });
  },
});

export const {
  setSelectedMonth,
  setSelectedPropertyId,
  invalidateDashboardCache,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;

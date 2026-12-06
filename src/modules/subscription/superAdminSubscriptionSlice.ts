import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type {
  AdminSubscriptionSummary,
  AdminPendingPaymentItem,
  CreatePlanDTO,
  UpdatePlanDTO,
  TenantSubscriptionInspectionData,
  SubscriptionPlan,
} from "../../types/subscription.types";
import {
  getAdminSubscriptionSummaryAPI,
  getAdminPendingPaymentsAPI,
  verifyAndActivatePaymentAPI,
  rejectSubscriptionPaymentAPI,
  createSubscriptionPlanAPI,
  updateSubscriptionPlanAPI,
  getTenantSubscriptionDetailsAPI,
  getAdminSubscriptionPlansAPI,
} from "./superAdminSubscriptionAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface SuperAdminSubscriptionState {
  summary: AdminSubscriptionSummary | null;
  pendingPayments: AdminPendingPaymentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  selectedPayment: AdminPendingPaymentItem | null;
  tenantInspection: TenantSubscriptionInspectionData | null;
  tenantSubscriptions: Record<string, TenantSubscriptionInspectionData>;
  plans: SubscriptionPlan[];
  summaryLastFetchedAt: number | null;
  pendingPaymentsLastFetchedAt: number | null;
  plansLastFetchedAt: number | null;
  isLoading: boolean;
  isLoadingPlans: boolean;
  isLoadingInspection: boolean;
  isProcessing: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: SuperAdminSubscriptionState = {
  summary: null,
  pendingPayments: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  },
  selectedPayment: null,
  tenantInspection: null,
  tenantSubscriptions: {},
  plans: [],
  summaryLastFetchedAt: null,
  pendingPaymentsLastFetchedAt: null,
  plansLastFetchedAt: null,
  isLoading: false,
  isLoadingPlans: false,
  isLoadingInspection: false,
  isProcessing: false,
  error: null,
  successMessage: null,
};

export const fetchSubscriptionSummaryThunk = createAsyncThunk(
  "superAdminSubscription/fetchSummary",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getAdminSubscriptionSummaryAPI();
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch subscription summary"));
    }
  },
);

export const fetchPendingPaymentsThunk = createAsyncThunk(
  "superAdminSubscription/fetchPendingPayments",
  async ({ page = 1, limit = 20 }: { page?: number; limit?: number } = {}, { rejectWithValue }) => {
    try {
      const response = await getAdminPendingPaymentsAPI(page, limit);
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch pending payments"));
    }
  },
);

export const verifyPaymentThunk = createAsyncThunk(
  "superAdminSubscription/verifyPayment",
  async (
    { paymentId, adminNotes }: { paymentId: string; adminNotes?: string },
    { rejectWithValue, dispatch },
  ) => {
    try {
      const response = await verifyAndActivatePaymentAPI(paymentId, adminNotes);
      dispatch(fetchPendingPaymentsThunk({ page: 1, limit: 20 }));
      dispatch(fetchSubscriptionSummaryThunk());
      return response;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to verify and activate payment"));
    }
  },
);

export const rejectPaymentThunk = createAsyncThunk(
  "superAdminSubscription/rejectPayment",
  async (
    { paymentId, rejectionReason }: { paymentId: string; rejectionReason: string },
    { rejectWithValue, dispatch },
  ) => {
    try {
      const response = await rejectSubscriptionPaymentAPI(paymentId, rejectionReason);
      dispatch(fetchPendingPaymentsThunk({ page: 1, limit: 20 }));
      dispatch(fetchSubscriptionSummaryThunk());
      return response;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to reject subscription payment"));
    }
  },
);

export const createSubscriptionPlanThunk = createAsyncThunk(
  "superAdminSubscription/createPlan",
  async (planData: CreatePlanDTO, { rejectWithValue, dispatch }) => {
    try {
      const response = await createSubscriptionPlanAPI(planData);
      dispatch(fetchSubscriptionSummaryThunk());
      dispatch(fetchAdminSubscriptionPlansThunk());
      return response;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to create subscription plan"));
    }
  },
);

export const updateSubscriptionPlanThunk = createAsyncThunk(
  "superAdminSubscription/updatePlan",
  async (
    { planId, planData }: { planId: string; planData: UpdatePlanDTO },
    { rejectWithValue, dispatch },
  ) => {
    try {
      const response = await updateSubscriptionPlanAPI(planId, planData);
      dispatch(fetchSubscriptionSummaryThunk());
      dispatch(fetchAdminSubscriptionPlansThunk());
      return response;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to update subscription plan"));
    }
  },
);

export const fetchAdminSubscriptionPlansThunk = createAsyncThunk(
  "superAdminSubscription/fetchPlans",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getAdminSubscriptionPlansAPI();
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch subscription plans"));
    }
  },
);

export const fetchTenantSubscriptionInspectionThunk = createAsyncThunk(
  "superAdminSubscription/fetchTenantInspection",
  async (tenantId: string, { rejectWithValue }) => {
    try {
      const response = await getTenantSubscriptionDetailsAPI(tenantId);
      return response.data;
    } catch (err) {
      return rejectWithValue(
        extractApiErrorMessage(err, "Failed to fetch tenant subscription inspection details"),
      );
    }
  },
);

export const fetchAllTenantSubscriptionsThunk = createAsyncThunk<
  Record<string, TenantSubscriptionInspectionData>,
  string[],
  { rejectValue: string }
>("superAdminSubscription/fetchAllTenantSubscriptions", async (tenantIds) => {
  const results: Record<string, TenantSubscriptionInspectionData> = {};
  await Promise.allSettled(
    tenantIds.map(async (id) => {
      try {
        const res = await getTenantSubscriptionDetailsAPI(id);
        if (res && res.data) {
          results[id] = res.data;
        }
      } catch {
        // Silently continue if a tenant has no subscription records
      }
    }),
  );
  return results;
});

export const superAdminSubscriptionSlice = createSlice({
  name: "superAdminSubscription",
  initialState,
  reducers: {
    setSelectedPayment: (state, action: PayloadAction<AdminPendingPaymentItem | null>) => {
      state.selectedPayment = action.payload;
    },
    clearTenantInspection: (state) => {
      state.tenantInspection = null;
    },
    clearSuperAdminSubscriptionMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // Summary
    builder
      .addCase(fetchSubscriptionSummaryThunk.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSubscriptionSummaryThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.summary = action.payload;
        state.summaryLastFetchedAt = Date.now();
      })
      .addCase(fetchSubscriptionSummaryThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Pending Payments
    builder
      .addCase(fetchPendingPaymentsThunk.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPendingPaymentsThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.pendingPayments = action.payload.payments;
        state.pagination = action.payload.pagination;
        state.pendingPaymentsLastFetchedAt = Date.now();
      })
      .addCase(fetchPendingPaymentsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Verify Payment
    builder
      .addCase(verifyPaymentThunk.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(verifyPaymentThunk.fulfilled, (state, action) => {
        state.isProcessing = false;
        state.successMessage = action.payload.message || "Payment verified and activated successfully.";
        state.selectedPayment = null;
      })
      .addCase(verifyPaymentThunk.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });

    // Reject Payment
    builder
      .addCase(rejectPaymentThunk.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(rejectPaymentThunk.fulfilled, (state, action) => {
        state.isProcessing = false;
        state.successMessage = action.payload.message || "Payment marked as rejected.";
        state.selectedPayment = null;
      })
      .addCase(rejectPaymentThunk.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });

    // Tenant Subscription Inspection
    builder
      .addCase(fetchTenantSubscriptionInspectionThunk.pending, (state) => {
        state.isLoadingInspection = true;
        state.error = null;
      })
      .addCase(fetchTenantSubscriptionInspectionThunk.fulfilled, (state, action) => {
        state.isLoadingInspection = false;
        state.tenantInspection = action.payload;
        if (action.meta.arg) {
          state.tenantSubscriptions[action.meta.arg] = action.payload;
        }
      })
      .addCase(fetchTenantSubscriptionInspectionThunk.rejected, (state, action) => {
        state.isLoadingInspection = false;
        state.error = action.payload as string;
      })
      .addCase(fetchAllTenantSubscriptionsThunk.fulfilled, (state, action) => {
        state.tenantSubscriptions = { ...state.tenantSubscriptions, ...action.payload };
      });

    // Super Admin Subscription Plans (/api/admin/subscriptions/plans)
    builder
      .addCase(fetchAdminSubscriptionPlansThunk.pending, (state) => {
        state.isLoadingPlans = true;
        state.error = null;
      })
      .addCase(fetchAdminSubscriptionPlansThunk.fulfilled, (state, action) => {
        state.isLoadingPlans = false;
        state.plans = action.payload;
        state.plansLastFetchedAt = Date.now();
      })
      .addCase(fetchAdminSubscriptionPlansThunk.rejected, (state, action) => {
        state.isLoadingPlans = false;
        state.error = action.payload as string;
      });

    // Create & Update Plan Tiers
    builder
      .addCase(createSubscriptionPlanThunk.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(createSubscriptionPlanThunk.fulfilled, (state) => {
        state.isProcessing = false;
        state.successMessage = "Plan tier created successfully.";
      })
      .addCase(createSubscriptionPlanThunk.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      })
      .addCase(updateSubscriptionPlanThunk.pending, (state) => {
        state.isProcessing = true;
        state.error = null;
      })
      .addCase(updateSubscriptionPlanThunk.fulfilled, (state) => {
        state.isProcessing = false;
        state.successMessage = "Plan tier updated successfully.";
      })
      .addCase(updateSubscriptionPlanThunk.rejected, (state, action) => {
        state.isProcessing = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSelectedPayment, clearTenantInspection, clearSuperAdminSubscriptionMessages } =
  superAdminSubscriptionSlice.actions;

export default superAdminSubscriptionSlice.reducer;

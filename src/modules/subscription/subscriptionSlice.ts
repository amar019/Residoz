import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type {
  SubscriptionStatusData,
  SubscriptionPlan,
  PaymentIntentData,
  SubmitPaymentDTO,
  SubscriptionPaymentHistoryItem,
} from "../../types/subscription.types";
import {
  getSubscriptionStatusAPI,
  getSubscriptionPlansAPI,
  getPaymentIntentAPI,
  submitPaymentAPI,
  getPaymentHistoryAPI,
} from "./subscriptionAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface SubscriptionState {
  statusData: SubscriptionStatusData | null;
  plans: SubscriptionPlan[];
  paymentIntent: PaymentIntentData | null;
  history: SubscriptionPaymentHistoryItem[];
  selectedPlan: SubscriptionPlan | null;
  statusLastFetchedAt: number | null;
  plansLastFetchedAt: number | null;
  historyLastFetchedAt: number | null;
  isLoading: boolean;
  isSubmittingPayment: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: SubscriptionState = {
  statusData: null,
  plans: [],
  paymentIntent: null,
  history: [],
  selectedPlan: null,
  statusLastFetchedAt: null,
  plansLastFetchedAt: null,
  historyLastFetchedAt: null,
  isLoading: false,
  isSubmittingPayment: false,
  error: null,
  successMessage: null,
};

export const fetchSubscriptionStatusThunk = createAsyncThunk(
  "subscription/fetchStatus",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSubscriptionStatusAPI();
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch subscription status"));
    }
  },
);

export const fetchSubscriptionPlansThunk = createAsyncThunk(
  "subscription/fetchPlans",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getSubscriptionPlansAPI();
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch subscription plans"));
    }
  },
);

export const fetchPaymentIntentThunk = createAsyncThunk(
  "subscription/fetchPaymentIntent",
  async (planId: string, { rejectWithValue }) => {
    try {
      const response = await getPaymentIntentAPI(planId);
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to generate payment intent"));
    }
  },
);

export const submitSubscriptionPaymentThunk = createAsyncThunk(
  "subscription/submitPayment",
  async (dto: SubmitPaymentDTO, { rejectWithValue, dispatch }) => {
    try {
      const response = await submitPaymentAPI(dto);
      // Immediately refresh status & history after submission
      dispatch(fetchSubscriptionStatusThunk());
      dispatch(fetchPaymentHistoryThunk());
      return response;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to submit subscription payment"));
    }
  },
);

export const fetchPaymentHistoryThunk = createAsyncThunk(
  "subscription/fetchPaymentHistory",
  async (_, { rejectWithValue }) => {
    try {
      const response = await getPaymentHistoryAPI();
      return response.data;
    } catch (err) {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch payment history"));
    }
  },
);

export const subscriptionSlice = createSlice({
  name: "subscription",
  initialState,
  reducers: {
    setSelectedPlan: (state, action: PayloadAction<SubscriptionPlan | null>) => {
      state.selectedPlan = action.payload;
    },
    resetPaymentIntent: (state) => {
      state.paymentIntent = null;
    },
    clearSubscriptionMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // Status
    builder
      .addCase(fetchSubscriptionStatusThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSubscriptionStatusThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.statusData = action.payload;
        state.statusLastFetchedAt = Date.now();
      })
      .addCase(fetchSubscriptionStatusThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Plans
    builder
      .addCase(fetchSubscriptionPlansThunk.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchSubscriptionPlansThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.plans = action.payload;
        state.plansLastFetchedAt = Date.now();
      })
      .addCase(fetchSubscriptionPlansThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Payment Intent
    builder
      .addCase(fetchPaymentIntentThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPaymentIntentThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.paymentIntent = action.payload;
      })
      .addCase(fetchPaymentIntentThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // Submit Payment
    builder
      .addCase(submitSubscriptionPaymentThunk.pending, (state) => {
        state.isSubmittingPayment = true;
        state.error = null;
      })
      .addCase(submitSubscriptionPaymentThunk.fulfilled, (state, action) => {
        state.isSubmittingPayment = false;
        state.successMessage =
          action.payload.message || "Payment submitted successfully. Access is pending Super Admin verification.";
        state.paymentIntent = null;
      })
      .addCase(submitSubscriptionPaymentThunk.rejected, (state, action) => {
        state.isSubmittingPayment = false;
        state.error = action.payload as string;
      });

    // History
    builder
      .addCase(fetchPaymentHistoryThunk.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchPaymentHistoryThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.history = action.payload;
        state.historyLastFetchedAt = Date.now();
      })
      .addCase(fetchPaymentHistoryThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const { setSelectedPlan, resetPaymentIntent, clearSubscriptionMessages } =
  subscriptionSlice.actions;

export default subscriptionSlice.reducer;


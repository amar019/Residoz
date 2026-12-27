import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import {
  getEnquiries,
  getEnquiryById,
  respondToEnquiry,
  updateEnquiryStatus,
} from "./enquiriesAPI";
import type {
  Enquiry,
  EnquirySummary,
  EnquiryPagination,
  EnquiryQueryParams,
  EnquiryStatus,
  EnquiryPriority,
  EnquiryResponsePayload,
  EnquiryStatusUpdatePayload,
} from "../../types/enquiry.types";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface EnquiryFilterState {
  propertyId: string;
  status: EnquiryStatus | "ALL";
  category: string;
  priority: EnquiryPriority | "ALL";
  search: string;
  page: number;
  limit: number;
}

export interface EnquiryState {
  enquiries: Enquiry[];
  selectedEnquiry: Enquiry | null;
  summary: EnquirySummary;
  pagination: EnquiryPagination;
  filters: EnquiryFilterState;
  lastFetchedKey: string | null;
  lastFetchedAt: number | null;
  isLoading: boolean;
  isDetailLoading: boolean;
  isSubmittingResponse: boolean;
  isUpdatingStatus: boolean;
  error: string | null;
  detailError: string | null;
  actionSuccess: string | null;
  actionError: string | null;
}

const initialFilters: EnquiryFilterState = {
  propertyId: "ALL",
  status: "ALL",
  category: "ALL",
  priority: "ALL",
  search: "",
  page: 1,
  limit: 20,
};

const initialState: EnquiryState = {
  enquiries: [],
  selectedEnquiry: null,
  summary: {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
  },
  pagination: {
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  },
  filters: initialFilters,
  lastFetchedKey: null,
  lastFetchedAt: null,
  isLoading: false,
  isDetailLoading: false,
  isSubmittingResponse: false,
  isUpdatingStatus: false,
  error: null,
  detailError: null,
  actionSuccess: null,
  actionError: null,
};

// 1. Fetch Enquiries List
export const fetchEnquiriesThunk = createAsyncThunk<
  {
    enquiries: Enquiry[];
    summary: EnquirySummary;
    pagination: EnquiryPagination;
  },
  EnquiryQueryParams | undefined,
  { rejectValue: string }
>("enquiry/fetchEnquiries", async (params, { rejectWithValue }) => {
  try {
    const res = await getEnquiries(params);
    return res.data;
  } catch (err: unknown) {
    const message = extractApiErrorMessage(err, "Failed to load enquiries");
    return rejectWithValue(message);
  }
});

// 2. Fetch Enquiry Detail
export const fetchEnquiryDetailThunk = createAsyncThunk<
  Enquiry,
  string,
  { rejectValue: string }
>("enquiry/fetchEnquiryDetail", async (enquiryId, { rejectWithValue }) => {
  try {
    const res = await getEnquiryById(enquiryId);
    return res.data;
  } catch (err: unknown) {
    const message = extractApiErrorMessage(err, "Failed to load enquiry details");
    return rejectWithValue(message);
  }
});

// 3. Respond to Enquiry
export const respondToEnquiryThunk = createAsyncThunk<
  Enquiry,
  { enquiryId: string; payload: EnquiryResponsePayload },
  { rejectValue: string }
>("enquiry/respondToEnquiry", async ({ enquiryId, payload }, { rejectWithValue }) => {
  try {
    const res = await respondToEnquiry(enquiryId, payload);
    return res.data;
  } catch (err: unknown) {
    const message = extractApiErrorMessage(err, "Failed to post response");
    return rejectWithValue(message);
  }
});

// 4. Update Enquiry Status
export const updateEnquiryStatusThunk = createAsyncThunk<
  Enquiry,
  { enquiryId: string; payload: EnquiryStatusUpdatePayload },
  { rejectValue: string }
>("enquiry/updateEnquiryStatus", async ({ enquiryId, payload }, { rejectWithValue }) => {
  try {
    const res = await updateEnquiryStatus(enquiryId, payload);
    return res.data;
  } catch (err: unknown) {
    const message = extractApiErrorMessage(err, "Failed to update enquiry status");
    return rejectWithValue(message);
  }
});

export const enquirySlice = createSlice({
  name: "enquiry",
  initialState,
  reducers: {
    setFilterPropertyId: (state, action: PayloadAction<string>) => {
      state.filters.propertyId = action.payload;
      state.filters.page = 1;
    },
    setFilterStatus: (state, action: PayloadAction<EnquiryStatus | "ALL">) => {
      state.filters.status = action.payload;
      state.filters.page = 1;
    },
    setFilterCategory: (state, action: PayloadAction<string>) => {
      state.filters.category = action.payload;
      state.filters.page = 1;
    },
    setFilterPriority: (state, action: PayloadAction<EnquiryPriority | "ALL">) => {
      state.filters.priority = action.payload;
      state.filters.page = 1;
    },
    setFilterSearch: (state, action: PayloadAction<string>) => {
      state.filters.search = action.payload;
      state.filters.page = 1;
    },
    setPaginationPage: (state, action: PayloadAction<number>) => {
      state.filters.page = Math.max(1, action.payload);
    },
    setPaginationLimit: (state, action: PayloadAction<number>) => {
      state.filters.limit = Math.min(100, Math.max(1, action.payload));
      state.filters.page = 1;
    },
    resetFilters: (state) => {
      // Preserve globally selected PG propertyId when resetting local enquiry filters
      state.filters = {
        ...initialFilters,
        propertyId: state.filters.propertyId,
      };
    },
    setSelectedEnquiry: (state, action: PayloadAction<Enquiry | null>) => {
      state.selectedEnquiry = action.payload;
      state.detailError = null;
    },
    clearActionFeedback: (state) => {
      state.actionSuccess = null;
      state.actionError = null;
    },
  },
  extraReducers: (builder) => {
    // fetchEnquiriesThunk
    builder
      .addCase(fetchEnquiriesThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchEnquiriesThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.enquiries = action.payload.enquiries;
        state.summary = action.payload.summary;
        state.pagination = action.payload.pagination;
        state.lastFetchedKey = JSON.stringify(action.meta.arg || {});
        state.lastFetchedAt = Date.now();
        state.error = null;
      })
      .addCase(fetchEnquiriesThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to load enquiries";
      });

    // fetchEnquiryDetailThunk
    builder
      .addCase(fetchEnquiryDetailThunk.pending, (state) => {
        state.isDetailLoading = true;
        state.detailError = null;
      })
      .addCase(fetchEnquiryDetailThunk.fulfilled, (state, action) => {
        state.isDetailLoading = false;
        state.selectedEnquiry = action.payload;
        state.detailError = null;

        // Also update the item in the list if present
        const index = state.enquiries.findIndex((e) => e._id === action.payload._id);
        if (index !== -1) {
          state.enquiries[index] = action.payload;
        }
      })
      .addCase(fetchEnquiryDetailThunk.rejected, (state, action) => {
        state.isDetailLoading = false;
        state.detailError = action.payload || "Failed to load enquiry details";
      });

    // respondToEnquiryThunk
    builder
      .addCase(respondToEnquiryThunk.pending, (state) => {
        state.isSubmittingResponse = true;
        state.actionError = null;
        state.actionSuccess = null;
      })
      .addCase(respondToEnquiryThunk.fulfilled, (state, action) => {
        state.isSubmittingResponse = false;
        state.actionSuccess = "Response sent successfully";
        state.selectedEnquiry = action.payload;

        const index = state.enquiries.findIndex((e) => e._id === action.payload._id);
        if (index !== -1) {
          state.enquiries[index] = action.payload;
        }
      })
      .addCase(respondToEnquiryThunk.rejected, (state, action) => {
        state.isSubmittingResponse = false;
        state.actionError = action.payload || "Failed to submit response";
      });

    // updateEnquiryStatusThunk
    builder
      .addCase(updateEnquiryStatusThunk.pending, (state) => {
        state.isUpdatingStatus = true;
        state.actionError = null;
        state.actionSuccess = null;
      })
      .addCase(updateEnquiryStatusThunk.fulfilled, (state, action) => {
        state.isUpdatingStatus = false;
        state.actionSuccess = `Enquiry status changed to ${action.payload.status}`;
        state.selectedEnquiry = action.payload;

        const index = state.enquiries.findIndex((e) => e._id === action.payload._id);
        if (index !== -1) {
          state.enquiries[index] = action.payload;
        }
      })
      .addCase(updateEnquiryStatusThunk.rejected, (state, action) => {
        state.isUpdatingStatus = false;
        state.actionError = action.payload || "Failed to update status";
      });
  },
});

export const {
  setFilterPropertyId,
  setFilterStatus,
  setFilterCategory,
  setFilterPriority,
  setFilterSearch,
  setPaginationPage,
  setPaginationLimit,
  resetFilters,
  setSelectedEnquiry,
  clearActionFeedback,
} = enquirySlice.actions;

export default enquirySlice.reducer;

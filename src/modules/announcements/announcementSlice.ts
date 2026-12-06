import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit";
import type {
  Announcement,
  AnnouncementPagination,
  AnnouncementQueryParams,
  CreateAnnouncementDTO,
  CreateAnnouncementResponseData,
  UpdateAnnouncementDTO,
} from "../../types/announcement.types";
import {
  getPgAnnouncementsAPI,
  createAnnouncementAPI,
  updateAnnouncementAPI,
  deleteAnnouncementAPI,
} from "./announcementsAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface AnnouncementState {
  announcements: Announcement[];
  pagination: AnnouncementPagination;
  filters: AnnouncementQueryParams;
  lastFetchedKey: string | null;
  lastFetchedAt: number | null;
  isLoading: boolean;
  isActionLoading: boolean;
  error: string | null;
  selectedAnnouncement: Announcement | null;
}

const initialPagination: AnnouncementPagination = {
  total: 0,
  page: 1,
  limit: 20,
  totalPages: 1,
};

const initialFilters: AnnouncementQueryParams = {
  page: 1,
  limit: 20,
  propertyId: "ALL",
  category: "ALL",
  isActive: "ALL",
  isPinned: "ALL",
  search: "",
};

const initialState: AnnouncementState = {
  announcements: [],
  pagination: initialPagination,
  filters: initialFilters,
  lastFetchedKey: null,
  lastFetchedAt: null,
  isLoading: false,
  isActionLoading: false,
  error: null,
  selectedAnnouncement: null,
};

/**
 * Fetch paginated announcements for current tenant
 */
export const fetchPgAnnouncementsThunk = createAsyncThunk(
  "announcements/fetchList",
  async (overrideFilters: Partial<AnnouncementQueryParams> | undefined, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { announcements: AnnouncementState };
      const mergedFilters: AnnouncementQueryParams = {
        ...state.announcements.filters,
        ...overrideFilters,
      };

      const response = await getPgAnnouncementsAPI(mergedFilters);
      return response.data;
    } catch (err) {
      return rejectWithValue(
        extractApiErrorMessage(err, "Failed to load announcements")
      );
    }
  }
);

/**
 * Create a new announcement
 */
export const createAnnouncementThunk = createAsyncThunk<
  CreateAnnouncementResponseData,
  CreateAnnouncementDTO
>("announcements/create", async (payload, { rejectWithValue }) => {
  try {
    const response = await createAnnouncementAPI(payload);
    return response.data;
  } catch (err) {
    return rejectWithValue(
      extractApiErrorMessage(err, "Failed to publish notice")
    );
  }
});

/**
 * Update an existing announcement
 */
export const updateAnnouncementThunk = createAsyncThunk<
  Announcement,
  { id: string; payload: UpdateAnnouncementDTO }
>("announcements/update", async ({ id, payload }, { rejectWithValue }) => {
  try {
    const response = await updateAnnouncementAPI(id, payload);
    return response.data;
  } catch (err) {
    return rejectWithValue(
      extractApiErrorMessage(err, "Failed to update notice")
    );
  }
});

/**
 * Delete an announcement permanently
 */
export const deleteAnnouncementThunk = createAsyncThunk<string, string>(
  "announcements/delete",
  async (id, { rejectWithValue }) => {
    try {
      await deleteAnnouncementAPI(id);
      return id;
    } catch (err) {
      return rejectWithValue(
        extractApiErrorMessage(err, "Failed to delete notice")
      );
    }
  }
);

const announcementSlice = createSlice({
  name: "announcements",
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<AnnouncementQueryParams>>) => {
      state.filters = {
        ...state.filters,
        ...action.payload,
        // Reset to page 1 on filter changes unless page is explicitly specified
        page: action.payload.page ?? 1,
      };
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.filters.page = action.payload;
    },
    resetFilters: (state) => {
      state.filters = initialFilters;
    },
    setSelectedAnnouncement: (state, action: PayloadAction<Announcement | null>) => {
      state.selectedAnnouncement = action.payload;
    },
    clearAnnouncementError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch List
      .addCase(fetchPgAnnouncementsThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPgAnnouncementsThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.announcements = action.payload.announcements;
        state.pagination = action.payload.pagination;
        state.lastFetchedKey = JSON.stringify({
          ...state.filters,
          ...(action.meta.arg || {}),
        });
        state.lastFetchedAt = Date.now();
      })
      .addCase(fetchPgAnnouncementsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Create Announcement
      .addCase(createAnnouncementThunk.pending, (state) => {
        state.isActionLoading = true;
        state.error = null;
      })
      .addCase(createAnnouncementThunk.fulfilled, (state, action) => {
        state.isActionLoading = false;
        const newDoc = action.payload.announcement;
        // Prepend to list
        state.announcements = [newDoc, ...state.announcements];
        state.pagination.total += 1;
      })
      .addCase(createAnnouncementThunk.rejected, (state, action) => {
        state.isActionLoading = false;
        state.error = action.payload as string;
      })

      // Update Announcement
      .addCase(updateAnnouncementThunk.pending, (state) => {
        state.isActionLoading = true;
        state.error = null;
      })
      .addCase(updateAnnouncementThunk.fulfilled, (state, action) => {
        state.isActionLoading = false;
        const updated = action.payload;
        state.announcements = state.announcements.map((item) =>
          item._id === updated._id ? { ...item, ...updated } : item
        );
        if (state.selectedAnnouncement?._id === updated._id) {
          state.selectedAnnouncement = { ...state.selectedAnnouncement, ...updated };
        }
      })
      .addCase(updateAnnouncementThunk.rejected, (state, action) => {
        state.isActionLoading = false;
        state.error = action.payload as string;
      })

      // Delete Announcement
      .addCase(deleteAnnouncementThunk.pending, (state) => {
        state.isActionLoading = true;
        state.error = null;
      })
      .addCase(deleteAnnouncementThunk.fulfilled, (state, action) => {
        state.isActionLoading = false;
        const deletedId = action.payload;
        state.announcements = state.announcements.filter((item) => item._id !== deletedId);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
        if (state.selectedAnnouncement?._id === deletedId) {
          state.selectedAnnouncement = null;
        }
      })
      .addCase(deleteAnnouncementThunk.rejected, (state, action) => {
        state.isActionLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setFilters,
  setPage,
  resetFilters,
  setSelectedAnnouncement,
  clearAnnouncementError,
} = announcementSlice.actions;

export default announcementSlice.reducer;


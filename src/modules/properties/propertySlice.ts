import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import {
  getPropertiesAPI,
  getPropertyByIdAPI,
  createPropertyAPI,
  updatePropertyAPI,
  updatePropertyStatusAPI,
  deletePropertyAPI,
  getPropertyDashboardAPI,
} from "./propertyAPI";
import type {
  Property,
  CreatePropertyDTO,
  UpdatePropertyDTO,
  PropertyQueryParams,
  PropertyStatus,
  PGType,
  PropertyDashboardStats,
} from "../../types/property.types";

export interface PropertyState {
  properties: Property[];
  selectedProperty: Property | null;
  currentDashboard: PropertyDashboardStats | null;
  statusFilter: PropertyStatus | "ALL";
  pgTypeFilter: PGType | "ALL";
  searchQuery: string;
  isLoading: boolean;
  isSubmitting: boolean;
  isDashboardLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: PropertyState = {
  properties: [],
  selectedProperty: null,
  currentDashboard: null,
  statusFilter: "ALL",
  pgTypeFilter: "ALL",
  searchQuery: "",
  isLoading: false,
  isSubmitting: false,
  isDashboardLoading: false,
  error: null,
  successMessage: null,
};

// 1. GET /api/pg/properties
export const fetchPropertiesThunk = createAsyncThunk<
  Property[],
  PropertyQueryParams | undefined,
  { rejectValue: string }
>("property/fetchProperties", async (params, { rejectWithValue }) => {
  try {
    const res = await getPropertiesAPI(params);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to load properties",
    );
  }
});

// 2. GET /api/pg/properties/:propertyId
export const fetchPropertyByIdThunk = createAsyncThunk<
  Property,
  string,
  { rejectValue: string }
>("property/fetchPropertyById", async (propertyId, { rejectWithValue }) => {
  try {
    const res = await getPropertyByIdAPI(propertyId);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to fetch property details",
    );
  }
});

// 3. POST /api/pg/properties
export const createPropertyThunk = createAsyncThunk<
  Property,
  CreatePropertyDTO,
  { rejectValue: string }
>("property/createProperty", async (payload, { rejectWithValue }) => {
  try {
    const res = await createPropertyAPI(payload);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to create property",
    );
  }
});

// 4. PATCH /api/pg/properties/:propertyId
export const updatePropertyThunk = createAsyncThunk<
  Property,
  { propertyId: string; payload: UpdatePropertyDTO },
  { rejectValue: string }
>("property/updateProperty", async ({ propertyId, payload }, { rejectWithValue }) => {
  try {
    const res = await updatePropertyAPI(propertyId, payload);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update property",
    );
  }
});

// 5. PATCH /api/pg/properties/:propertyId/status
export const updatePropertyStatusThunk = createAsyncThunk<
  Property,
  { propertyId: string; status: PropertyStatus },
  { rejectValue: string }
>("property/updatePropertyStatus", async ({ propertyId, status }, { rejectWithValue }) => {
  try {
    const res = await updatePropertyStatusAPI(propertyId, status);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update property status",
    );
  }
});

// 6. DELETE /api/pg/properties/:propertyId
export const deletePropertyThunk = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("property/deleteProperty", async (propertyId, { rejectWithValue }) => {
  try {
    await deletePropertyAPI(propertyId);
    return propertyId;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to delete property",
    );
  }
});

// 7. GET /api/pg/properties/:propertyId/dashboard
export const fetchPropertyDashboardThunk = createAsyncThunk<
  PropertyDashboardStats,
  string,
  { rejectValue: string }
>("property/fetchPropertyDashboard", async (propertyId, { rejectWithValue }) => {
  try {
    const res = await getPropertyDashboardAPI(propertyId);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to load property dashboard",
    );
  }
});

const propertySlice = createSlice({
  name: "property",
  initialState,
  reducers: {
    setStatusFilter(state, action: PayloadAction<PropertyStatus | "ALL">) {
      state.statusFilter = action.payload;
    },
    setPgTypeFilter(state, action: PayloadAction<PGType | "ALL">) {
      state.pgTypeFilter = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setSelectedProperty(state, action: PayloadAction<Property | null>) {
      state.selectedProperty = action.payload;
    },
    resetCurrentDashboard(state) {
      state.currentDashboard = null;
    },
    clearPropertyMessages(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // 1. Fetch properties
    builder
      .addCase(fetchPropertiesThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPropertiesThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.properties = Array.isArray(action.payload) ? action.payload : [];
      })
      .addCase(fetchPropertiesThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to load properties";
      });

    // 2. Fetch single property
    builder
      .addCase(fetchPropertyByIdThunk.fulfilled, (state, action) => {
        state.selectedProperty = action.payload;
        // Also update in list if present
        const index = state.properties.findIndex((p) => p._id === action.payload._id);
        if (index !== -1) {
          state.properties[index] = action.payload;
        }
      });

    // 3. Create property
    builder
      .addCase(createPropertyThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createPropertyThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.properties.unshift(action.payload);
        state.successMessage = `Property "${action.payload.name}" created successfully!`;
      })
      .addCase(createPropertyThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to create property";
      });

    // 4. Update property
    builder
      .addCase(updatePropertyThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updatePropertyThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const index = state.properties.findIndex((p) => p._id === action.payload._id);
        if (index !== -1) {
          state.properties[index] = action.payload;
        }
        if (state.selectedProperty?._id === action.payload._id) {
          state.selectedProperty = action.payload;
        }
        state.successMessage = `Property "${action.payload.name}" updated successfully!`;
      })
      .addCase(updatePropertyThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to update property";
      });

    // 5. Update status
    builder
      .addCase(updatePropertyStatusThunk.fulfilled, (state, action) => {
        const index = state.properties.findIndex((p) => p._id === action.payload._id);
        if (index !== -1) {
          state.properties[index] = action.payload;
        }
        if (state.selectedProperty?._id === action.payload._id) {
          state.selectedProperty = action.payload;
        }
        state.successMessage = `Property status set to ${action.payload.status}`;
      })
      .addCase(updatePropertyStatusThunk.rejected, (state, action) => {
        state.error = action.payload || "Failed to change status";
      });

    // 6. Delete property
    builder
      .addCase(deletePropertyThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deletePropertyThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.properties = state.properties.filter((p) => p._id !== action.payload);
        if (state.selectedProperty?._id === action.payload) {
          state.selectedProperty = null;
        }
        state.successMessage = "Property deleted successfully";
      })
      .addCase(deletePropertyThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to delete property";
      });

    // 7. Property dashboard
    builder
      .addCase(fetchPropertyDashboardThunk.pending, (state) => {
        state.isDashboardLoading = true;
      })
      .addCase(fetchPropertyDashboardThunk.fulfilled, (state, action) => {
        state.isDashboardLoading = false;
        state.currentDashboard = action.payload;
      })
      .addCase(fetchPropertyDashboardThunk.rejected, (state, action) => {
        state.isDashboardLoading = false;
        state.error = action.payload || "Failed to load dashboard metrics";
      });
  },
});

export const {
  setStatusFilter,
  setPgTypeFilter,
  setSearchQuery,
  setSelectedProperty,
  resetCurrentDashboard,
  clearPropertyMessages,
} = propertySlice.actions;

export default propertySlice.reducer;

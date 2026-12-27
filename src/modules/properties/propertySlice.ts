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
import { getBuildingsAPI } from "../buildings/buildingsAPI";
import { getFloorsAPI } from "../floors/floorsAPI";
import { getRoomsAPI } from "../rooms/roomsAPI";
import { getBedsAPI } from "../beds/bedsAPI";
import type {
  Property,
  CreatePropertyDTO,
  UpdatePropertyDTO,
  PropertyQueryParams,
  PropertyStatus,
  PGType,
  PropertyDashboardStats,
} from "../../types/property.types";
import { extractApiErrorMessage, extractApiFieldErrors } from "../../utils/apiErrorHandler";

export const ACTIVE_PROPERTY_STORAGE_KEY = "residoz_active_property_id";

const getInitialActivePropertyId = (): string => {
  try {
    return localStorage.getItem(ACTIVE_PROPERTY_STORAGE_KEY) || "";
  } catch {
    return "";
  }
};

export interface PropertyState {
  properties: Property[];
  activePropertyId: string;
  selectedProperty: Property | null;
  currentDashboard: PropertyDashboardStats | null;
  statusFilter: PropertyStatus | "ALL";
  pgTypeFilter: PGType | "ALL";
  searchQuery: string;
  viewMode: "grid" | "table";
  lastFetchedKey: string | null;
  lastFetchedAt: number | null;
  isLoading: boolean;
  isSubmitting: boolean;
  isDashboardLoading: boolean;
  dashboardError: string | null;
  error: string | null;
  successMessage: string | null;
}

const initialState: PropertyState = {
  properties: [],
  activePropertyId: getInitialActivePropertyId(),
  selectedProperty: null,
  currentDashboard: null,
  statusFilter: "ALL",
  pgTypeFilter: "ALL",
  searchQuery: "",
  viewMode: "grid",
  lastFetchedKey: null,
  lastFetchedAt: null,
  isLoading: false,
  isSubmitting: false,
  isDashboardLoading: false,
  dashboardError: null,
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
    const properties = Array.isArray(res.data) ? res.data : [];

    // Attempt to enrich properties with real counts from backend endpoints
    try {
      const [buildingsRes, floorsRes, roomsRes, bedsRes] = await Promise.allSettled([
        getBuildingsAPI(),
        getFloorsAPI(),
        getRoomsAPI(),
        getBedsAPI(),
      ]);

      const buildings =
        buildingsRes.status === "fulfilled" && Array.isArray(buildingsRes.value.data)
          ? buildingsRes.value.data
          : [];
      const floors =
        floorsRes.status === "fulfilled" && Array.isArray(floorsRes.value.data)
          ? floorsRes.value.data
          : [];
      const rooms =
        roomsRes.status === "fulfilled" && Array.isArray(roomsRes.value.data)
          ? roomsRes.value.data
          : [];
      const beds =
        bedsRes.status === "fulfilled" && Array.isArray(bedsRes.value.data)
          ? bedsRes.value.data
          : [];

      return properties.map((prop) => {
        const propBuildings = buildings.filter((b) => {
          const pId = typeof b.propertyId === "string" ? b.propertyId : b.propertyId?._id;
          return pId === prop._id;
        });

        const propFloors = floors.filter((f) => {
          const pId = typeof f.propertyId === "string" ? f.propertyId : f.propertyId?._id;
          return pId === prop._id;
        });

        const propRooms = rooms.filter((r) => {
          const pId = typeof r.propertyId === "string" ? r.propertyId : r.propertyId?._id;
          return pId === prop._id;
        });

        const propBeds = beds.filter((b) => {
          const pId = typeof b.propertyId === "string" ? b.propertyId : b.propertyId?._id;
          if (pId) return pId === prop._id;
          const rId = typeof b.roomId === "string" ? b.roomId : b.roomId?._id;
          const room = rooms.find((r) => r._id === rId);
          return (
            room &&
            (typeof room.propertyId === "string"
              ? room.propertyId
              : room.propertyId?._id) === prop._id
          );
        });

        const totalBuildings = prop.totalBuildings ?? prop.buildingsCount ?? propBuildings.length;
        const totalFloors = prop.totalFloors ?? prop.floorsCount ?? propFloors.length;
        const totalRooms = prop.totalRooms ?? prop.roomsCount ?? propRooms.length;
        const totalBeds = prop.totalBeds ?? prop.bedsCount ?? propBeds.length;
        const occupiedBeds =
          prop.occupiedBeds ?? propBeds.filter((b) => b.status === "OCCUPIED").length;
        const availableBeds =
          prop.availableBeds ?? propBeds.filter((b) => b.status === "AVAILABLE").length;

        return {
          ...prop,
          totalBuildings,
          totalFloors,
          totalRooms,
          totalBeds,
          occupiedBeds,
          availableBeds,
          buildingsCount: totalBuildings,
          floorsCount: totalFloors,
          roomsCount: totalRooms,
          bedsCount: totalBeds,
        };
      });
    } catch {
      return properties;
    }
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to load properties"));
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
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch property details"));
  }
});

export interface PropertyApiError {
  message: string;
  fieldErrors?: Record<string, string>;
}

// 3. POST /api/pg/properties
export const createPropertyThunk = createAsyncThunk<
  Property,
  CreatePropertyDTO,
  { rejectValue: PropertyApiError }
>("property/createProperty", async (payload, { rejectWithValue }) => {
  try {
    const res = await createPropertyAPI(payload);
    return res.data;
  } catch (err: unknown) {
    const message = extractApiErrorMessage(err, "Failed to create property");
    const fieldErrors = extractApiFieldErrors(err);
    return rejectWithValue({ message, fieldErrors });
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
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to update property"));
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
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to update property status"));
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
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to delete property"));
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
    if (res.data) {
      return res.data;
    }
  } catch (err: unknown) {
    // If backend dashboard endpoint is not implemented or 404, derive stats from rooms and beds APIs
    try {
      const [roomsRes, bedsRes] = await Promise.all([
        getRoomsAPI({ propertyId }),
        getBedsAPI({ propertyId }),
      ]);
      const rooms = Array.isArray(roomsRes.data) ? roomsRes.data : [];
      const beds = Array.isArray(bedsRes.data) ? bedsRes.data : [];
      const totalRooms = rooms.length;
      const totalBeds = beds.length;
      const occupiedBeds = beds.filter((b) => b.status === "OCCUPIED").length;
      const availableBeds = beds.filter((b) => b.status === "AVAILABLE").length;
      const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

      return {
        propertyId,
        totalRooms,
        totalBeds,
        occupiedBeds,
        availableBeds,
        occupancyRate,
        totalResidents: occupiedBeds,
      };
    } catch {
      return rejectWithValue(extractApiErrorMessage(err, "Failed to load property dashboard"));
    }
  }
  return rejectWithValue("Failed to load property dashboard");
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
    setViewMode(state, action: PayloadAction<"grid" | "table">) {
      state.viewMode = action.payload;
    },
    invalidatePropertiesCache(state) {
      state.lastFetchedAt = null;
    },
    setSelectedProperty(state, action: PayloadAction<Property | null>) {
      state.selectedProperty = action.payload;
    },
    setActivePropertyId(state, action: PayloadAction<string>) {
      const nextId = action.payload === "ALL" ? "" : action.payload || "";
      state.activePropertyId = nextId;
      try {
        if (nextId) {
          localStorage.setItem(ACTIVE_PROPERTY_STORAGE_KEY, nextId);
        } else {
          localStorage.removeItem(ACTIVE_PROPERTY_STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
    },
    resetCurrentDashboard(state) {
      state.currentDashboard = null;
      state.dashboardError = null;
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
        const list = Array.isArray(action.payload) ? action.payload : [];
        state.properties = list;
        const status = action.meta.arg?.status ?? "ALL";
        const pgType = action.meta.arg?.pgType ?? "ALL";
        state.lastFetchedKey = `${status}::${pgType}`;
        state.lastFetchedAt = Date.now();

        // Guard against stale saved activePropertyId (e.g., deleted property or different account)
        if (
          state.activePropertyId &&
          list.length > 0 &&
          !list.some((p) => String(p._id) === String(state.activePropertyId))
        ) {
          state.activePropertyId = "";
          try {
            localStorage.removeItem(ACTIVE_PROPERTY_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
        }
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
        state.error = action.payload?.message || "Failed to create property";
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
        if (state.activePropertyId === action.payload) {
          state.activePropertyId = "";
          try {
            localStorage.removeItem(ACTIVE_PROPERTY_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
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
        state.dashboardError = null;
      })
      .addCase(fetchPropertyDashboardThunk.fulfilled, (state, action) => {
        state.isDashboardLoading = false;
        state.dashboardError = null;
        state.currentDashboard = action.payload;
      })
      .addCase(fetchPropertyDashboardThunk.rejected, (state, action) => {
        state.isDashboardLoading = false;
        state.dashboardError = action.payload || "Failed to load dashboard metrics";
      });
  },
});

export const {
  setStatusFilter,
  setPgTypeFilter,
  setSearchQuery,
  setViewMode,
  invalidatePropertiesCache,
  setSelectedProperty,
  setActivePropertyId,
  resetCurrentDashboard,
  clearPropertyMessages,
} = propertySlice.actions;

export default propertySlice.reducer;

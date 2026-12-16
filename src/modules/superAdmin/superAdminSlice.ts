import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  createTenantAPI,
  getTenantsAPI,
  getTenantByIdAPI,
  updateTenantAPI,
  createTenantAdminAPI,
  getTenantAdminsAPI,
  updateUserStatusGloballyAPI,
} from "./superAdminAPI";
import type {
  TenantDetails,
  CreateTenantDTO,
  UpdateAdminTenantDTO,
  CreateTenantAdminDTO,
  TenantAdminUser,
  UserStatus,
} from "../../types/management.types";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface SuperAdminState {
  tenants: TenantDetails[];
  selectedTenant: TenantDetails | null;
  tenantAdmins: Record<string, TenantAdminUser[]>;
  statusFilter: string;
  tenantsLastFetchedKey: string | null;
  tenantsLastFetchedAt: number | null;
  isLoading: boolean;
  isLoadingDetails: boolean;
  isSubmitting: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: SuperAdminState = {
  tenants: [],
  selectedTenant: null,
  tenantAdmins: {},
  statusFilter: "ALL",
  tenantsLastFetchedKey: null,
  tenantsLastFetchedAt: null,
  isLoading: false,
  isLoadingDetails: false,
  isSubmitting: false,
  error: null,
  successMessage: null,
};

// 5.1 POST /api/admin/tenants
export const createTenantThunk = createAsyncThunk<
  TenantDetails,
  CreateTenantDTO,
  { rejectValue: string }
>("superAdmin/createTenant", async (payload, { rejectWithValue }) => {
  try {
    const res = await createTenantAPI(payload);
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to onboard new tenant"));
  }
});

// 5.2 GET /api/admin/tenants
export const fetchTenantsThunk = createAsyncThunk<
  TenantDetails[],
  string | undefined | void,
  { rejectValue: string }
>("superAdmin/fetchTenants", async (status, { rejectWithValue }) => {
  try {
    const res = await getTenantsAPI(status || undefined);
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to load platform tenants"));
  }
});

// 5.3 GET /api/admin/tenants/:tenantId
export const fetchTenantByIdThunk = createAsyncThunk<
  TenantDetails,
  string,
  { rejectValue: string }
>("superAdmin/fetchTenantById", async (tenantId, { rejectWithValue }) => {
  try {
    const res = await getTenantByIdAPI(tenantId);
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Tenant not found"));
  }
});

// 5.4 PATCH /api/admin/tenants/:tenantId
export const updateTenantThunk = createAsyncThunk<
  TenantDetails,
  { tenantId: string; data: UpdateAdminTenantDTO },
  { rejectValue: string }
>("superAdmin/updateTenant", async ({ tenantId, data }, { rejectWithValue }) => {
  try {
    const res = await updateTenantAPI(tenantId, data);
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to update tenant details"));
  }
});

// 5.5 POST /api/admin/tenants/:tenantId/admins
export const createTenantAdminThunk = createAsyncThunk<
  {
    tenantId: string;
    admin: TenantAdminUser;
    credentials?: {
      plainPassword: string;
      whatsAppShareLink?: string;
    };
  },
  { tenantId: string; adminData: CreateTenantAdminDTO },
  { rejectValue: string }
>("superAdmin/createTenantAdmin", async ({ tenantId, adminData }, { rejectWithValue }) => {
  try {
    const res = await createTenantAdminAPI(tenantId, adminData);
    const rawData = res.data as any;

    const user = rawData?.user || rawData;
    const admin: TenantAdminUser = {
      _id: user?._id || "",
      mobile: user?.mobile || adminData.mobile,
      role: user?.role || "PG_ADMIN",
      status: user?.status || "ACTIVE",
      tenantId: user?.tenantId || tenantId,
      profile: rawData?.profile
        ? {
            firstName: rawData.profile.firstName || adminData.firstName,
            lastName: rawData.profile.lastName || adminData.lastName,
          }
        : user?.profile || {
            firstName: adminData.firstName,
            lastName: adminData.lastName,
          },
      createdAt: user?.createdAt,
    };

    return {
      tenantId,
      admin,
      credentials: rawData?.credentials,
    };
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to assign PG Admin"));
  }
});

// 5.6 GET /api/admin/tenants/:tenantId/admins
export const fetchTenantAdminsThunk = createAsyncThunk<
  { tenantId: string; admins: TenantAdminUser[] },
  string,
  { rejectValue: string }
>("superAdmin/fetchTenantAdmins", async (tenantId, { rejectWithValue }) => {
  try {
    const res = await getTenantAdminsAPI(tenantId);
    return { tenantId, admins: res.data };
  } catch (err: unknown) {
    return rejectWithValue(extractApiErrorMessage(err, "Failed to fetch tenant admins"));
  }
});

// 5.7 PATCH /api/admin/users/:userId/status
export const updateUserStatusGloballyThunk = createAsyncThunk<
  { userId: string; status: UserStatus },
  { userId: string; status: UserStatus },
  { rejectValue: string }
>("superAdmin/updateUserStatusGlobally", async ({ userId, status }, { rejectWithValue }) => {
  try {
    await updateUserStatusGloballyAPI(userId, status);
    return { userId, status };
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update user status globally",
    );
  }
});

const superAdminSlice = createSlice({
  name: "superAdmin",
  initialState,
  reducers: {
    setSuperAdminStatusFilter: (state, action) => {
      state.statusFilter = action.payload;
    },
    setSelectedTenant: (state, action) => {
      state.selectedTenant = action.payload;
    },
    clearSuperAdminMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // fetchTenants
    builder
      .addCase(fetchTenantsThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTenantsThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.tenants = action.payload;
        state.tenantsLastFetchedKey = action.meta.arg || "ALL";
        state.tenantsLastFetchedAt = Date.now();
      })
      .addCase(fetchTenantsThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to fetch tenants";
      });

    // createTenant
    builder
      .addCase(createTenantThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createTenantThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.tenants.unshift(action.payload);
        state.successMessage = `Tenant "${action.payload.name}" onboarded successfully!`;
      })
      .addCase(createTenantThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to onboard tenant";
      });

    // fetchTenantById
    builder
      .addCase(fetchTenantByIdThunk.pending, (state) => {
        state.isLoadingDetails = true;
      })
      .addCase(fetchTenantByIdThunk.fulfilled, (state, action) => {
        state.isLoadingDetails = false;
        state.selectedTenant = action.payload;
        // Also update the tenant in the tenants array if present
        state.tenants = state.tenants.map((t) =>
          t._id === action.payload._id ? action.payload : t,
        );
      })
      .addCase(fetchTenantByIdThunk.rejected, (state, action) => {
        state.isLoadingDetails = false;
        state.error = action.payload || "Failed to load tenant details";
      });

    // updateTenant
    builder
      .addCase(updateTenantThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateTenantThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.selectedTenant = action.payload;
        state.tenants = state.tenants.map((t) =>
          t._id === action.payload._id ? action.payload : t,
        );
        state.successMessage = "Tenant updated successfully!";
      })
      .addCase(updateTenantThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to update tenant";
      });

    // createTenantAdmin
    builder
      .addCase(createTenantAdminThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createTenantAdminThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const currentAdmins = state.tenantAdmins[action.payload.tenantId] || [];
        state.tenantAdmins[action.payload.tenantId] = [action.payload.admin, ...currentAdmins];
        state.successMessage = "PG Admin assigned to tenant successfully!";
      })
      .addCase(createTenantAdminThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to assign PG Admin";
      });

    // fetchTenantAdmins
    builder.addCase(fetchTenantAdminsThunk.fulfilled, (state, action) => {
      state.tenantAdmins[action.payload.tenantId] = action.payload.admins;
    });

    // updateUserStatusGlobally
    builder.addCase(updateUserStatusGloballyThunk.fulfilled, (state, action) => {
      state.successMessage = `Global status updated for user ID ${action.payload.userId} to ${action.payload.status}`;
      // Synchronize in tenant admins roster
      Object.keys(state.tenantAdmins).forEach((tId) => {
        state.tenantAdmins[tId] = state.tenantAdmins[tId].map((adm) =>
          adm._id === action.payload.userId ? { ...adm, status: action.payload.status } : adm,
        );
      });
    });
  },
});

export const {
  setSuperAdminStatusFilter,
  setSelectedTenant,
  clearSuperAdminMessages,
} = superAdminSlice.actions;

export default superAdminSlice.reducer;

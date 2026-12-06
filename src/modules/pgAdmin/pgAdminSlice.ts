import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getPgMeAPI,
  updatePgMeAPI,
  getPgUsersAPI,
  createPgUserAPI,
  getPgUserByIdAPI,
  updatePgUserAPI,
  updatePgUserStatusAPI,
  verifyResidentIdProofAPI,
} from "./pgAdminAPI";
import type {
  TenantDetails,
  UpdatePgTenantDTO,
  CreatePgUserDTO,
  GetPgUsersQueryParams,
  OnboardPgUserResponseData,
  PgResidentUser,
  UpdateProfileDTO,
  UserStatus,
  VerifyResidentIdProofDTO,
} from "../../types/management.types";

export interface PgAdminState {
  pgTenant: TenantDetails | null;
  residents: PgResidentUser[];
  selectedResident: PgResidentUser | null;
  statusFilter: string;
  residentsLastFetchedKey: string | null;
  residentsLastFetchedAt: number | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: PgAdminState = {
  pgTenant: null,
  residents: [],
  selectedResident: null,
  statusFilter: "ALL",
  residentsLastFetchedKey: null,
  residentsLastFetchedAt: null,
  isLoading: false,
  isSubmitting: false,
  error: null,
  successMessage: null,
};

// 4.1 GET /api/pg/me
export const fetchPgMeThunk = createAsyncThunk<
  TenantDetails,
  void,
  { rejectValue: string }
>("pgAdmin/fetchPgMe", async (_, { rejectWithValue }) => {
  try {
    const res = await getPgMeAPI();
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to load PG tenant details",
    );
  }
});

// 4.2 PATCH /api/pg/me
export const updatePgMeThunk = createAsyncThunk<
  TenantDetails,
  UpdatePgTenantDTO,
  { rejectValue: string }
>("pgAdmin/updatePgMe", async (payload, { rejectWithValue }) => {
  try {
    const res = await updatePgMeAPI(payload);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update PG tenant details",
    );
  }
});

// 4.3 GET /api/pg/users
export const fetchPgUsersThunk = createAsyncThunk<
  PgResidentUser[],
  string | GetPgUsersQueryParams | undefined,
  { rejectValue: string }
>("pgAdmin/fetchPgUsers", async (filter, { rejectWithValue }) => {
  try {
    const res = await getPgUsersAPI(filter);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to fetch residents",
    );
  }
});

// 4.4 POST /api/pg/users
export const createPgUserThunk = createAsyncThunk<
  OnboardPgUserResponseData,
  CreatePgUserDTO,
  { rejectValue: string }
>("pgAdmin/createPgUser", async (payload, { rejectWithValue }) => {
  try {
    const res = await createPgUserAPI(payload);
    return res.data;
  } catch (err: any) {
    const resData = err.response?.data;
    if (resData?.code === "RESIDENT_CURRENTLY_OCCUPIED") {
      return rejectWithValue(
        resData.message ||
          "Resident is currently occupying a bed in another PG. The resident must be vacated by their previous PG first."
      );
    }
    return rejectWithValue(
      resData?.message || err.message || "Failed to onboard resident",
    );
  }
});

// 4.5 GET /api/pg/users/:userId
export const fetchPgUserByIdThunk = createAsyncThunk<
  PgResidentUser,
  string,
  { rejectValue: string }
>("pgAdmin/fetchPgUserById", async (userId, { rejectWithValue }) => {
  try {
    const res = await getPgUserByIdAPI(userId);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "User not found in tenant",
    );
  }
});

// 4.6 PATCH /api/pg/users/:userId
export const updatePgUserThunk = createAsyncThunk<
  PgResidentUser,
  { userId: string; profileData: UpdateProfileDTO },
  { rejectValue: string }
>("pgAdmin/updatePgUser", async ({ userId, profileData }, { rejectWithValue }) => {
  try {
    const res = await updatePgUserAPI(userId, profileData);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update resident profile",
    );
  }
});

// 4.7 PATCH /api/pg/users/:userId/status
export const updatePgUserStatusThunk = createAsyncThunk<
  PgResidentUser,
  { userId: string; status: UserStatus },
  { rejectValue: string }
>("pgAdmin/updatePgUserStatus", async ({ userId, status }, { rejectWithValue }) => {
  try {
    const res = await updatePgUserStatusAPI(userId, status);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to update resident status",
    );
  }
});

// 4.8 PATCH /api/pg/users/:userId/id-proof/verify
export const verifyResidentIdProofThunk = createAsyncThunk<
  PgResidentUser,
  { userId: string; payload: VerifyResidentIdProofDTO },
  { rejectValue: string }
>("pgAdmin/verifyResidentIdProof", async ({ userId, payload }, { rejectWithValue }) => {
  try {
    const res = await verifyResidentIdProofAPI(userId, payload);
    return res.data;
  } catch (err: any) {
    return rejectWithValue(
      err.response?.data?.message || err.message || "Failed to verify resident ID proof",
    );
  }
});

const pgAdminSlice = createSlice({
  name: "pgAdmin",
  initialState,
  reducers: {
    setStatusFilter: (state, action) => {
      state.statusFilter = action.payload;
    },
    setSelectedResident: (state, action) => {
      state.selectedResident = action.payload;
    },
    clearPgAdminMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // fetchPgMe
    builder
      .addCase(fetchPgMeThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPgMeThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.pgTenant = action.payload;
      })
      .addCase(fetchPgMeThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to load PG tenant";
      });

    // updatePgMe
    builder
      .addCase(updatePgMeThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updatePgMeThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.pgTenant = action.payload;
        state.successMessage = "PG Organization details updated successfully!";
      })
      .addCase(updatePgMeThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to update PG details";
      });

    // fetchPgUsers
    builder
      .addCase(fetchPgUsersThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchPgUsersThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.residents = Array.isArray(action.payload) ? action.payload : [];
        const arg = action.meta.arg;
        state.residentsLastFetchedKey =
          typeof arg === "string" ? arg : JSON.stringify(arg || "ALL");
        state.residentsLastFetchedAt = Date.now();
      })
      .addCase(fetchPgUsersThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to fetch residents";
      });

    // createPgUser
    builder
      .addCase(createPgUserThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createPgUserThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        if (action.payload && typeof action.payload === "object") {
          const userObj = (action.payload as any).user || action.payload;
          const profileObj =
            (action.payload as any).profile || userObj.profile || {};
          const propCode =
            userObj.propertyCode ||
            profileObj.propertyCode ||
            action.meta.arg.propertyCode ||
            undefined;
          const propId =
            userObj.propertyId ||
            profileObj.propertyId ||
            action.meta.arg.propertyId ||
            undefined;
          const fullResident: PgResidentUser = {
            ...userObj,
            joiningDate: userObj.joiningDate || profileObj.joiningDate || action.meta.arg.joiningDate,
            propertyCode: propCode,
            propertyId: propId,
            profile: {
              ...(userObj.profile || {}),
              ...profileObj,
              propertyCode: propCode,
              propertyId: propId,
              joiningDate: profileObj.joiningDate || action.meta.arg.joiningDate,
            },
          };
          state.residents = [
            fullResident,
            ...state.residents.filter((r) => r._id !== fullResident._id),
          ];
        }
        state.successMessage = "New resident onboarded successfully!";
      })
      .addCase(createPgUserThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to onboard resident";
      });

    // fetchPgUserById
    builder.addCase(fetchPgUserByIdThunk.fulfilled, (state, action) => {
      state.selectedResident = action.payload;
    });

    // updatePgUser
    builder
      .addCase(updatePgUserThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updatePgUserThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.selectedResident = action.payload;
        state.residents = state.residents.map((r) =>
          r._id === action.payload._id ? action.payload : r,
        );
        state.successMessage = "Resident profile updated successfully!";
      })
      .addCase(updatePgUserThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to update resident";
      });

    // updatePgUserStatus
    builder
      .addCase(updatePgUserStatusThunk.fulfilled, (state, action) => {
        state.residents = state.residents.map((r) =>
          r._id === action.payload._id ? { ...r, status: action.payload.status } : r,
        );
        if (state.selectedResident?._id === action.payload._id) {
          state.selectedResident.status = action.payload.status;
        }
        state.successMessage = `Resident status updated to ${action.payload.status}`;
      });

    // verifyResidentIdProof
    builder
      .addCase(verifyResidentIdProofThunk.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(verifyResidentIdProofThunk.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updatedUser = action.payload;
        const targetUserId = action.meta.arg.userId;

        state.residents = state.residents.map((r) => {
          if (r._id === updatedUser?._id || r._id === targetUserId) {
            return {
              ...r,
              ...updatedUser,
              idProof: updatedUser?.idProof || {
                ...r.idProof,
                status: action.meta.arg.payload.status,
                rejectionReason: action.meta.arg.payload.rejectionReason || null,
                verifiedAt: new Date().toISOString(),
              },
            };
          }
          return r;
        });

        if (state.selectedResident?._id === updatedUser?._id || state.selectedResident?._id === targetUserId) {
          state.selectedResident = {
            ...state.selectedResident,
            ...updatedUser,
            idProof: updatedUser?.idProof || {
              ...state.selectedResident.idProof,
              status: action.meta.arg.payload.status,
              rejectionReason: action.meta.arg.payload.rejectionReason || null,
              verifiedAt: new Date().toISOString(),
            },
          };
        }

        state.successMessage =
          action.meta.arg.payload.status === "VERIFIED"
            ? "Resident ID proof marked as VERIFIED!"
            : "Resident ID proof marked as REJECTED.";
      })
      .addCase(verifyResidentIdProofThunk.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || "Failed to update ID proof verification";
      });
  },
});

export const { setStatusFilter, setSelectedResident, clearPgAdminMessages } =
  pgAdminSlice.actions;
export default pgAdminSlice.reducer;

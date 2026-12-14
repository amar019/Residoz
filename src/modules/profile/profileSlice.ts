import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getCurrentUserAPI, updateMyProfileAPI, getMyTenantAPI } from "./userAPI";
import type {
  CurrentUserResponseData,
  UpdateProfileDTO,
  UserProfileDetails,
  TenantDetails,
} from "../../types/management.types";
import type { AuthUser } from "../auth/auth.types";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";

export interface ProfileState {
  currentUser: AuthUser | null;
  profile: UserProfileDetails | null;
  tenant: TenantDetails | null;
  isLoading: boolean;
  isUpdating: boolean;
  error: string | null;
  successMessage: string | null;
}

const getStoredTenant = (): TenantDetails | null => {
  try {
    const item = localStorage.getItem("residoz_tenant");
    return item ? (JSON.parse(item) as TenantDetails) : null;
  } catch {
    return null;
  }
};

const initialState: ProfileState = {
  currentUser: null,
  profile: null,
  tenant: getStoredTenant(),
  isLoading: false,
  isUpdating: false,
  error: null,
  successMessage: null,
};

export const fetchCurrentUserThunk = createAsyncThunk<
  CurrentUserResponseData,
  void,
  { rejectValue: string }
>("profile/fetchCurrentUser", async (_, { rejectWithValue }) => {
  try {
    const res = await getCurrentUserAPI();
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(
      extractApiErrorMessage(err, "Failed to fetch current user profile"),
    );
  }
});

export const updateProfileThunk = createAsyncThunk<
  UserProfileDetails,
  UpdateProfileDTO,
  { rejectValue: string }
>("profile/updateProfile", async (payload, { rejectWithValue }) => {
  try {
    const res = await updateMyProfileAPI(payload);
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(
      extractApiErrorMessage(err, "Failed to update profile"),
    );
  }
});

export const fetchMyTenantThunk = createAsyncThunk<
  TenantDetails,
  void,
  { rejectValue: string }
>("profile/fetchMyTenant", async (_, { rejectWithValue }) => {
  try {
    const res = await getMyTenantAPI();
    return res.data;
  } catch (err: unknown) {
    return rejectWithValue(
      extractApiErrorMessage(err, "Failed to fetch tenant info"),
    );
  }
});

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    clearProfileMessages: (state) => {
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // fetchCurrentUser
    builder
      .addCase(fetchCurrentUserThunk.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCurrentUserThunk.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentUser = action.payload.user;
        state.profile = action.payload.profile;
        if (action.payload.tenant) {
          state.tenant = action.payload.tenant;
          try {
            localStorage.setItem("residoz_tenant", JSON.stringify(action.payload.tenant));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .addCase(fetchCurrentUserThunk.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || "Failed to load user profile";
      });

    // updateProfile
    builder
      .addCase(updateProfileThunk.pending, (state) => {
        state.isUpdating = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateProfileThunk.fulfilled, (state, action) => {
        state.isUpdating = false;
        state.profile = action.payload;
        state.successMessage = "Profile updated successfully!";
      })
      .addCase(updateProfileThunk.rejected, (state, action) => {
        state.isUpdating = false;
        state.error = action.payload || "Failed to update profile";
      });

    // fetchMyTenant
    builder
      .addCase(fetchMyTenantThunk.fulfilled, (state, action) => {
        state.tenant = action.payload;
        try {
          localStorage.setItem("residoz_tenant", JSON.stringify(action.payload));
        } catch {
          // Ignore storage errors
        }
      });
  },
});

export const { clearProfileMessages } = profileSlice.actions;
export default profileSlice.reducer;

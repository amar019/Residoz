import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import type { TypedUseSelectorHook } from "react-redux";
import authReducer, { clearAuth } from "../modules/auth/authSlice";
import { logoutThunk, logoutAllThunk } from "../modules/auth/authThunks";
import profileReducer from "../modules/profile/profileSlice";
import dashboardReducer from "../modules/dashboard/dashboardSlice";
import pgAdminReducer from "../modules/pgAdmin/pgAdminSlice";
import superAdminReducer from "../modules/superAdmin/superAdminSlice";
import propertyReducer from "../modules/properties/propertySlice";
import enquiryReducer from "../modules/enquiries/enquirySlice";
import subscriptionReducer from "../modules/subscription/subscriptionSlice";
import superAdminSubscriptionReducer from "../modules/subscription/superAdminSubscriptionSlice";
import announcementReducer from "../modules/announcements/announcementSlice";
import { residozApi, setStoreDispatch } from "./services/residozApi";
import { publicPgApi } from "../modules/publicWebsite/api/publicPgApi";

const appReducer = combineReducers({
    auth: authReducer,
    profile: profileReducer,
    dashboard: dashboardReducer,
    pgAdmin: pgAdminReducer,
    superAdmin: superAdminReducer,
    property: propertyReducer,
    enquiry: enquiryReducer,
    subscription: subscriptionReducer,
    superAdminSubscription: superAdminSubscriptionReducer,
    announcements: announcementReducer,
    [residozApi.reducerPath]: residozApi.reducer,
    [publicPgApi.reducerPath]: publicPgApi.reducer,
});

const rootReducer: typeof appReducer = (state, action) => {
    if (
        state &&
        (clearAuth.match(action) ||
            logoutThunk.fulfilled.match(action) ||
            logoutThunk.rejected.match(action) ||
            logoutAllThunk.fulfilled.match(action) ||
            logoutAllThunk.rejected.match(action))
    ) {
        const nextAuth = authReducer(state.auth, action);
        return appReducer({ auth: nextAuth } as ReturnType<typeof appReducer>, action);
    }
    return appReducer(state, action);
};

export const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(residozApi.middleware, publicPgApi.middleware),
});

setStoreDispatch(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

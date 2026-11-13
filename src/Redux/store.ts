import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import type { TypedUseSelectorHook } from "react-redux";
import authReducer from "../modules/auth/authSlice";
import profileReducer from "../modules/profile/profileSlice";
import pgAdminReducer from "../modules/pgAdmin/pgAdminSlice";
import superAdminReducer from "../modules/superAdmin/superAdminSlice";
import propertyReducer from "../modules/properties/propertySlice";
import enquiryReducer from "../modules/enquiries/enquirySlice";
import subscriptionReducer from "../modules/subscription/subscriptionSlice";
import superAdminSubscriptionReducer from "../modules/subscription/superAdminSubscriptionSlice";
import announcementReducer from "../modules/announcements/announcementSlice";
import { residozApi, setStoreDispatch } from "./services/residozApi";
import { publicPgApi } from "../modules/publicWebsite/api/publicPgApi";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        profile: profileReducer,
        pgAdmin: pgAdminReducer,
        superAdmin: superAdminReducer,
        property: propertyReducer,
        enquiry: enquiryReducer,
        subscription: subscriptionReducer,
        superAdminSubscription: superAdminSubscriptionReducer,
        announcements: announcementReducer,
        [residozApi.reducerPath]: residozApi.reducer,
        [publicPgApi.reducerPath]: publicPgApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(residozApi.middleware, publicPgApi.middleware),
});

setStoreDispatch(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../Redux/store";
import { fetchMyTenantThunk } from "../modules/profile/profileSlice";
import type { TenantDetails } from "../types/management.types";

export interface TenantWorkspaceInfo {
  tenant: TenantDetails | null;
  tenantName: string | null;
  tenantCode: string | null;
  isLoading: boolean;
}

/**
 * useTenantWorkspace
 * Safely resolves the authenticated PG Admin's tenant organization identity.
 * Reuses existing Redux store state (profile.tenant or pgAdmin.pgTenant) to prevent duplicate API calls.
 * Ensures strict tenant isolation by only requesting the authenticated user's tenant profile (/api/tenants/me).
 */
export const useTenantWorkspace = (): TenantWorkspaceInfo => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { tenant, isLoading: isProfileLoading } = useAppSelector((state) => state.profile);
  const { pgTenant } = useAppSelector((state) => state.pgAdmin);

  const activeTenant = tenant || pgTenant;

  useEffect(() => {
    // Only fetch if authenticated as PG_ADMIN and tenant details are not yet loaded in Redux state
    if (user?.role === "PG_ADMIN" && !activeTenant) {
      dispatch(fetchMyTenantThunk());
    }
  }, [dispatch, user?.role, activeTenant]);

  const tenantName = useMemo(() => {
    if (!activeTenant?.name) return null;
    const trimmed = activeTenant.name.trim();
    return trimmed.length > 0 ? trimmed : null;
  }, [activeTenant?.name]);

  const tenantCode = useMemo(() => {
    if (!activeTenant?.code) return null;
    const trimmed = activeTenant.code.trim();
    return trimmed.length > 0 ? trimmed : null;
  }, [activeTenant?.code]);

  return {
    tenant: activeTenant,
    tenantName,
    tenantCode,
    isLoading: isProfileLoading && !activeTenant,
  };
};

export default useTenantWorkspace;


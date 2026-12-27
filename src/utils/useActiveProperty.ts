import { useCallback, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "../Redux/store";
import { setActivePropertyId as setActivePropertyIdAction } from "../modules/properties/propertySlice";
import type { Property } from "../types/property.types";

/**
 * Shared hook to read and update the global PG / Property selected in the top navbar.
 * - `activePropertyId === ""` means "All Properties" (portfolio view).
 * - Persists across navigation & refreshes via Redux + localStorage.
 */
export function useActiveProperty() {
  const dispatch = useAppDispatch();
  const { properties, activePropertyId, isLoading } = useAppSelector(
    (state) => state.property,
  );

  const activeProperty: Property | null = useMemo(() => {
    if (!activePropertyId) return null;
    return (
      properties.find((p) => String(p._id) === String(activePropertyId)) || null
    );
  }, [properties, activePropertyId]);

  const setActivePropertyId = useCallback(
    (id: string) => {
      dispatch(setActivePropertyIdAction(id === "ALL" ? "" : id || ""));
    },
    [dispatch],
  );

  return {
    activePropertyId,
    isAllProperties: !activePropertyId,
    activeProperty,
    properties,
    isPropertiesLoading: isLoading,
    setActivePropertyId,
  };
}

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Users,
  UserPlus,
  Edit,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  BedDouble,
  Search,
  Info,
  ShieldCheck,
  MoreVertical,
  MessageCircle,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";
import { IdProofStatusBadge } from "../components/IdProofStatusBadge";
import { IdProofVerificationModal } from "../components/IdProofVerificationModal";
import { OnboardResidentModal } from "../components/OnboardResidentModal";
import {
  ResidentCredentialsModal,
  type ResidentCredentialsInfo,
} from "../components/ResidentCredentialsModal";
import { EditResidentModal } from "../components/EditResidentModal";
import { ResidentDetailsModal } from "../components/ResidentDetailsModal";
import {
  formatDate,
  formatRoomType,
  formatStatusLabel,
  getOrdinalSuffix,
  getResidentAllocation,
  getResidentAvatarLetter,
  getResidentDisplayName,
  getResidentId,
  getResidentIdProofRejectionReason,
  getResidentIdProofStatus,
  getStatusBadgeClass,
  type ResidentBedMapEntry,
} from "../utils/residentHelpers";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPgUsersThunk,
  createPgUserThunk,
  updatePgUserThunk,
  updatePgUserStatusThunk,
  setStatusFilter,
  setSelectedResident,
  clearPgAdminMessages,
} from "../../pgAdmin/pgAdminSlice";
import { getBedsAPI } from "../../beds/bedsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getPropertyCode } from "../../properties/propertyUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import type { Property } from "../../../types/property.types";
import type { Bed, Room } from "../../../types/roomBed.types";
import type {
  CreatePgUserDTO,
  UpdateProfileDTO,
  UserStatus,
  PgResidentUser,
} from "../../../types/management.types";

const STATUS_OPTIONS: UserStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "PENDING",
];

type AllocationFilter = "ALL" | "ALLOCATED" | "UNALLOCATED";

export default function ResidentDirectoryPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    residents,
    selectedResident,
    statusFilter,
    residentsLastFetchedKey,
    residentsLastFetchedAt,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.pgAdmin);

  const { activePropertyId: globalActivePropertyId } = useActiveProperty();
  const selectedPropertyFilter = globalActivePropertyId || "ALL";

  const [properties, setProperties] = useState<Property[]>([]);
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  // Local filter states (initialize allocation from URL ?allocation=UNALLOCATED|ALLOCATED)
  const [searchQuery, setSearchQuery] = useState("");
  const [idProofFilter, setIdProofFilter] = useState<string>("ALL");
  const [allocationFilter, setAllocationFilter] = useState<AllocationFilter>(
    () => {
      const param = (searchParams.get("allocation") || "").toUpperCase();
      if (param === "ALLOCATED" || param === "UNALLOCATED") return param;
      return "ALL";
    },
  );

  // Modal states
  const [isOnboardUserModalOpen, setIsOnboardUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false);
  const [viewingResident, setViewingResident] =
    useState<PgResidentUser | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyingResident, setVerifyingResident] =
    useState<PgResidentUser | null>(null);

  // Single active ⋮ menu across desktop/mobile
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuKey) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenuKey(null);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuKey]);

  // Onboard form & credentials states
  const [onboardFormData, setOnboardFormData] = useState<CreatePgUserDTO>({
    mobile: "",
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    joiningDate: "",
    propertyCode: "",
    propertyId: "",
  });
  const [onboardFormErrors, setOnboardFormErrors] = useState<{
    mobile?: string;
  }>({});
  const [createdCredentials, setCreatedCredentials] =
    useState<ResidentCredentialsInfo | null>(null);

  // Edit profile form
  const [editUserFormData, setEditUserFormData] = useState<UpdateProfileDTO>({
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    address: { street: "", city: "", state: "", zipCode: "" },
    emergencyContact: { name: "", phone: "", relationship: "" },
  });

  const loadOccupancyData = useCallback(async () => {
    try {
      const [propsRes, bedsRes, roomsRes] = await Promise.allSettled([
        getPropertiesAPI(),
        getBedsAPI({ status: "OCCUPIED" }),
        getRoomsAPI(),
      ]);
      if (
        propsRes.status === "fulfilled" &&
        propsRes.value?.success &&
        Array.isArray(propsRes.value.data)
      ) {
        setProperties(propsRes.value.data);
      }
      if (
        bedsRes.status === "fulfilled" &&
        bedsRes.value?.success &&
        Array.isArray(bedsRes.value.data)
      ) {
        setOccupiedBeds(bedsRes.value.data);
      }
      if (
        roomsRes.status === "fulfilled" &&
        roomsRes.value?.success &&
        Array.isArray(roomsRes.value.data)
      ) {
        setRooms(roomsRes.value.data);
      }
    } catch (err) {
      console.error("Failed to load occupancy data", err);
    }
  }, []);

  useEffect(() => {
    const filterArg = statusFilter === "ALL" ? undefined : statusFilter;
    const cacheKey = filterArg || "ALL";
    const isFresh =
      residentsLastFetchedKey === cacheKey &&
      residentsLastFetchedAt !== null &&
      Date.now() - residentsLastFetchedAt < 60_000;
    if (!isFresh) {
      dispatch(fetchPgUsersThunk(filterArg));
    }
    loadOccupancyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, statusFilter, loadOccupancyData]);

  const roomMap = useMemo(
    () => new Map(rooms.map((r) => [r._id, r])),
    [rooms],
  );

  const residentBedMap = useMemo(() => {
    const map = new Map<string, ResidentBedMapEntry>();
    for (const bed of occupiedBeds) {
      const rawUserId =
        (typeof bed.userId === "object" ? bed.userId?._id : bed.userId) ||
        (typeof bed.allocatedTo === "string" ? bed.allocatedTo : null) ||
        (typeof bed.allocation?.userId === "object"
          ? (bed.allocation.userId as any)?._id
          : bed.allocation?.userId);

      if (rawUserId) {
        const rId =
          typeof bed.roomId === "object" ? bed.roomId?._id : bed.roomId;
        const room =
          (rId ? roomMap.get(rId) : null) ||
          (typeof bed.roomId === "object" ? (bed.roomId as any) : null);
        const roomNumber = room?.roomNumber
          ? `Room ${room.roomNumber}`
          : "Room";
        const rent = bed.allocation?.rentAmount ?? bed.rentAmount;
        const dueDay = bed.allocation?.dueDayOfMonth ?? bed.dueDayOfMonth;
        const pId =
          (typeof bed.propertyId === "object"
            ? bed.propertyId?._id
            : bed.propertyId) ||
          (typeof room?.propertyId === "object"
            ? room.propertyId?._id
            : room?.propertyId);

        map.set(String(rawUserId), {
          bed,
          roomNumber,
          rent,
          dueDay,
          propertyId: pId ? String(pId) : undefined,
        });
      }
    }
    return map;
  }, [occupiedBeds, roomMap]);

  const getResidentProperty = useCallback(
    (
      resident: PgResidentUser,
    ): {
      propertyId?: string;
      propertyName?: string;
      propertyCode?: string;
    } => {
      const residentPropCode = (
        resident.propertyCode ||
        (resident as any).property_code ||
        resident.profile?.propertyCode ||
        ""
      )
        .trim()
        .toUpperCase();

      if (residentPropCode) {
        const matchedProp = properties.find(
          (p) =>
            getPropertyCode(p) === residentPropCode ||
            (p.code || p.propertyCode || "").toUpperCase() === residentPropCode,
        );
        if (matchedProp) {
          return {
            propertyId: matchedProp._id,
            propertyName: matchedProp.name,
            propertyCode: residentPropCode,
          };
        }
        return {
          propertyCode: residentPropCode,
          propertyName:
            (resident as any).propertyName || `PG (${residentPropCode})`,
        };
      }

      if (resident.currentProperty?._id) {
        const prop = properties.find(
          (p) => p._id === resident.currentProperty?._id,
        );
        return {
          propertyId: resident.currentProperty._id,
          propertyName: resident.currentProperty.name,
          propertyCode: prop
            ? getPropertyCode(prop)
            : (resident.currentProperty as any).code ||
              (resident as any).propertyCode,
        };
      }

      const residentPropId =
        resident.propertyId ||
        (resident as any).property_id ||
        resident.profile?.propertyId;
      if (residentPropId) {
        const propIdStr =
          typeof residentPropId === "object"
            ? (residentPropId as any)._id
            : residentPropId;
        const matchedProp = properties.find((p) => p._id === propIdStr);
        if (matchedProp) {
          return {
            propertyId: matchedProp._id,
            propertyName: matchedProp.name,
            propertyCode: getPropertyCode(matchedProp),
          };
        }
      }

      if (resident.currentAllocation?.bed) {
        const alloc = getResidentAllocation(resident, residentBedMap);
        if (alloc.propertyName) {
          const matchedProp = properties.find(
            (p) => p.name.toLowerCase() === alloc.propertyName?.toLowerCase(),
          );
          return {
            propertyId: matchedProp?._id,
            propertyName: alloc.propertyName,
            propertyCode: matchedProp
              ? getPropertyCode(matchedProp)
              : undefined,
          };
        }
      }

      const resId = getResidentId(resident);
      if (resId && residentBedMap.has(String(resId))) {
        const bedPropId = residentBedMap.get(String(resId))!.propertyId;
        if (bedPropId) {
          const matchedProp = properties.find((p) => p._id === bedPropId);
          if (matchedProp) {
            return {
              propertyId: matchedProp._id,
              propertyName: matchedProp.name,
              propertyCode: getPropertyCode(matchedProp),
            };
          }
        }
      }

      return {};
    },
    [properties, residentBedMap],
  );

  // Residents scoped to the currently active PG (drives BOTH KPIs and table)
  const scopedResidents = useMemo(() => {
    if (!selectedPropertyFilter || selectedPropertyFilter === "ALL") {
      return residents;
    }
    return residents.filter((r) => {
      const prop = getResidentProperty(r);
      return prop.propertyId === selectedPropertyFilter;
    });
  }, [residents, selectedPropertyFilter, getResidentProperty]);

  const activePropertyName = useMemo(() => {
    if (selectedPropertyFilter === "ALL") return "";
    return (
      properties.find((p) => String(p._id) === String(selectedPropertyFilter))
        ?.name || ""
    );
  }, [properties, selectedPropertyFilter]);

  // Scoped KPIs
  const kpiStats = useMemo(() => {
    const total = scopedResidents.length;
    const allocated = scopedResidents.filter(
      (r) => getResidentAllocation(r, residentBedMap).isAllocated,
    ).length;
    const active = scopedResidents.filter((r) => r.status === "ACTIVE").length;
    const pendingIds = scopedResidents.filter(
      (r) => getResidentIdProofStatus(r) === "PENDING",
    ).length;
    const allocatedPct = total > 0 ? Math.round((allocated / total) * 100) : 0;
    const inactiveCount = Math.max(0, total - active);
    return { total, allocated, active, pendingIds, allocatedPct, inactiveCount };
  }, [scopedResidents, residentBedMap]);

  // Apply allocation, ID proof, and search filters on top of PG-scoped list
  const filteredResidents = useMemo(() => {
    let list = scopedResidents;

    if (allocationFilter === "ALLOCATED") {
      list = list.filter(
        (r) => getResidentAllocation(r, residentBedMap).isAllocated,
      );
    } else if (allocationFilter === "UNALLOCATED") {
      list = list.filter(
        (r) => !getResidentAllocation(r, residentBedMap).isAllocated,
      );
    }

    if (idProofFilter && idProofFilter !== "ALL") {
      list = list.filter((r) => getResidentIdProofStatus(r) === idProofFilter);
    }

    if (!searchQuery.trim()) return list;
    const query = searchQuery.toLowerCase().trim();
    return list.filter((r) => {
      const fullName = getResidentDisplayName(r).toLowerCase();
      const mobile = r.mobile?.toLowerCase() || "";
      const alloc = getResidentAllocation(r, residentBedMap);
      const roomNum = alloc.roomNumber?.toLowerCase() || "";
      const bedNum = alloc.bedNumber?.toLowerCase() || "";
      const prop = getResidentProperty(r);
      const propName = (prop.propertyName || alloc.propertyName || "").toLowerCase();
      const propCode = (prop.propertyCode || "").toLowerCase();

      return (
        fullName.includes(query) ||
        mobile.includes(query) ||
        roomNum.includes(query) ||
        bedNum.includes(query) ||
        propName.includes(query) ||
        propCode.includes(query)
      );
    });
  }, [
    scopedResidents,
    allocationFilter,
    idProofFilter,
    searchQuery,
    residentBedMap,
    getResidentProperty,
  ]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      allocationFilter !== "ALL" ||
      idProofFilter !== "ALL" ||
      statusFilter !== "ALL",
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setAllocationFilter("ALL");
    setIdProofFilter("ALL");
    if (searchParams.has("allocation")) {
      const next = new URLSearchParams(searchParams);
      next.delete("allocation");
      setSearchParams(next, { replace: true });
    }
    if (statusFilter !== "ALL") {
      dispatch(setStatusFilter("ALL"));
    }
  };

  // Build filter-aware empty-state description
  const emptyStateMessage = useMemo(() => {
    const reasons: string[] = [];
    if (searchQuery.trim()) reasons.push(`search "${searchQuery.trim()}"`);
    if (allocationFilter !== "ALL") {
      reasons.push(
        allocationFilter === "ALLOCATED" ? "Allocated only" : "Unallocated only",
      );
    }
    if (idProofFilter !== "ALL") {
      reasons.push(`KYC "${idProofFilter.replace(/_/g, " ")}"`);
    }
    if (statusFilter !== "ALL") {
      reasons.push(`status "${formatStatusLabel(statusFilter)}"`);
    }
    if (reasons.length > 0) {
      return `No residents match ${reasons.join(", ")}${
        activePropertyName ? ` in ${activePropertyName}` : ""
      }.`;
    }
    if (activePropertyName) {
      return `No residents found in ${activePropertyName} yet.`;
    }
    return "Onboard your first resident to start managing stays, KYC, and bed allocations.";
  }, [
    searchQuery,
    allocationFilter,
    idProofFilter,
    statusFilter,
    activePropertyName,
  ]);

  // Modal launchers
  const openOnboardModal = () => {
    // Bug fix: resolve active property ID -> its actual propertyCode
    let preselectedCode = "";
    if (selectedPropertyFilter !== "ALL") {
      const matchedProp = properties.find(
        (p) => String(p._id) === String(selectedPropertyFilter),
      );
      preselectedCode = matchedProp ? getPropertyCode(matchedProp) : "";
    }

    setOnboardFormData({
      mobile: "",
      firstName: "",
      lastName: "",
      gender: "MALE",
      dateOfBirth: "",
      joiningDate: new Date().toISOString().split("T")[0],
      propertyCode: preselectedCode,
      propertyId: "",
    });
    setOnboardFormErrors({});
    setIsOnboardUserModalOpen(true);
  };

  const closeOnboardModal = () => {
    setIsOnboardUserModalOpen(false);
    setOnboardFormErrors({});
  };

  const openVerifyModal = (resident: PgResidentUser) => {
    setVerifyingResident(resident);
    setIsVerifyModalOpen(true);
  };

  const openResidentDetails = (resident: PgResidentUser) => {
    setViewingResident(resident);
    setIsViewDetailsModalOpen(true);
  };

  const openEditResidentModal = (resident: PgResidentUser) => {
    dispatch(setSelectedResident(resident));
    setEditUserFormData({
      firstName: resident.profile?.firstName || "",
      lastName: resident.profile?.lastName || "",
      gender: resident.profile?.gender || "MALE",
      dateOfBirth: resident.profile?.dateOfBirth
        ? resident.profile.dateOfBirth.split("T")[0]
        : "",
      joiningDate: resident.joiningDate
        ? resident.joiningDate.split("T")[0]
        : resident.profile?.joiningDate
          ? resident.profile.joiningDate.split("T")[0]
          : "",
      address: {
        street: resident.profile?.address?.street || "",
        city: resident.profile?.address?.city || "",
        state: resident.profile?.address?.state || "",
        zipCode: resident.profile?.address?.zipCode || "",
      },
      emergencyContact: {
        name: resident.profile?.emergencyContact?.name || "",
        phone: resident.profile?.emergencyContact?.phone || "",
        relationship: resident.profile?.emergencyContact?.relationship || "",
      },
    });
    setIsEditUserModalOpen(true);
  };

  const handleOnboardUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawDigits = onboardFormData.mobile.replace(/\D/g, "");

    if (!rawDigits) {
      setOnboardFormErrors({ mobile: "Mobile number is required" });
      return;
    }
    if (rawDigits.length !== 10) {
      setOnboardFormErrors({
        mobile: "Mobile number must be exactly 10 digits",
      });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(rawDigits)) {
      setOnboardFormErrors({
        mobile:
          "Please enter a valid 10-digit mobile number (starts with 6, 7, 8, or 9)",
      });
      return;
    }

    let isoDob: string | undefined;
    if (onboardFormData.dateOfBirth && onboardFormData.dateOfBirth.trim()) {
      try {
        const d = new Date(onboardFormData.dateOfBirth.trim());
        if (!isNaN(d.getTime())) isoDob = d.toISOString();
      } catch {
        // ignore invalid date
      }
    }

    const chosenCode = onboardFormData.propertyCode?.trim() || "";
    const matchedProperty = chosenCode
      ? properties.find(
          (p) =>
            getPropertyCode(p) === chosenCode.toUpperCase() ||
            (p.code || p.propertyCode || "").toUpperCase() ===
              chosenCode.toUpperCase(),
        )
      : undefined;

    const payload: CreatePgUserDTO = {
      mobile: `+91${rawDigits}`,
      firstName: onboardFormData.firstName.trim(),
      lastName: onboardFormData.lastName.trim(),
      gender: onboardFormData.gender,
      ...(isoDob ? { dateOfBirth: isoDob } : {}),
      ...(onboardFormData.joiningDate?.trim()
        ? { joiningDate: onboardFormData.joiningDate.trim() }
        : {}),
      ...(chosenCode ? { propertyCode: chosenCode } : {}),
    };

    const result = await dispatch(createPgUserThunk(payload));
    if (createPgUserThunk.fulfilled.match(result)) {
      closeOnboardModal();
      dispatch(
        fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter),
      );
      loadOccupancyData();

      const resPayload = result.payload as any;
      const plainPassword = resPayload?.credentials?.plainPassword || "";
      const whatsAppShareLink =
        resPayload?.credentials?.whatsAppShareLink || "";
      const userId = resPayload?.user?._id || resPayload?._id;

      if (plainPassword || whatsAppShareLink) {
        setCreatedCredentials({
          name: `${payload.firstName} ${payload.lastName}`,
          mobile: payload.mobile,
          plainPassword,
          whatsAppShareLink,
          userId,
          propertyName: matchedProperty?.name || activePropertyName || undefined,
        });
      } else {
        showToastSuccess("Resident Onboarded Successfully!");
      }
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    } else if (createPgUserThunk.rejected.match(result)) {
      const errMsg = result.payload || error || "Failed to onboard resident";
      if (
        errMsg.includes("occupying a bed") ||
        errMsg.includes("RESIDENT_CURRENTLY_OCCUPIED") ||
        errMsg.includes("vacated")
      ) {
        showErrorAlert(
          "Resident Occupied Elsewhere",
          errMsg ||
            "This resident currently holds an active bed in another PG. The resident must be vacated by their previous PG first.",
        );
      }
    }
  };

  const handleUpdateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResident) return;
    const selId = getResidentId(selectedResident);
    if (!selId) return;
    const result = await dispatch(
      updatePgUserThunk({ userId: selId, profileData: editUserFormData }),
    );
    if (updatePgUserThunk.fulfilled.match(result)) {
      setIsEditUserModalOpen(false);
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const handleStatusChange = (userId: string, newStatus: UserStatus) => {
    dispatch(updatePgUserStatusThunk({ userId, status: newStatus }));
    setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
  };

  const handleAssignBedFromCredentials = () => {
    const uId = createdCredentials?.userId;
    setCreatedCredentials(null);
    navigate(
      uId ? `/rooms-beds?assignUserId=${uId}` : "/rooms-beds?bedStatus=AVAILABLE",
    );
  };

  const openWhatsAppChat = (mobile: string) => {
    const rawMobile = mobile.replace(/\D/g, "");
    window.open(`https://wa.me/${rawMobile}`, "_blank", "noopener,noreferrer");
  };

  // Shared ⋮ menu renderer for both desktop rows and mobile cards
  const renderActionMenu = (
    resident: PgResidentUser,
    isAllocated: boolean,
    menuKey: string,
    openUpward: boolean,
  ) => {
    const residentId = getResidentId(resident);
    return (
      <div
        role="menu"
        className={`absolute right-0 z-30 w-48 rounded-xl bg-white border border-[#DCE5DF] shadow-lg shadow-[#17251D]/10 py-1 text-xs text-left ${
          openUpward ? "bottom-full mb-1" : "top-full mt-1"
        }`}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            openResidentDetails(resident);
          }}
          className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
        >
          <Info size={13} className="text-[#164E35]" />
          <span>View Details</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            openVerifyModal(resident);
          }}
          className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
        >
          <ShieldCheck size={13} className="text-[#164E35]" />
          <span>Verify ID Proof</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            openEditResidentModal(resident);
          }}
          className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
        >
          <Edit size={13} className="text-[#5C6B62]" />
          <span>Edit Profile</span>
        </button>

        {isAllocated ? (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuKey(null);
              navigate(
                `/rooms-beds?bedStatus=OCCUPIED&search=${encodeURIComponent(
                  resident.profile?.firstName || "",
                )}`,
              );
            }}
            className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
          >
            <BedDouble size={13} className="text-[#164E35]" />
            <span>View Allocation</span>
          </button>
        ) : (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuKey(null);
              navigate(`/rooms-beds?assignUserId=${residentId}`);
            }}
            className="w-full px-3 py-2 font-semibold text-[#164E35] hover:bg-[#EEF5F0] flex items-center gap-2 transition cursor-pointer"
          >
            <BedDouble size={13} />
            <span>Assign Bed</span>
          </button>
        )}

        {/* Set Status options */}
        <div className="my-1 border-t border-[#EDF1EE] pt-1.5 px-3 pb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C8A81] block mb-1.5">
            Set Status
          </span>
          <div className="grid grid-cols-2 gap-1">
            {STATUS_OPTIONS.map((opt) => {
              const isCurrent = resident.status === opt;
              return (
                <button
                  key={`${menuKey}-${opt}`}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    setOpenMenuKey(null);
                    handleStatusChange(residentId, opt);
                  }}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold border transition text-center ${
                    isCurrent
                      ? `${getStatusBadgeClass(opt)} cursor-default`
                      : "bg-white border-[#E5ECE7] text-[#5C6B62] hover:bg-[#F4F7F5] hover:text-[#17251D] cursor-pointer"
                  }`}
                >
                  {formatStatusLabel(opt)}
                </button>
              );
            })}
          </div>
        </div>

        {resident.mobile && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpenMenuKey(null);
              openWhatsAppChat(resident.mobile);
            }}
            className="w-full px-3 py-2 font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition cursor-pointer border-t border-[#EDF1EE]"
          >
            <MessageCircle size={13} className="text-emerald-600" />
            <span>Chat on WhatsApp</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Borderless Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Users size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
              Residents
            </h1>
            <p className="text-xs text-[#5C6B62]">
              Manage residents, KYC verification, and bed allocations
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openOnboardModal}
          className="h-10 px-4.5 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#164E35]/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <UserPlus size={15} />
          <span>Onboard Resident</span>
        </button>
      </header>

      {/* 2. KPI Summary Strip (Scoped to Active PG) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center gap-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="w-9 h-9 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
            <Users size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] truncate">
              Total Residents
            </p>
            <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
              {kpiStats.total}
            </p>
          </div>
        </div>

        <div className="bg-[#F2FBF5] rounded-2xl border border-[#CBEAD6] px-4 py-3.5 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#DAF3E3] text-[#1E6042] border border-[#BCE5CC] flex items-center justify-center shrink-0">
              <BedDouble size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#2F6A4A] truncate">
                Allocated
              </p>
              <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                {kpiStats.allocated}
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-block text-[10.5px] font-bold text-[#1E6042] bg-white/85 border border-[#BCE5CC] px-2 py-0.5 rounded-full whitespace-nowrap tabular-nums">
            {kpiStats.allocatedPct}%
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3.5 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EEF5F0] text-[#1E6042] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <CheckCircle2 size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] truncate">
                Active
              </p>
              <p className="text-xl font-black text-[#17251D] leading-tight tabular-nums">
                {kpiStats.active}
              </p>
            </div>
          </div>
          {kpiStats.inactiveCount > 0 && (
            <span className="hidden sm:inline-block text-[10px] font-semibold text-[#5C6B62] bg-[#F4F7F5] border border-[#DCE5DF] px-2 py-0.5 rounded-full whitespace-nowrap tabular-nums">
              {kpiStats.inactiveCount} other
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            setIdProofFilter(idProofFilter === "PENDING" ? "ALL" : "PENDING")
          }
          className={`rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-2 text-left transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
            idProofFilter === "PENDING"
              ? "bg-amber-50 border-amber-300 ring-1 ring-amber-300"
              : "bg-white border-[#DCE5DF] hover:bg-[#F8FAF8]"
          }`}
          title="Click to filter pending ID verifications"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                kpiStats.pendingIds > 0
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-[#F4F7F5] text-[#6B7A71] border-[#DCE5DF]"
              }`}
            >
              <ShieldCheck size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62] truncate">
                Pending IDs
              </p>
              <p
                className={`text-xl font-black leading-tight tabular-nums ${
                  kpiStats.pendingIds > 0 ? "text-amber-800" : "text-[#17251D]"
                }`}
              >
                {kpiStats.pendingIds}
              </p>
            </div>
          </div>
          {idProofFilter === "PENDING" && (
            <span className="hidden sm:inline-block text-[10px] font-bold text-amber-800 bg-white border border-amber-300 px-2 py-0.5 rounded-full whitespace-nowrap">
              Filtered
            </span>
          )}
        </button>
      </div>

      {/* 3. Compact Unified Toolbar */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search by name, mobile, room, or bed..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-[#7C8A81] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          {/* Allocation Filter */}
          <div className="relative sm:w-36">
            <select
              aria-label="Filter by Allocation"
              value={allocationFilter}
              onChange={(e) =>
                setAllocationFilter(e.target.value as AllocationFilter)
              }
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Beds</option>
              <option value="ALLOCATED">Allocated</option>
              <option value="UNALLOCATED">Unallocated</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* ID Proof Filter */}
          <div className="relative sm:w-40">
            <select
              aria-label="Filter by ID Proof Status"
              value={idProofFilter}
              onChange={(e) => setIdProofFilter(e.target.value)}
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All KYC</option>
              <option value="PENDING">
                Pending {kpiStats.pendingIds > 0 ? `(${kpiStats.pendingIds})` : ""}
              </option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="NOT_UPLOADED">No Document</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {/* Resident Status Filter */}
          <div className="relative sm:w-36">
            <select
              aria-label="Filter by Resident Status"
              value={statusFilter}
              onChange={(e) =>
                dispatch(setStatusFilter(e.target.value as UserStatus | "ALL"))
              }
              className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="PENDING">Pending</option>
            </select>
            <ChevronDown
              size={14}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Operational Messages */}
      {successMessage && (
        <div className="px-4 py-3 rounded-2xl bg-[#EEF4F1] border border-[#C5DCCE] text-[#1E6042] text-xs flex items-center gap-2">
          <CheckCircle size={15} className="shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0 text-rose-600" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* 4. Residents List (Mobile Cards + Clean 6-Column Desktop Table) */}
      <div
        ref={menuContainerRef}
        className="bg-white border border-[#DCE5DF] rounded-2xl shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
      >
        {isLoading && residents.length === 0 ? (
          <div className="p-14 text-center text-[#5C6B62] text-xs space-y-2">
            <RefreshCw
              size={22}
              className="animate-spin mx-auto text-[#164E35]"
            />
            <p className="font-medium">Loading residents...</p>
          </div>
        ) : filteredResidents.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#1E6042] flex items-center justify-center mx-auto">
              <Users size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#17251D]">
                {hasActiveFilters ? "No matching residents" : "No residents yet"}
              </h3>
              <p className="text-xs text-[#5C6B62] max-w-md mx-auto">
                {emptyStateMessage}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-9 px-4 rounded-xl border border-[#DCE5DF] text-[#17251D] text-xs font-semibold hover:bg-[#F4F7F5] transition cursor-pointer"
                >
                  Reset Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openOnboardModal}
                  className="h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <UserPlus size={14} />
                  <span>Onboard Resident</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#EDF1EE]">
              {filteredResidents.filter(Boolean).map((resident, idx) => {
                const residentId = getResidentId(resident);
                const residentName = getResidentDisplayName(resident);
                const avatarLetter = getResidentAvatarLetter(resident);
                const alloc = getResidentAllocation(resident, residentBedMap);
                const docStatus = getResidentIdProofStatus(resident);
                const rejectionReason =
                  getResidentIdProofRejectionReason(resident);
                const menuKey = `mobile-${residentId || idx}`;
                const isMenuOpen = openMenuKey === menuKey;
                const openUpward =
                  filteredResidents.length > 1 &&
                  idx >= filteredResidents.length - 1;

                return (
                  <div key={menuKey} className="p-4 space-y-3 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center font-bold text-xs shrink-0">
                          {avatarLetter}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-[#17251D] block truncate text-sm">
                            {residentName}
                          </span>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#5C6B62]">
                            {resident.mobile && (
                              <a
                                href={`tel:${resident.mobile}`}
                                className="font-mono hover:text-[#164E35]"
                              >
                                {formatPhoneDisplay(resident.mobile)}
                              </a>
                            )}
                            {selectedPropertyFilter === "ALL" &&
                              alloc.propertyName && (
                                <>
                                  <span>•</span>
                                  <span className="truncate max-w-[110px]">
                                    {alloc.propertyName}
                                  </span>
                                </>
                              )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getStatusBadgeClass(
                            resident.status,
                          )}`}
                        >
                          {formatStatusLabel(resident.status)}
                        </span>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuKey(isMenuOpen ? null : menuKey)
                            }
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            aria-label={`Actions for ${residentName}`}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                              isMenuOpen
                                ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                : "border-[#DCE5DF] text-[#6B7A71] hover:text-[#17251D]"
                            }`}
                          >
                            <MoreVertical size={14} />
                          </button>
                          {isMenuOpen &&
                            renderActionMenu(
                              resident,
                              alloc.isAllocated,
                              menuKey,
                              openUpward,
                            )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F8FAF8] border border-[#E5ECE7] text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                          Room &amp; Bed
                        </span>
                        {alloc.isAllocated ? (
                          <span className="font-bold text-[#17251D] block truncate mt-0.5">
                            {alloc.roomNumber || "Room"}
                            {alloc.bedNumber ? ` • ${alloc.bedNumber}` : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center mt-0.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                            Unallocated
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                          Rent &amp; Due
                        </span>
                        {alloc.isAllocated ? (
                          <span className="font-bold text-[#164E35] block truncate mt-0.5 tabular-nums">
                            {alloc.rentAmount !== undefined &&
                            alloc.rentAmount !== null
                              ? `₹${Number(alloc.rentAmount).toLocaleString()}/mo`
                              : "—"}
                          </span>
                        ) : (
                          <span className="text-[#5C6B62] block truncate mt-0.5">
                            {resident.joiningDate ||
                            resident.profile?.joiningDate
                              ? `Joined ${formatDate(
                                  resident.joiningDate ||
                                    resident.profile?.joiningDate,
                                )}`
                              : "—"}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 flex items-center justify-between pt-2 border-t border-[#E5ECE7]">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7A71]">
                          KYC
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(resident)}
                            className="cursor-pointer"
                          >
                            <IdProofStatusBadge
                              status={docStatus}
                              rejectionReason={rejectionReason}
                              size="sm"
                            />
                          </button>
                          {docStatus === "PENDING" && (
                            <button
                              type="button"
                              onClick={() => openVerifyModal(resident)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#164E35] text-white cursor-pointer"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {!alloc.isAllocated && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/rooms-beds?assignUserId=${residentId}`)
                        }
                        className="w-full h-9 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BedDouble size={13} />
                        <span>Assign Bed</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop 6-Column Table */}
            <div className="hidden md:block overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left text-xs text-[#17251D] border-collapse">
                <thead>
                  <tr className="bg-[#F4F7F5] text-[10.5px] uppercase font-bold text-[#5C6B62] tracking-wider border-b border-[#DCE5DF]">
                    <th className="py-3 px-4 rounded-tl-2xl">Resident</th>
                    <th className="py-3 px-3">Room &amp; Bed</th>
                    <th className="py-3 px-3">Rent &amp; Due</th>
                    <th className="py-3 px-3">KYC</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right rounded-tr-2xl">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE]">
                  {filteredResidents.filter(Boolean).map((resident, idx) => {
                    const residentId = getResidentId(resident);
                    const residentName = getResidentDisplayName(resident);
                    const avatarLetter = getResidentAvatarLetter(resident);
                    const alloc = getResidentAllocation(
                      resident,
                      residentBedMap,
                    );
                    const docStatus = getResidentIdProofStatus(resident);
                    const rejectionReason =
                      getResidentIdProofRejectionReason(resident);
                    const propInfo = getResidentProperty(resident);
                    const menuKey = `desktop-${residentId || idx}`;
                    const isMenuOpen = openMenuKey === menuKey;
                    const openUpward =
                      filteredResidents.length > 1 &&
                      idx >= filteredResidents.length - 2;

                    return (
                      <tr
                        key={menuKey}
                        className="hover:bg-[#F8FAF8] transition-colors"
                      >
                        {/* 1. Resident (Name + Phone inline) */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center font-bold text-xs shrink-0">
                              {avatarLetter}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => openResidentDetails(resident)}
                                className="font-bold text-[#17251D] hover:text-[#164E35] transition-colors cursor-pointer block truncate max-w-[200px] text-left"
                              >
                                {residentName}
                              </button>
                              <div className="flex items-center gap-1.5 text-[11px] text-[#5C6B62]">
                                <span className="font-mono">
                                  {formatPhoneDisplay(resident.mobile)}
                                </span>
                                {selectedPropertyFilter === "ALL" &&
                                  (propInfo.propertyCode ||
                                    alloc.propertyName) && (
                                    <span className="px-1.5 py-px rounded bg-[#F2F6F3] border border-[#DCE5DF] text-[9.5px] font-bold text-[#28513D] font-mono">
                                      {propInfo.propertyCode ||
                                        alloc.propertyName}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. Room & Bed */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          {alloc.isAllocated ? (
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-[#17251D]">
                                  {alloc.roomNumber || "Room"}
                                </span>
                                {alloc.bedNumber && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#EEF5F0] text-[#164E35] border border-[#CBEAD6] text-[10px] font-bold">
                                    <BedDouble size={10} />
                                    {alloc.bedNumber}
                                  </span>
                                )}
                              </div>
                              {alloc.roomType && (
                                <span className="text-[10.5px] text-[#6B7A71] block capitalize">
                                  {formatRoomType(alloc.roomType)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10.5px] font-semibold">
                              Unallocated
                            </span>
                          )}
                        </td>

                        {/* 3. Rent & Due */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          {alloc.isAllocated ? (
                            <div className="space-y-0.5">
                              <span className="font-bold text-[#164E35] block tabular-nums">
                                {alloc.rentAmount !== undefined &&
                                alloc.rentAmount !== null
                                  ? `₹${Number(alloc.rentAmount).toLocaleString()}`
                                  : "—"}
                                <span className="text-[10px] font-normal text-[#6B7A71]">
                                  {" "}
                                  / mo
                                </span>
                              </span>
                              <span className="text-[10.5px] text-[#5C6B62] block">
                                {alloc.dueDayOfMonth
                                  ? `Due ${getOrdinalSuffix(alloc.dueDayOfMonth)}`
                                  : "No due date"}
                                {alloc.depositAmount !== undefined &&
                                alloc.depositAmount !== null
                                  ? ` · Dep ₹${Number(alloc.depositAmount).toLocaleString()}`
                                  : ""}
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="text-[10.5px] text-[#5C6B62] block">
                                {resident.deposit || resident.depositRecord
                                  ? `Dep ₹${Number(
                                      resident.deposit?.depositAmount ??
                                        resident.deposit?.amount ??
                                        resident.depositRecord?.amount ??
                                        0,
                                    ).toLocaleString()}`
                                  : "—"}
                              </span>
                              {(resident.joiningDate ||
                                resident.profile?.joiningDate) && (
                                <span className="text-[10px] text-[#7C8A81] block">
                                  Joined{" "}
                                  {formatDate(
                                    resident.joiningDate ||
                                      resident.profile?.joiningDate,
                                  )}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* 4. KYC (Single clickable badge; Review button only when PENDING) */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openVerifyModal(resident)}
                              className="transition hover:opacity-85 cursor-pointer text-left"
                              title="View or verify ID proof"
                            >
                              <IdProofStatusBadge
                                status={docStatus}
                                rejectionReason={rejectionReason}
                                size="sm"
                              />
                            </button>
                            {docStatus === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => openVerifyModal(resident)}
                                className="h-6 px-2 rounded-md text-[10px] font-bold bg-[#164E35] hover:bg-[#103A27] text-white transition cursor-pointer"
                              >
                                Review
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 5. Status (Clean badge; changed inside ⋮ menu) */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${getStatusBadgeClass(
                              resident.status,
                            )}`}
                          >
                            {formatStatusLabel(resident.status)}
                          </span>
                        </td>

                        {/* 6. Actions (Assign Bed only when unallocated + ⋮ menu) */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!alloc.isAllocated && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/rooms-beds?assignUserId=${residentId}`,
                                  )
                                }
                                className="h-8 px-2.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              >
                                <BedDouble size={12} />
                                <span>Assign Bed</span>
                              </button>
                            )}

                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenuKey(isMenuOpen ? null : menuKey)
                                }
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                aria-label={`More actions for ${residentName}`}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                                  isMenuOpen
                                    ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                    : "border-[#DCE5DF] text-[#6B7A71] hover:text-[#17251D] hover:bg-[#F2F6F3]"
                                }`}
                              >
                                <MoreVertical size={14} />
                              </button>

                              {isMenuOpen &&
                                renderActionMenu(
                                  resident,
                                  alloc.isAllocated,
                                  menuKey,
                                  openUpward,
                                )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Extracted Modals */}
      <OnboardResidentModal
        isOpen={isOnboardUserModalOpen}
        onClose={closeOnboardModal}
        onSubmit={handleOnboardUser}
        formData={onboardFormData}
        setFormData={setOnboardFormData}
        formErrors={onboardFormErrors}
        clearMobileError={() =>
          setOnboardFormErrors((prev) => ({ ...prev, mobile: undefined }))
        }
        properties={properties}
        isSubmitting={isSubmitting}
        error={error}
      />

      {createdCredentials && (
        <ResidentCredentialsModal
          credentials={createdCredentials}
          onClose={() => setCreatedCredentials(null)}
          onAssignBedNow={handleAssignBedFromCredentials}
        />
      )}

      {isEditUserModalOpen && selectedResident && (
        <EditResidentModal
          resident={selectedResident}
          formData={editUserFormData}
          setFormData={setEditUserFormData}
          onSubmit={handleUpdateResident}
          onClose={() => setIsEditUserModalOpen(false)}
          isSubmitting={isSubmitting}
        />
      )}

      {isViewDetailsModalOpen && viewingResident && (
        <ResidentDetailsModal
          resident={viewingResident}
          residentBedMap={residentBedMap}
          onClose={() => setIsViewDetailsModalOpen(false)}
          onAssignBed={(resId) =>
            navigate(`/rooms-beds?assignUserId=${resId}`)
          }
          onViewBed={(searchName) =>
            navigate(
              `/rooms-beds?bedStatus=OCCUPIED&search=${encodeURIComponent(searchName)}`,
            )
          }
          onVerifyIdProof={(res) => openVerifyModal(res)}
        />
      )}

      {isVerifyModalOpen && verifyingResident && (
        <IdProofVerificationModal
          isOpen={isVerifyModalOpen}
          onClose={() => {
            setIsVerifyModalOpen(false);
            setVerifyingResident(null);
          }}
          resident={verifyingResident}
        />
      )}
    </div>
  );
}

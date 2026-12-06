import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  User,
  UserPlus,
  Edit,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  BedDouble,
  ArrowUpRight,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
  Search,
  Info,
  ShieldCheck,
  MoreVertical,
  MessageCircle,
  Building2,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { IdProofStatusBadge } from "../components/IdProofStatusBadge";
import { IdProofVerificationModal } from "../components/IdProofVerificationModal";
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
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getPropertyCode } from "../../properties/propertyUtils";
import type { Property } from "../../../types/property.types";
import type { Bed, Room } from "../../../types/roomBed.types";
import type {
  CreatePgUserDTO,
  UpdateProfileDTO,
  UserStatus,
  PgResidentUser,
} from "../../../types/management.types";

interface ResidentAllocationData {
  isAllocated: boolean;
  bedId?: string;
  bedNumber?: string;
  roomNumber?: string;
  roomType?: string;
  sharingCount?: number;
  rentAmount?: number;
  depositAmount?: number;
  maintenanceAmount?: number;
  dueDayOfMonth?: number;
  allocatedAt?: string;
  propertyName?: string;
  pgName?: string;
}

const getResidentAllocation = (
  resident: PgResidentUser,
  residentBedMap?: Map<string, { bed: Bed; roomNumber: string; rent?: number; dueDay?: number }>
): ResidentAllocationData => {
  // 1. Direct currentAllocation from API response
  if (resident.currentAllocation?.bed) {
    const { bed, room } = resident.currentAllocation;
    const rawRoomNum = room?.roomNumber ? String(room.roomNumber).trim() : "";
    const displayRoomNum = rawRoomNum
      ? rawRoomNum.toLowerCase().startsWith("room")
        ? rawRoomNum
        : `Room ${rawRoomNum}`
      : "";

    return {
      isAllocated: true,
      bedId: bed._id,
      bedNumber: bed.bedNumber,
      roomNumber: displayRoomNum || "Room",
      roomType: room?.roomType,
      sharingCount: room?.sharingCount,
      rentAmount: bed.rentAmount,
      depositAmount: bed.depositAmount,
      maintenanceAmount: bed.maintenanceAmount,
      dueDayOfMonth: bed.dueDayOfMonth,
      allocatedAt: bed.allocatedAt,
      propertyName: resident.currentProperty?.name,
      pgName: resident.currentPg?.name,
    };
  }

  // 2. Secondary fallback: check residentBedMap
  const resId = resident._id || (resident as any).id || (resident as any).userId;
  if (residentBedMap && resId && residentBedMap.has(String(resId))) {
    const fallback = residentBedMap.get(String(resId))!;
    const rawBed = fallback.bed;
    return {
      isAllocated: true,
      bedId: rawBed._id,
      bedNumber: rawBed.bedNumber,
      roomNumber: fallback.roomNumber,
      roomType: (rawBed as any).roomType,
      sharingCount: undefined,
      rentAmount: fallback.rent ?? rawBed.rentAmount,
      depositAmount: rawBed.allocation?.depositAmount ?? rawBed.depositAmount,
      maintenanceAmount: rawBed.allocation?.maintenanceAmount ?? rawBed.maintenanceAmount,
      dueDayOfMonth: fallback.dueDay ?? rawBed.dueDayOfMonth,
      allocatedAt: rawBed.allocation?.allocatedAt ?? (rawBed as any).allocatedAt,
      propertyName: undefined,
      pgName: undefined,
    };
  }

  return {
    isAllocated: false,
  };
};

const getOrdinalSuffix = (day?: number | string | null): string => {
  if (day === undefined || day === null || day === "") return "—";
  const n = typeof day === "string" ? parseInt(day, 10) : day;
  if (isNaN(n)) return String(day);
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
};

const formatRoomType = (type?: string): string => {
  if (!type) return "";
  switch (type.toUpperCase()) {
    case "SINGLE":
      return "Single";
    case "DOUBLE_SHARING":
      return "2-Sharing";
    case "TRIPLE_SHARING":
      return "3-Sharing";
    case "FOUR_SHARING":
      return "4-Sharing";
    default:
      return type.replace(/_/g, " ").toLowerCase();
  }
};

const formatDate = (isoString?: string | null): string => {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export default function ResidentDirectoryPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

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

  // Occupancy and bed allocation states
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState<string>("ALL");
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modal states
  const [isOnboardUserModalOpen, setIsOnboardUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false);
  const [viewingResident, setViewingResident] = useState<PgResidentUser | null>(null);

  // ID Proof Verification modal state
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyingResident, setVerifyingResident] = useState<PgResidentUser | null>(null);

  // ID Proof Filter state (ALL, PENDING, VERIFIED, REJECTED, NOT_UPLOADED)
  const [idProofFilter, setIdProofFilter] = useState<string>("ALL");

  // Row action menu dropdown
  const [activeMenuResidentId, setActiveMenuResidentId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuResidentId(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveMenuResidentId(null);
      }
    };
    if (activeMenuResidentId) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeMenuResidentId]);

  // Onboard user form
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

  // Newly onboarded credentials display modal
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    mobile: string;
    plainPassword: string;
    whatsAppShareLink?: string;
    userId?: string;
  } | null>(null);
  const [isCopiedCreds, setIsCopiedCreds] = useState(false);
  const [showCreatedPassword, setShowCreatedPassword] = useState(true);

  // Edit user profile form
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
      if (propsRes.status === "fulfilled" && propsRes.value?.success && Array.isArray(propsRes.value.data)) {
        setProperties(propsRes.value.data);
      }
      if (bedsRes.status === "fulfilled" && bedsRes.value?.success && Array.isArray(bedsRes.value.data)) {
        setOccupiedBeds(bedsRes.value.data);
      }
      if (roomsRes.status === "fulfilled" && roomsRes.value?.success && Array.isArray(roomsRes.value.data)) {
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

  // Lookup map of rooms
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);

  // Map resident userId -> allocated bed & room details (fallback lookup)
  const residentBedMap = useMemo(() => {
    const map = new Map<string, { bed: Bed; roomNumber: string; rent?: number; dueDay?: number; propertyId?: string }>();
    for (const bed of occupiedBeds) {
      const rawUserId =
        (typeof bed.userId === "object" ? bed.userId?._id : bed.userId) ||
        (typeof bed.allocatedTo === "string" ? bed.allocatedTo : null) ||
        (typeof bed.allocation?.userId === "object" ? (bed.allocation.userId as any)?._id : bed.allocation?.userId);

      if (rawUserId) {
        const rId = typeof bed.roomId === "object" ? bed.roomId?._id : bed.roomId;
        const room = (rId ? roomMap.get(rId) : null) || (typeof bed.roomId === "object" ? (bed.roomId as any) : null);
        const roomNumber = room?.roomNumber ? `Room ${room.roomNumber}` : "Room";
        const rent = bed.allocation?.rentAmount ?? bed.rentAmount;
        const dueDay = bed.allocation?.dueDayOfMonth ?? bed.dueDayOfMonth;
        const pId =
          (typeof bed.propertyId === "object" ? bed.propertyId?._id : bed.propertyId) ||
          (typeof room?.propertyId === "object" ? room.propertyId?._id : room?.propertyId);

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

  // Resolve property association (by propertyCode, propertyId, currentProperty, or allocation)
  const getResidentProperty = useCallback(
    (resident: PgResidentUser): { propertyId?: string; propertyName?: string; propertyCode?: string } => {
      // 1. Direct propertyCode on resident or resident.profile
      const residentPropCode =
        (resident.propertyCode || (resident as any).property_code || resident.profile?.propertyCode || "").trim().toUpperCase();

      if (residentPropCode) {
        const matchedProp = properties.find(
          (p) =>
            getPropertyCode(p) === residentPropCode ||
            (p.code || p.propertyCode || "").toUpperCase() === residentPropCode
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
          propertyName: (resident as any).propertyName || `PG (${residentPropCode})`,
        };
      }

      // 2. Direct currentProperty on resident
      if (resident.currentProperty?._id) {
        const prop = properties.find((p) => p._id === resident.currentProperty?._id);
        return {
          propertyId: resident.currentProperty._id,
          propertyName: resident.currentProperty.name,
          propertyCode: prop
            ? getPropertyCode(prop)
            : (resident.currentProperty as any).code || (resident as any).propertyCode,
        };
      }

      // 3. propertyId on resident or resident.profile
      const residentPropId =
        resident.propertyId || (resident as any).property_id || resident.profile?.propertyId;
      if (residentPropId) {
        const propIdStr = typeof residentPropId === "object" ? (residentPropId as any)._id : residentPropId;
        const matchedProp = properties.find((p) => p._id === propIdStr);
        if (matchedProp) {
          return {
            propertyId: matchedProp._id,
            propertyName: matchedProp.name,
            propertyCode: getPropertyCode(matchedProp),
          };
        }
      }

      // 4. From currentAllocation
      if (resident.currentAllocation?.bed) {
        const alloc = getResidentAllocation(resident, residentBedMap);
        if (alloc.propertyName) {
          const matchedProp = properties.find(
            (p) => p.name.toLowerCase() === alloc.propertyName?.toLowerCase()
          );
          return {
            propertyId: matchedProp?._id,
            propertyName: alloc.propertyName,
            propertyCode: matchedProp ? getPropertyCode(matchedProp) : undefined,
          };
        }
      }

      // 5. From residentBedMap (allocated bed)
      const resId = resident._id || (resident as any).id || (resident as any).userId;
      if (residentBedMap && resId && residentBedMap.has(String(resId))) {
        const allocInfo = residentBedMap.get(String(resId))!;
        const bedPropId = allocInfo.propertyId;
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
    [properties, residentBedMap]
  );

  // Count of active residents with allocated beds
  const totalAllocated = useMemo(() => {
    return residents.filter((r) => {
      const alloc = getResidentAllocation(r, residentBedMap);
      return alloc.isAllocated;
    }).length;
  }, [residents, residentBedMap]);

  // Active residents count
  const activeResidentsCount = useMemo(() => {
    return residents.filter((r) => r.status === "ACTIVE").length;
  }, [residents]);

  // Pending ID Proof verification count
  const pendingVerificationCount = useMemo(() => {
    return residents.filter((r) => {
      const docStatus = (r.idProof?.status || (r.profile as any)?.idProof?.status || "").toUpperCase();
      return docStatus === "PENDING";
    }).length;
  }, [residents]);

  const openVerifyModal = (resident: PgResidentUser) => {
    setVerifyingResident(resident);
    setIsVerifyModalOpen(true);
  };

  const handleRefresh = () => {
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
    loadOccupancyData();
  };

  // Filtered residents based on search query, property filter, and ID proof filter
  const filteredResidents = useMemo(() => {
    let list = residents;

    if (selectedPropertyFilter && selectedPropertyFilter !== "ALL") {
      list = list.filter((r) => {
        const prop = getResidentProperty(r);
        return prop.propertyId === selectedPropertyFilter;
      });
    }

    if (idProofFilter && idProofFilter !== "ALL") {
      list = list.filter((r) => {
        const docStatus = (r.idProof?.status || (r.profile as any)?.idProof?.status || "NOT_UPLOADED").toUpperCase();
        return docStatus === idProofFilter;
      });
    }

    if (!searchQuery.trim()) return list;
    const query = searchQuery.toLowerCase().trim();
    return list.filter((r) => {
      const fn = r.profile?.firstName?.toLowerCase() || (r as any).firstName?.toLowerCase() || "";
      const ln = r.profile?.lastName?.toLowerCase() || (r as any).lastName?.toLowerCase() || "";
      const fullName = `${fn} ${ln}`.trim() || (r as any).name?.toLowerCase() || (r as any).fullName?.toLowerCase() || "";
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
  }, [residents, selectedPropertyFilter, idProofFilter, searchQuery, residentBedMap, getResidentProperty]);

  const openOnboardModal = () => {
    setOnboardFormData({
      mobile: "",
      firstName: "",
      lastName: "",
      gender: "MALE",
      dateOfBirth: "",
      joiningDate: new Date().toISOString().split("T")[0],
      propertyCode: selectedPropertyFilter !== "ALL" ? selectedPropertyFilter : "",
      propertyId: "",
    });
    setOnboardFormErrors({});
    setIsOnboardUserModalOpen(true);
  };

  const closeOnboardModal = () => {
    setIsOnboardUserModalOpen(false);
    setOnboardFormErrors({});
  };

  const handleCopyCreatedPassword = async () => {
    if (!createdCredentials?.plainPassword) return;
    try {
      await navigator.clipboard.writeText(createdCredentials.plainPassword);
      setIsCopiedCreds(true);
      showToastSuccess("Copied!", "Password copied to clipboard");
      setTimeout(() => setIsCopiedCreds(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleShareWhatsApp = () => {
    if (!createdCredentials) return;
    if (createdCredentials.whatsAppShareLink) {
      window.open(createdCredentials.whatsAppShareLink, "_blank", "noopener,noreferrer");
    } else {
      const rawMobile = createdCredentials.mobile.replace(/\D/g, "");
      const waUrl = `https://wa.me/${rawMobile}?text=*Welcome%20to%20Sunrise%20PG!*%0A%0AYour%20Residoz%20account%20has%20been%20created.%20Use%20the%20details%20below%20to%20log%20in%3A%0A%0A*Mobile%3A*%20${encodeURIComponent(createdCredentials.mobile)}%0A*Password%3A*%20${encodeURIComponent(createdCredentials.plainPassword)}%0A%0APlease%20change%20your%20password%20after%20your%20first%20login%0A%0A-%20Powered%20by%20*Residoz*`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleAssignBedFromCredentials = () => {
    const uId = createdCredentials?.userId;
    setCreatedCredentials(null);
    navigate(uId ? `/bed-allocation?userId=${uId}` : "/bed-allocation");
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
        mobile: "Please enter a valid 10-digit mobile number (starts with 6, 7, 8, or 9)",
      });
      return;
    }

    // Convert dateOfBirth to ISO string only if provided
    let isoDob: string | undefined = undefined;
    if (onboardFormData.dateOfBirth && onboardFormData.dateOfBirth.trim()) {
      try {
        const d = new Date(onboardFormData.dateOfBirth.trim());
        if (!isNaN(d.getTime())) {
          isoDob = d.toISOString();
        }
      } catch {
        // ignore invalid date
      }
    }

    const payload: CreatePgUserDTO = {
      mobile: `+91${rawDigits}`,
      firstName: onboardFormData.firstName.trim(),
      lastName: onboardFormData.lastName.trim(),
      gender: onboardFormData.gender,
      ...(isoDob ? { dateOfBirth: isoDob } : {}),
      ...(onboardFormData.joiningDate?.trim()
        ? { joiningDate: onboardFormData.joiningDate.trim() }
        : {}),
      ...(onboardFormData.propertyCode?.trim()
        ? { propertyCode: onboardFormData.propertyCode.trim() }
        : {}),
    };

    const result = await dispatch(createPgUserThunk(payload));
    if (createPgUserThunk.fulfilled.match(result)) {
      closeOnboardModal();
      // Immediately refetch all residents to ensure database populated relations and profiles are 100% synced
      dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
      loadOccupancyData();

      const resPayload = result.payload as any;
      const plainPassword = resPayload?.credentials?.plainPassword || "";
      const whatsAppShareLink = resPayload?.credentials?.whatsAppShareLink || "";
      const userId = resPayload?.user?._id || resPayload?._id;

      if (plainPassword || whatsAppShareLink) {
        setCreatedCredentials({
          name: `${payload.firstName} ${payload.lastName}`,
          mobile: payload.mobile,
          plainPassword,
          whatsAppShareLink,
          userId,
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
            "This resident currently holds an active bed in another PG. The resident must be vacated by their previous PG first."
        );
      }
    }
  };

  const openEditResidentModal = (resident: PgResidentUser) => {
    dispatch(setSelectedResident(resident));
    setEditUserFormData({
      firstName: resident.profile?.firstName || "",
      lastName: resident.profile?.lastName || "",
      gender: resident.profile?.gender || "MALE",
      dateOfBirth: resident.profile?.dateOfBirth ? resident.profile.dateOfBirth.split("T")[0] : "",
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

  const handleUpdateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResident) return;
    const selId = selectedResident._id || (selectedResident as any).id || "";
    if (!selId) return;
    const result = await dispatch(
      updatePgUserThunk({ userId: selId, profileData: editUserFormData })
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

  const openResidentDetails = (resident: PgResidentUser) => {
    setViewingResident(resident);
    setIsViewDetailsModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "INACTIVE":
        return "bg-slate-100 text-slate-600 border-slate-200";
      case "SUSPENDED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "PENDING":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-slate-100 text-slate-600 border-slate-200";
    }
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      {/* 1. Header Banner */}
      <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Title & Description */}
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-md shadow-[#28513D]/20 shrink-0">
              <Users size={20} className="sm:w-[22px] sm:h-[22px]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                Resident Directory
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 sm:line-clamp-none">
                Manage registered PG residents, assign rooms, monitor bed allocations, and track residency status.
              </p>
            </div>
          </div>

          {/* Grouped Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 shrink-0 w-full lg:w-auto">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => navigate("/deposits")}
                className="h-9 px-2.5 sm:px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs flex-1 sm:flex-none justify-center"
                title="Open Security Deposits Registry"
              >
                <ShieldCheck size={14} className="text-[#28513D] shrink-0" />
                <span className="truncate">Deposits</span>
                <ArrowUpRight size={12} className="text-slate-400 shrink-0 hidden sm:inline" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/bed-allocation?tab=occupied")}
                className="h-9 px-2.5 sm:px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs flex-1 sm:flex-none justify-center"
                title="Open Bed Allocation Registry"
              >
                <BedDouble size={14} className="text-[#28513D] shrink-0" />
                <span className="truncate">Beds ({occupiedBeds.length})</span>
                <ArrowUpRight size={12} className="text-slate-400 shrink-0 hidden sm:inline" />
              </button>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isLoading}
                className="h-9 px-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs shrink-0"
                title="Refresh residents"
                aria-label="Refresh residents"
              >
                <RefreshCw size={13} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openOnboardModal}
              className="h-10 sm:h-9 px-3.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-md shadow-[#28513D]/20 transition cursor-pointer shrink-0 w-full sm:w-auto"
            >
              <UserPlus size={14} />
              <span>Onboard Resident</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Compact Summary Information Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* Card 1: Total Residents */}
        <div className="bg-white rounded-2xl border border-[#D9DED7] p-3 sm:p-4 shadow-2xs flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block truncate">
              Total Residents
            </span>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {residents.length}
              </span>
              <span className="hidden min-[375px]:inline text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
                registered
              </span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center text-slate-600 shrink-0">
            <Users size={16} className="sm:w-[18px] sm:h-[18px]" />
          </div>
        </div>

        {/* Card 2: Occupied Beds */}
        <div className="bg-white rounded-2xl border border-[#D9DED7] p-3 sm:p-4 shadow-2xs flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block truncate">
              Occupied Beds
            </span>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="text-xl sm:text-2xl font-bold text-[#28513D] tracking-tight">
                {totalAllocated}
              </span>
              <span className="hidden min-[375px]:inline text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
                allocated
              </span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center text-[#28513D] shrink-0">
            <BedDouble size={16} className="sm:w-[18px] sm:h-[18px]" />
          </div>
        </div>

        {/* Card 3: Active Residents */}
        <div className="bg-white rounded-2xl border border-[#D9DED7] p-3 sm:p-4 shadow-2xs flex items-center justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block truncate">
              Active Residents
            </span>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="text-xl sm:text-2xl font-bold text-emerald-700 tracking-tight">
                {activeResidentsCount}
              </span>
              <span className="hidden min-[375px]:inline text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
                active
              </span>
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <CheckCircle size={16} className="sm:w-[18px] sm:h-[18px]" />
          </div>
        </div>

        {/* Card 4: Pending ID Verifications */}
        <button
          type="button"
          onClick={() => setIdProofFilter(idProofFilter === "PENDING" ? "ALL" : "PENDING")}
          className={`rounded-2xl border p-3 sm:p-4 shadow-2xs flex items-center justify-between gap-2 text-left transition cursor-pointer ${
            idProofFilter === "PENDING"
              ? "bg-amber-50/90 border-amber-300 ring-2 ring-amber-400/40"
              : "bg-white border-[#D9DED7] hover:bg-[#F5F1E8]/60"
          }`}
          title="Click to toggle filter for pending ID verifications"
        >
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider block truncate">
              Pending IDs
            </span>
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span
                className={`text-xl sm:text-2xl font-bold tracking-tight ${
                  pendingVerificationCount > 0 ? "text-amber-800" : "text-slate-800"
                }`}
              >
                {pendingVerificationCount}
              </span>
              <span className="hidden min-[375px]:inline text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">
                {idProofFilter === "PENDING" ? "filtered" : "to review"}
              </span>
            </div>
          </div>
          <div
            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              pendingVerificationCount > 0
                ? "bg-amber-100 text-amber-700 border-amber-300 animate-pulse"
                : "bg-slate-50 text-slate-400 border-slate-200"
            }`}
          >
            <ShieldCheck size={16} className="sm:w-[18px] sm:h-[18px]" />
          </div>
        </button>
      </div>

      {/* 3. Search and Status Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-[#D9DED7] p-3 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* Search Input - Expansive and practical */}
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, mobile, room, or bed..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 lg:h-9.5 pl-9 pr-8 rounded-xl bg-[#F5F1E8]/60 hover:bg-[#F5F1E8] border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#28513D] focus:ring-1 focus:ring-[#28513D]/20 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Dropdown Filters Row on Mobile (Side-by-side) */}
        <div className={`grid gap-2 lg:flex lg:items-center shrink-0 ${properties.length > 0 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
          {/* Property Filter Dropdown */}
          {properties.length > 0 && (
            <div className="flex items-center gap-1.5 bg-[#F5F1E8] px-3 py-2 lg:py-1.5 rounded-xl border border-[#D9DED7] text-xs min-w-0">
              <Building2 size={14} className="text-[#28513D] shrink-0" />
              <select
                value={selectedPropertyFilter}
                onChange={(e) => setSelectedPropertyFilter(e.target.value)}
                className="w-full min-w-0 bg-transparent text-base sm:text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer truncate"
                aria-label="Filter by Property"
              >
                <option value="ALL">All Properties ({properties.length})</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} {p.code ? `(${p.code})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* ID Proof Verification Filter Dropdown */}
          <div className="flex items-center gap-1.5 bg-[#F5F1E8] px-3 py-2 lg:py-1.5 rounded-xl border border-[#D9DED7] text-xs min-w-0">
            <ShieldCheck size={14} className="text-[#28513D] shrink-0" />
            <select
              value={idProofFilter}
              onChange={(e) => setIdProofFilter(e.target.value)}
              className="w-full min-w-0 bg-transparent text-base sm:text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              aria-label="Filter by ID Proof Status"
            >
              <option value="ALL">All ID Statuses</option>
              <option value="PENDING">
                Pending Review {pendingVerificationCount > 0 ? `(${pendingVerificationCount})` : ""}
              </option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="NOT_UPLOADED">No Document</option>
            </select>
          </div>
        </div>

        {/* Status Filter Segmented Controls (Responsive wrap on mobile, single pill bar on desktop) */}
        <div
          role="group"
          aria-label="Filter residents by status"
          className="flex flex-wrap lg:flex-nowrap items-center gap-1 bg-[#F5F1E8] p-1 rounded-xl border border-[#D9DED7] w-full lg:w-auto shrink-0"
        >
          {(
            [
              { value: "ALL", label: "All" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
              { value: "SUSPENDED", label: "Suspended" },
              { value: "PENDING", label: "Pending" },
            ] as const
          ).map((item) => (
            <button
              type="button"
              key={item.value}
              onClick={() => dispatch(setStatusFilter(item.value))}
              aria-pressed={statusFilter === item.value}
              className={`flex-1 sm:flex-none min-w-[76px] sm:min-w-0 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition cursor-pointer text-center whitespace-nowrap ${
                statusFilter === item.value
                  ? "bg-[#28513D] text-white shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Operational Messages */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle size={15} className="shrink-0 text-[#28513D]" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <AlertCircle size={15} className="shrink-0 text-rose-600" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* 4. Residents Directory Table */}
      <div className="bg-white border border-[#D9DED7] rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        {isLoading && residents.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-[#28513D]" />
            <p>Loading residents directory...</p>
          </div>
        ) : filteredResidents.length === 0 ? (
          <div className="p-14 text-center bg-white space-y-3">
            <Users size={32} className="mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-800">No residents found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? `No residents matching your search "${searchQuery}".`
                : `No residents matching the status filter "${statusFilter}".`}
            </p>
            <button
              type="button"
              onClick={openOnboardModal}
              className="mt-2 px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
            >
              <UserPlus size={14} />
              <span>Onboard Resident</span>
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List (No horizontal table scrolling needed) */}
            <div className="md:hidden divide-y divide-[#D9DED7]/70">
              {filteredResidents.filter(Boolean).map((resident, idx) => {
                const residentId =
                  resident._id || (resident as any).id || (resident as any).userId || "";
                const residentFirstName =
                  resident.profile?.firstName || (resident as any).firstName || "";
                const residentLastName =
                  resident.profile?.lastName || (resident as any).lastName || "";
                const residentFullName = `${residentFirstName} ${residentLastName}`.trim();
                const residentName =
                  residentFullName ||
                  (resident as any).name ||
                  (resident as any).fullName ||
                  "Resident";
                const avatarLetter = (
                  residentFirstName?.[0] ||
                  residentLastName?.[0] ||
                  (resident as any).name?.[0] ||
                  residentName?.[0] ||
                  "R"
                ).toUpperCase();
                const alloc = getResidentAllocation(resident, residentBedMap);
                const docStatus =
                  resident.idProof?.status ||
                  (resident.profile as any)?.idProof?.status ||
                  "NOT_UPLOADED";
                const hasDocUrl = Boolean(
                  resident.idProof?.documentUrl ||
                    (resident.profile as any)?.idProof?.documentUrl
                );

                return (
                  <div
                    key={residentId || `resident-card-${idx}`}
                    className="p-4 space-y-3 bg-white"
                  >
                    {/* Top Row: Resident Identity + Status Selector */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0">
                          {avatarLetter}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 block truncate text-sm">
                            {residentName}
                          </span>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            {resident.mobile && (
                              <a
                                href={`tel:${resident.mobile}`}
                                className="font-mono hover:text-[#28513D]"
                              >
                                {resident.mobile}
                              </a>
                            )}
                            {alloc.propertyName && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-[120px]">{alloc.propertyName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <select
                        value={resident.status}
                        onChange={(e) =>
                          handleStatusChange(residentId, e.target.value as UserStatus)
                        }
                        className={`h-8 px-2 rounded-lg text-[11px] font-semibold border focus:outline-none cursor-pointer bg-white transition shadow-2xs shrink-0 ${getStatusBadge(
                          resident.status
                        )}`}
                        aria-label={`Status for ${residentName}`}
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="SUSPENDED">SUSPENDED</option>
                        <option value="PENDING">PENDING</option>
                      </select>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FBF9F4] border border-[#EFEAE0] text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                          Room &amp; Bed
                        </span>
                        {alloc.isAllocated ? (
                          <span className="font-bold text-slate-900 block truncate mt-0.5">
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
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                          Rent &amp; Deposit
                        </span>
                        {alloc.isAllocated ? (
                          <span className="font-bold text-emerald-700 block truncate mt-0.5">
                            {alloc.rentAmount !== undefined && alloc.rentAmount !== null
                              ? `₹${Number(alloc.rentAmount).toLocaleString()}/mo`
                              : "—"}
                          </span>
                        ) : (
                          <span className="text-slate-500 block truncate mt-0.5">
                            {resident.deposit?.depositAmount || resident.depositRecord?.amount
                              ? `Dep: ₹${Number(
                                  resident.deposit?.depositAmount ??
                                    resident.depositRecord?.amount ??
                                    0
                                ).toLocaleString()}`
                              : "—"}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                          {alloc.isAllocated ? "Due Day" : "Joined"}
                        </span>
                        <span className="font-medium text-slate-700 block truncate mt-0.5">
                          {alloc.isAllocated
                            ? alloc.dueDayOfMonth
                              ? `${getOrdinalSuffix(alloc.dueDayOfMonth)} of month`
                              : "—"
                            : resident.joiningDate || resident.profile?.joiningDate
                            ? formatDate(resident.joiningDate || resident.profile?.joiningDate!)
                            : "—"}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">
                          ID Proof / KYC
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(resident)}
                            className="cursor-pointer text-left"
                          >
                            <IdProofStatusBadge
                              status={docStatus}
                              rejectionReason={
                                resident.idProof?.rejectionReason ||
                                (resident.profile as any)?.idProof?.rejectionReason
                              }
                              size="sm"
                            />
                          </button>
                          {hasDocUrl && (
                            <button
                              type="button"
                              onClick={() => openVerifyModal(resident)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white border border-[#D9DED7] text-slate-700"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Footer */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {!alloc.isAllocated && (
                        <button
                          type="button"
                          onClick={() => navigate(`/bed-allocation?userId=${residentId}`)}
                          className="h-9 px-3 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <BedDouble size={13} />
                          <span>Assign Bed</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openResidentDetails(resident)}
                        className="h-9 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer flex-1 justify-center"
                      >
                        <Eye size={13} />
                        <span>Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditResidentModal(resident)}
                        className="h-9 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer flex-1 justify-center"
                      >
                        <Edit size={13} />
                        <span>Edit</span>
                      </button>

                      {resident.mobile && (
                        <button
                          type="button"
                          onClick={() => {
                            const rawMobile = resident.mobile.replace(/\D/g, "");
                            window.open(`https://wa.me/${rawMobile}`, "_blank", "noopener,noreferrer");
                          }}
                          className="h-9 px-3 rounded-xl bg-[#EAF7EF] border border-[#BFE6CE] text-emerald-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          aria-label={`WhatsApp ${residentName}`}
                        >
                          <MessageCircle size={13} />
                          <span>Chat</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <table className="w-full text-left text-xs text-slate-700 table-auto">
              <thead className="bg-[#F5F1E8] text-[10.5px] uppercase font-bold text-slate-500 border-b border-[#D9DED7]">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-3">Room & Bed</th>
                  <th className="py-3 px-3">Rent & Deposit</th>
                  <th className="py-3 px-3">Due & Allocation</th>
                  <th className="py-3 px-3">Contact</th>
                  <th className="py-3 px-3">ID Proof / KYC</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DED7]/60">
                {filteredResidents.filter(Boolean).map((resident, idx) => {
                  const residentId =
                    resident._id || (resident as any).id || (resident as any).userId || "";
                  const residentFirstName =
                    resident.profile?.firstName || (resident as any).firstName || "";
                  const residentLastName =
                    resident.profile?.lastName || (resident as any).lastName || "";
                  const residentFullName = `${residentFirstName} ${residentLastName}`.trim();
                  const residentName =
                    residentFullName ||
                    (resident as any).name ||
                    (resident as any).fullName ||
                    "Resident";
                  const avatarLetter = (
                    residentFirstName?.[0] ||
                    residentLastName?.[0] ||
                    (resident as any).name?.[0] ||
                    residentName?.[0] ||
                    "R"
                  ).toUpperCase();
                  const alloc = getResidentAllocation(resident, residentBedMap);

                  return (
                    <tr
                      key={residentId || `resident-${idx}`}
                      className="hover:bg-[#F5F1E8]/60 transition"
                    >
                      {/* 1. Resident: Avatar, Name, Gender & Property */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {avatarLetter}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 block truncate text-xs">
                              {residentName}
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">

                              {alloc.propertyName && (
                                <>
                                  <span>•</span>
                                  <span
                                    className="truncate text-slate-500 font-medium max-w-[120px]"
                                    title={`${alloc.propertyName}${alloc.pgName ? ` (${alloc.pgName})` : ""}`}
                                  >
                                    {alloc.propertyName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Room & Bed: Grouped Accommodation / Unallocated State */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {alloc.isAllocated ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 text-xs">
                                {alloc.roomNumber || "Room"}
                              </span>
                              {alloc.bedNumber && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] text-[10.5px] font-bold">
                                  <BedDouble size={10} />
                                  {alloc.bedNumber}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-medium block">
                              {alloc.roomType ? formatRoomType(alloc.roomType) : "Accommodation"}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10.5px] font-semibold">
                            Unallocated
                          </span>
                        )}
                      </td>

                      {/* 3. Rent & Deposit: Labelled & Secondary Values */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {alloc.isAllocated ? (
                          <div className="space-y-0.5">
                            <span className="font-bold text-emerald-700 text-xs block">
                              {alloc.rentAmount !== undefined && alloc.rentAmount !== null
                                ? `₹${Number(alloc.rentAmount).toLocaleString()}`
                                : "—"}
                              <span className="text-[10px] font-normal text-slate-400"> / mo</span>
                            </span>
                            <span className="text-[10.5px] text-slate-500 font-medium block">
                              {alloc.depositAmount !== undefined && alloc.depositAmount !== null
                                ? `Deposit: ₹${Number(alloc.depositAmount).toLocaleString()}`
                                : "No deposit"}
                            </span>
                          </div>
                        ) : resident.deposit || resident.depositRecord ? (
                          <div className="space-y-0.5">
                            <span className="text-[10.5px] text-emerald-700 font-medium block">
                              Deposit: ₹{Number(resident.deposit?.depositAmount ?? resident.deposit?.amount ?? resident.depositRecord?.amount ?? 0).toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 4. Due Day & Allocation Date / Joining Date */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {alloc.isAllocated ? (
                          <div className="space-y-0.5">
                            {alloc.dueDayOfMonth ? (
                              <span className="font-semibold text-amber-800 text-xs block">
                                {getOrdinalSuffix(alloc.dueDayOfMonth)} of month
                              </span>
                            ) : (
                              <span className="text-slate-400 text-xs block">—</span>
                            )}
                            <span className="text-[10px] text-slate-400 block">
                              {alloc.allocatedAt ? formatDate(alloc.allocatedAt) : "—"}
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 block font-medium">Joined</span>
                            <span className="text-[11px] text-slate-700 block font-medium">
                              {resident.joiningDate || resident.profile?.joiningDate
                                ? formatDate(resident.joiningDate || resident.profile?.joiningDate!)
                                : "—"}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* 5. Contact (Mobile) */}
                      <td className="py-3 px-3 whitespace-nowrap font-mono text-xs text-slate-800 font-medium">
                        {resident.mobile}
                      </td>

                      {/* 6. ID Proof / KYC Verification */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openVerifyModal(resident)}
                            className="transition hover:opacity-85 cursor-pointer text-left"
                            title="Click to view/verify ID proof document"
                          >
                            <IdProofStatusBadge
                              status={
                                resident.idProof?.status ||
                                (resident.profile as any)?.idProof?.status ||
                                "NOT_UPLOADED"
                              }
                              rejectionReason={
                                resident.idProof?.rejectionReason ||
                                (resident.profile as any)?.idProof?.rejectionReason
                              }
                              size="sm"
                            />
                          </button>
                          {Boolean(
                            resident.idProof?.documentUrl ||
                              (resident.profile as any)?.idProof?.documentUrl
                          ) && (
                            <button
                              type="button"
                              onClick={() => openVerifyModal(resident)}
                              className={`h-6 px-2 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs border ${
                                (
                                  resident.idProof?.status ||
                                  (resident.profile as any)?.idProof?.status
                                ) === "PENDING"
                                  ? "bg-[#28513D] hover:bg-[#19382A] text-white border-[#28513D]"
                                  : "bg-white hover:bg-[#F5F1E8] text-slate-700 border-[#D9DED7]"
                              }`}
                              title="Inspect and verify resident ID proof"
                            >
                              <ShieldCheck size={11} />
                              <span>Review</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* 7. Status Dropdown */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          value={resident.status}
                          onChange={(e) =>
                            handleStatusChange(residentId, e.target.value as UserStatus)
                          }
                          className={`h-7 px-2 rounded-lg text-[11px] font-semibold border focus:outline-none cursor-pointer bg-white transition shadow-2xs ${getStatusBadge(
                            resident.status
                          )}`}
                          title="Update resident status"
                        >
                          <option value="ACTIVE" className="bg-white text-emerald-700">
                            ACTIVE
                          </option>
                          <option value="INACTIVE" className="bg-white text-slate-700">
                            INACTIVE
                          </option>
                          <option value="SUSPENDED" className="bg-white text-rose-700">
                            SUSPENDED
                          </option>
                          <option value="PENDING" className="bg-white text-amber-700">
                            PENDING
                          </option>
                        </select>
                      </td>

                      {/* 7. Row Actions: Assign Bed (if unallocated), Quick View & Three-Dot Menu */}
                      <td className="py-3 px-4 text-right whitespace-nowrap relative">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* If resident is unallocated, show direct Assign Bed button */}
                          {!alloc.isAllocated && (
                            <button
                              type="button"
                              onClick={() => navigate(`/bed-allocation?userId=${residentId}`)}
                              className="h-7 px-2.5 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
                              title="Assign a bed to this resident"
                            >
                              <BedDouble size={12} />
                              <span>Assign Bed</span>
                            </button>
                          )}

                          {/* Quick View Button */}
                          <button
                            type="button"
                            onClick={() => openResidentDetails(resident)}
                            className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-slate-900 transition cursor-pointer shadow-2xs"
                            title="View Resident Details"
                            aria-label="View Resident Details"
                          >
                            <Eye size={13} />
                          </button>

                          {/* 3-Dot Action Menu Trigger */}
                          <div
                            className="relative"
                            ref={activeMenuResidentId === residentId ? menuRef : undefined}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setActiveMenuResidentId(
                                  activeMenuResidentId === residentId ? null : residentId
                                )
                              }
                              className={`p-1.5 rounded-lg border border-[#D9DED7] transition cursor-pointer shadow-2xs ${activeMenuResidentId === residentId
                                  ? "bg-[#F5F1E8] text-slate-900 border-[#28513D]/40"
                                  : "bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-slate-900"
                                }`}
                              title="More options"
                              aria-label="More options"
                            >
                              <MoreVertical size={13} />
                            </button>

                            {/* Dropdown Menu */}
                            {activeMenuResidentId === residentId && (
                              <div className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white border border-[#D9DED7] shadow-lg shadow-slate-900/10 py-1 z-30 animate-in fade-in zoom-in-95 duration-100 text-left">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuResidentId(null);
                                    openResidentDetails(resident);
                                  }}
                                  className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] hover:text-slate-900 flex items-center gap-2 transition cursor-pointer"
                                >
                                  <Info size={13} className="text-[#28513D]" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuResidentId(null);
                                    openVerifyModal(resident);
                                  }}
                                  className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] hover:text-slate-900 flex items-center gap-2 transition cursor-pointer"
                                >
                                  <ShieldCheck size={13} className="text-[#28513D]" />
                                  <span>Verify ID Proof</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuResidentId(null);
                                    openEditResidentModal(resident);
                                  }}
                                  className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] hover:text-slate-900 flex items-center gap-2 transition cursor-pointer"
                                >
                                  <Edit size={13} className="text-slate-500" />
                                  <span>Edit Profile</span>
                                </button>
                                {alloc.isAllocated ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuResidentId(null);
                                      navigate(
                                        `/bed-allocation?tab=occupied&search=${encodeURIComponent(
                                          resident.profile?.firstName || ""
                                        )}`
                                      );
                                    }}
                                    className="w-full px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] hover:text-[#28513D] flex items-center gap-2 transition cursor-pointer"
                                  >
                                    <BedDouble size={13} className="text-[#28513D]" />
                                    <span>View Allocation</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuResidentId(null);
                                      navigate(`/bed-allocation?userId=${residentId}`);
                                    }}
                                    className="w-full px-3 py-2 text-xs font-semibold text-[#28513D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
                                  >
                                    <BedDouble size={13} className="text-[#28513D]" />
                                    <span>Assign Bed</span>
                                  </button>
                                )}
                                {resident.mobile && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuResidentId(null);
                                      const rawMobile = resident.mobile.replace(/\D/g, "");
                                      window.open(
                                        `https://wa.me/${rawMobile}`,
                                        "_blank",
                                        "noopener,noreferrer"
                                      );
                                    }}
                                    className="w-full px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition cursor-pointer border-t border-[#D9DED7]/60 mt-0.5 pt-1.5"
                                  >
                                    <MessageCircle size={13} className="text-emerald-600" />
                                    <span>Chat on WhatsApp</span>
                                  </button>
                                )}
                              </div>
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

      {/* Modal: Onboard New Resident */}
      <Modal
        isOpen={isOnboardUserModalOpen}
        onClose={closeOnboardModal}
        title="Onboard New Resident"
        subtitle="Add and invite a new resident to your PG"
        icon={UserPlus}
        maxWidth="max-w-md"
        preventClose={isSubmitting}
      >
        <form onSubmit={handleOnboardUser} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">First Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul"
                value={onboardFormData.firstName}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, firstName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:bg-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Sharma"
                value={onboardFormData.lastName}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, lastName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:bg-white"
              />
            </div>
          </div>

          {/* Mobile Number with 10-Digit Validation */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-slate-700">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <span
                className={`text-[10px] font-mono font-medium ${onboardFormData.mobile.length === 10
                    ? "text-emerald-600 font-bold"
                    : "text-slate-400"
                  }`}
              >
                {onboardFormData.mobile.length}/10 digits
              </span>
            </div>
            <div className="relative flex items-center">
              <div className="absolute left-0 inset-y-0 flex items-center pl-3 pointer-events-none text-slate-500 font-semibold text-xs border-r border-[#D9DED7] pr-2.5">
                <span>+91</span>
              </div>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                required
                placeholder="9876543210"
                value={onboardFormData.mobile}
                onChange={(e) => {
                  const numeric = e.target.value.replace(/\D/g, "");
                  const digits =
                    numeric.length > 10 && numeric.startsWith("91")
                      ? numeric.slice(2, 12)
                      : numeric.slice(0, 10);
                  setOnboardFormData({ ...onboardFormData, mobile: digits });
                  if (onboardFormErrors.mobile) {
                    setOnboardFormErrors((prev) => ({ ...prev, mobile: undefined }));
                  }
                }}
                className={`w-full h-10 pl-16 pr-3 rounded-xl bg-slate-50/80 border text-base sm:text-xs text-slate-900 placeholder:text-slate-400 font-mono focus:outline-none focus:bg-white transition ${onboardFormErrors.mobile
                    ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                    : "border-[#D9DED7] focus:border-[#28513D]"
                  }`}
              />
            </div>
            {onboardFormErrors.mobile ? (
              <p className="text-[10px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                <AlertCircle size={11} className="shrink-0" />
                <span>{onboardFormErrors.mobile}</span>
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 mt-0.5">
                Enter only 10-digit mobile number without country code
              </p>
            )}
          </div>

          {/* Backend Auto-generated Credentials Notice */}
          <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">Auto-Generated Password & Credentials</p>
              <p className="text-[11px] text-slate-500">
                The backend automatically generates a secure password and prepares a WhatsApp share link upon onboarding.
              </p>
            </div>
          </div>

          {/* Gender and Optional DOB */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">Gender</label>
              <select
                value={onboardFormData.gender}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, gender: e.target.value as any })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
              >
                <option value="MALE">MALE</option>
                <option value="FEMALE">FEMALE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">Date of Birth</label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <input
                type="date"
                value={onboardFormData.dateOfBirth || ""}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, dateOfBirth: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
              />
            </div>
          </div>

          {/* Joining Date and Optional Property Pre-assignment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">Joining Date</label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <input
                type="date"
                value={onboardFormData.joiningDate || ""}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, joiningDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-700">Pre-assign Property</label>
                <span className="text-[10px] text-slate-400">Optional</span>
              </div>
              <select
                value={onboardFormData.propertyCode || ""}
                onChange={(e) =>
                  setOnboardFormData({ ...onboardFormData, propertyCode: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
              >
                <option value="">None (Link to tenant)</option>
                {properties.map((prop) => {
                  const code = getPropertyCode(prop);
                  return (
                    <option key={prop._id || code} value={code}>
                      {prop.name} ({code})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2 animate-in fade-in">
              <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-[11px] leading-relaxed">
                <strong className="block font-semibold text-rose-900">
                  {error.includes("occupying a bed") || error.includes("RESIDENT_CURRENTLY_OCCUPIED")
                    ? "Resident Occupied Elsewhere"
                    : "Onboarding Notice"}
                </strong>
                <span>{error}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={closeOnboardModal}
              className="flex-1 h-10 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 h-10 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition cursor-pointer"
            >
              {isSubmitting ? "Onboarding..." : "Onboard Resident"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Account Created & Credentials / WhatsApp Share */}
      {createdCredentials && (
        <Modal
          isOpen={true}
          onClose={() => setCreatedCredentials(null)}
          title="Resident Onboarded!"
          subtitle="Account credentials ready to share with resident."
          icon={CheckCircle}
          maxWidth="max-w-md"
        >
          <div className="p-5 sm:p-6 space-y-4">

            {/* Credential summary card */}
            <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Resident</span>
                <span className="font-bold text-slate-800">{createdCredentials.name}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Mobile Number</span>
                <span className="font-bold font-mono text-slate-800">{createdCredentials.mobile}</span>
              </div>

              {/* Password row */}
              <div className="pt-2 border-t border-[#D9DED7]/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">Generated Password</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowCreatedPassword(!showCreatedPassword)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                      title={showCreatedPassword ? "Hide password" : "Show password"}
                    >
                      {showCreatedPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyCreatedPassword}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${isCopiedCreds
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-white text-[#28513D] border border-[#D9DED7] hover:bg-[#F5F1E8]"
                        }`}
                    >
                      {isCopiedCreds ? (
                        <>
                          <Check size={11} strokeWidth={3} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={11} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="px-3 py-2 rounded-xl bg-white border border-[#D9DED7] font-mono text-sm font-bold text-slate-900 tracking-wider flex items-center justify-between select-all">
                  <span>{showCreatedPassword ? createdCredentials.plainPassword : "••••••••••••"}</span>
                </div>
              </div>
            </div>

            {/* Notice / WhatsApp prompt */}
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-[11px] text-emerald-900 flex items-start gap-2">
              <Sparkles size={14} className="text-emerald-700 shrink-0 mt-0.5" />
              <span>
                Click below to instantly send login credentials and welcome instructions directly via WhatsApp.
              </span>
            </div>

            {/* Action buttons */}
            <div className="space-y-2.5 pt-1">
              {/* WhatsApp Share Button */}
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-[#25D366]/25 transition cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span>Share Credentials on WhatsApp</span>
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreatedCredentials(null)}
                  className="flex-1 h-10 rounded-xl bg-[#F5F1E8] hover:bg-slate-200/60 text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={handleAssignBedFromCredentials}
                  className="flex-1 h-10 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <BedDouble size={14} />
                  <span>Assign Bed Now</span>
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Edit Resident Profile */}
      {isEditUserModalOpen && selectedResident && (
        <Modal
          isOpen={true}
          onClose={() => setIsEditUserModalOpen(false)}
          title="Edit Resident Profile"
          subtitle={selectedResident.mobile || ""}
          icon={Edit}
          maxWidth="max-w-lg"
          preventClose={isSubmitting}
        >
          <form onSubmit={handleUpdateResident} className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">First Name</label>
                <input
                  type="text"
                  required
                  value={editUserFormData.firstName || ""}
                  onChange={(e) =>
                    setEditUserFormData({ ...editUserFormData, firstName: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:bg-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
                <input
                  type="text"
                  required
                  value={editUserFormData.lastName || ""}
                  onChange={(e) =>
                    setEditUserFormData({ ...editUserFormData, lastName: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                <select
                  value={editUserFormData.gender || "MALE"}
                  onChange={(e) =>
                    setEditUserFormData({ ...editUserFormData, gender: e.target.value as any })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
                >
                  <option value="MALE">MALE</option>
                  <option value="FEMALE">FEMALE</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Date of Birth</label>
                <input
                  type="date"
                  value={editUserFormData.dateOfBirth || ""}
                  onChange={(e) =>
                    setEditUserFormData({ ...editUserFormData, dateOfBirth: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
                />
              </div>
            </div>

            {/* Joining Date */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700">Joining Date</label>
              <input
                type="date"
                value={editUserFormData.joiningDate || ""}
                onChange={(e) =>
                  setEditUserFormData({ ...editUserFormData, joiningDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-[#D9DED7] text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#28513D] focus:bg-white"
              />
            </div>

            {/* Emergency Contact */}
            <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2.5">
              <span className="text-[11px] font-bold text-slate-700 block">Emergency Contact</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Name"
                  value={editUserFormData.emergencyContact?.name || ""}
                  onChange={(e) =>
                    setEditUserFormData({
                      ...editUserFormData,
                      emergencyContact: {
                        ...editUserFormData.emergencyContact,
                        name: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  value={editUserFormData.emergencyContact?.phone || ""}
                  onChange={(e) =>
                    setEditUserFormData({
                      ...editUserFormData,
                      emergencyContact: {
                        ...editUserFormData.emergencyContact,
                        phone: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
                />
                <input
                  type="text"
                  placeholder="Relationship"
                  value={editUserFormData.emergencyContact?.relationship || ""}
                  onChange={(e) =>
                    setEditUserFormData({
                      ...editUserFormData,
                      emergencyContact: {
                        ...editUserFormData.emergencyContact,
                        relationship: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-white border border-[#D9DED7] text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsEditUserModalOpen(false)}
                className="flex-1 h-10 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 h-10 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition cursor-pointer"
              >
                {isSubmitting ? "Saving..." : "Save Resident Changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: View Resident Details */}
      {isViewDetailsModalOpen && viewingResident && (
        <Modal
          isOpen={true}
          onClose={() => setIsViewDetailsModalOpen(false)}
          title={
            `${viewingResident.profile?.firstName || ""} ${viewingResident.profile?.lastName || ""}`.trim() || "Resident Profile"
          }
          subtitle={viewingResident.mobile || ""}
          icon={User}
          maxWidth="max-w-md"
        >
          <div className="p-5 sm:p-6 space-y-4">

            <div className="space-y-3.5 text-xs">
              {/* Allocation Info */}
              {(() => {
                const residentId = viewingResident._id || (viewingResident as any).id || "";
                const alloc = getResidentAllocation(viewingResident, residentBedMap);
                return (
                  <div className="p-4 rounded-2xl bg-[#F5F1E8]/70 border border-[#D9DED7] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-[#28513D] tracking-wider">
                        Assigned Accommodation
                      </span>
                      {alloc.isAllocated ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Active Allocation
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          Unallocated
                        </span>
                      )}
                    </div>

                    {alloc.isAllocated ? (
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0 shadow-2xs">
                              <BedDouble size={18} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm">
                                {alloc.bedNumber} • {alloc.roomNumber}
                              </p>
                              {(alloc.roomType || alloc.propertyName) && (
                                <p className="text-[11px] text-slate-500 capitalize">
                                  {alloc.roomType ? formatRoomType(alloc.roomType) : ""}
                                  {alloc.roomType && alloc.propertyName ? " • " : ""}
                                  {alloc.propertyName || ""}
                                  {alloc.pgName ? ` (${alloc.pgName})` : ""}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setIsViewDetailsModalOpen(false);
                              navigate(
                                `/bed-allocation?tab=occupied&search=${encodeURIComponent(
                                  viewingResident.profile?.firstName || ""
                                )}`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-[#D9DED7] text-[#28513D] text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs hover:bg-[#F5F1E8] transition cursor-pointer"
                          >
                            View Bed <ArrowUpRight size={11} />
                          </button>
                        </div>

                        {/* Financial Terms Breakdown */}
                        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-white/80 border border-[#D9DED7] text-[11px]">
                          <div>
                            <span className="text-slate-400 block text-[10px]">Monthly Rent</span>
                            <span className="font-bold text-emerald-700 text-xs">
                              {alloc.rentAmount !== undefined && alloc.rentAmount !== null
                                ? `₹${Number(alloc.rentAmount).toLocaleString()} / mo`
                                : "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Security Deposit</span>
                            <span className="font-bold text-slate-800 text-xs">
                              {alloc.depositAmount !== undefined && alloc.depositAmount !== null
                                ? `₹${Number(alloc.depositAmount).toLocaleString()}`
                                : "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Rent Due Date</span>
                            <span className="font-semibold text-amber-800">
                              {alloc.dueDayOfMonth
                                ? `${getOrdinalSuffix(alloc.dueDayOfMonth)} of month`
                                : "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Allocated Date</span>
                            <span className="font-semibold text-slate-700">
                              {alloc.allocatedAt ? formatDate(alloc.allocatedAt) : "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-500 italic text-[11px]">No bed currently allocated</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsViewDetailsModalOpen(false);
                            navigate(`/bed-allocation?userId=${residentId}`);
                          }}
                          className="px-3 py-1 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
                        >
                          <BedDouble size={12} /> Allocate Bed
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Personal Details */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                  Personal Details
                </span>
                <div className="grid grid-cols-1 min-[375px]:grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Gender</span>
                    <span className="font-semibold text-slate-800">
                      {viewingResident.profile?.gender || "Not specified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Date of Birth</span>
                    <span className="font-semibold text-slate-800">
                      {viewingResident.profile?.dateOfBirth
                        ? new Date(viewingResident.profile.dateOfBirth).toLocaleDateString()
                        : "Not specified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Joining Date</span>
                    <span className="font-semibold text-emerald-800">
                      {viewingResident.joiningDate || viewingResident.profile?.joiningDate
                        ? new Date(viewingResident.joiningDate || viewingResident.profile?.joiningDate!).toLocaleDateString()
                        : "Not specified"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Security Deposit Details (if available) */}
              {(viewingResident.deposit || viewingResident.depositRecord) && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 tracking-wider">
                    Security Deposit Details
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Deposit Amount</span>
                      <span className="font-bold text-emerald-900">
                        ₹{Number(viewingResident.deposit?.depositAmount ?? viewingResident.deposit?.amount ?? viewingResident.depositRecord?.amount ?? 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Deposit Status</span>
                      <span className="font-semibold text-emerald-800">
                        {viewingResident.deposit?.status || viewingResident.depositRecord?.status || "RECORDED"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Emergency Contact */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                  Emergency Contact
                </span>
                {viewingResident.profile?.emergencyContact?.name ? (
                  <div className="text-[11px] space-y-1">
                    <p className="font-semibold text-slate-800">
                      {viewingResident.profile.emergencyContact.name}{" "}
                      {viewingResident.profile.emergencyContact.relationship &&
                        `(${viewingResident.profile.emergencyContact.relationship})`}
                    </p>
                    <p className="text-slate-600">
                      {viewingResident.profile.emergencyContact.phone}
                    </p>
                  </div>
                ) : (
                  <p className="text-slate-400 italic text-[11px]">No emergency contact provided.</p>
                )}
              </div>

              {/* ID Proof / KYC Verification Details */}
              <div className="p-3.5 rounded-2xl bg-[#F5F1E8]/70 border border-[#D9DED7] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-[#28513D] tracking-wider">
                    ID Proof & KYC Verification
                  </span>
                  <IdProofStatusBadge
                    status={
                      viewingResident.idProof?.status ||
                      (viewingResident.profile as any)?.idProof?.status ||
                      "NOT_UPLOADED"
                    }
                    rejectionReason={
                      viewingResident.idProof?.rejectionReason ||
                      (viewingResident.profile as any)?.idProof?.rejectionReason
                    }
                    size="sm"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Document Type</span>
                    <span className="font-semibold text-slate-800">
                      {viewingResident.idProof?.documentType
                        ? String(viewingResident.idProof.documentType).replace(/_/g, " ")
                        : (viewingResident.profile as any)?.idProof?.documentType
                        ? String((viewingResident.profile as any).idProof.documentType).replace(/_/g, " ")
                        : "No Document Uploaded"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsViewDetailsModalOpen(false);
                      openVerifyModal(viewingResident);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
                  >
                    <ShieldCheck size={11} />
                    <span>Review / Verify</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsViewDetailsModalOpen(false)}
                className="w-full h-10 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#D9DED7]"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Verify Resident ID Proof */}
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

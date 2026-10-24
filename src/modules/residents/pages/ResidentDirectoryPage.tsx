import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserPlus,
  Edit,
  Phone,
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
  UserCheck,
  Building,
  Calendar,
  MapPin,
  HeartHandshake,
  Info,
} from "lucide-react";
import { showToastSuccess } from "../../../lib/sweetalert";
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
      allocatedAt: rawBed.allocation?.allocatedAt ?? rawBed.allocatedAt,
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

const formatTime = (isoString?: string | null): string => {
  if (!isoString) return "";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
};

export default function ResidentDirectoryPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    residents,
    selectedResident,
    statusFilter,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.pgAdmin);

  // Occupancy and bed allocation states
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modal states
  const [isOnboardUserModalOpen, setIsOnboardUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isViewDetailsModalOpen, setIsViewDetailsModalOpen] = useState(false);
  const [viewingResident, setViewingResident] = useState<PgResidentUser | null>(null);

  // Onboard user form
  const [onboardFormData, setOnboardFormData] = useState<CreatePgUserDTO>({
    mobile: "",
    password: "",
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
  });
  const [onboardFormErrors, setOnboardFormErrors] = useState<{
    mobile?: string;
    password?: string;
  }>({});
  const [showPassword, setShowPassword] = useState(false);
  const [isPasswordCopied, setIsPasswordCopied] = useState(false);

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
      const [bedsRes, roomsRes] = await Promise.allSettled([
        getBedsAPI({ status: "OCCUPIED" }),
        getRoomsAPI(),
      ]);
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
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
    loadOccupancyData();
  }, [dispatch, statusFilter, loadOccupancyData]);

  // Lookup map of rooms
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);

  // Map resident userId -> allocated bed & room details (fallback lookup)
  const residentBedMap = useMemo(() => {
    const map = new Map<string, { bed: Bed; roomNumber: string; rent?: number; dueDay?: number }>();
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

        map.set(String(rawUserId), {
          bed,
          roomNumber,
          rent,
          dueDay,
        });
      }
    }
    return map;
  }, [occupiedBeds, roomMap]);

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

  const handleRefresh = () => {
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
    loadOccupancyData();
  };

  // Filtered residents based on search query
  const filteredResidents = useMemo(() => {
    if (!searchQuery.trim()) return residents;
    const query = searchQuery.toLowerCase().trim();
    return residents.filter((r) => {
      const fn = r.profile?.firstName?.toLowerCase() || "";
      const ln = r.profile?.lastName?.toLowerCase() || "";
      const fullName = `${fn} ${ln}`.trim();
      const mobile = r.mobile?.toLowerCase() || "";
      const alloc = getResidentAllocation(r, residentBedMap);
      const roomNum = alloc.roomNumber?.toLowerCase() || "";
      const bedNum = alloc.bedNumber?.toLowerCase() || "";
      const propName = alloc.propertyName?.toLowerCase() || "";

      return (
        fullName.includes(query) ||
        mobile.includes(query) ||
        roomNum.includes(query) ||
        bedNum.includes(query) ||
        propName.includes(query)
      );
    });
  }, [residents, searchQuery, residentBedMap]);

  // Dynamic suggested password based on First Name
  const dynamicSuggestedPassword = useMemo(() => {
    const fn = onboardFormData.firstName.trim();
    if (!fn) return "";
    const cleanName = fn.charAt(0).toUpperCase() + fn.slice(1).toLowerCase();
    let pwd = `${cleanName}@1234`;
    if (pwd.length < 8) {
      pwd = `${cleanName}@12345678`.slice(0, 8);
    }
    return pwd;
  }, [onboardFormData.firstName]);

  const openOnboardModal = () => {
    setOnboardFormData({
      mobile: "",
      password: "",
      firstName: "",
      lastName: "",
      gender: "MALE",
      dateOfBirth: "",
    });
    setOnboardFormErrors({});
    setShowPassword(false);
    setIsPasswordCopied(false);
    setIsOnboardUserModalOpen(true);
  };

  const closeOnboardModal = () => {
    setIsOnboardUserModalOpen(false);
    setOnboardFormErrors({});
    setShowPassword(false);
    setIsPasswordCopied(false);
  };

  const handleGeneratePassword = () => {
    const pwd = dynamicSuggestedPassword;
    if (!pwd) {
      setOnboardFormErrors((prev) => ({
        ...prev,
        password: "Enter resident's First Name above to auto-generate personalized password (e.g. Rohit@1234)",
      }));
      return;
    }
    setOnboardFormData((prev) => ({ ...prev, password: pwd }));
    setShowPassword(true);
    if (onboardFormErrors.password) {
      setOnboardFormErrors((prev) => ({ ...prev, password: undefined }));
    }
    showToastSuccess("Password Generated", `Set to "${pwd}"`);
  };

  const handleCopyPassword = async () => {
    if (!onboardFormData.password) return;
    try {
      await navigator.clipboard.writeText(onboardFormData.password);
      setIsPasswordCopied(true);
      showToastSuccess("Password Copied", "Password copied to clipboard");
      setTimeout(() => setIsPasswordCopied(false), 2000);
    } catch {
      // fallback
    }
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

    if (!onboardFormData.password || onboardFormData.password.trim().length < 8) {
      setOnboardFormErrors((prev) => ({
        ...prev,
        password: "Initial password must be at least 8 characters long",
      }));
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
      password: onboardFormData.password.trim(),
      ...(isoDob ? { dateOfBirth: isoDob } : {}),
    };

    const result = await dispatch(createPgUserThunk(payload));
    if (createPgUserThunk.fulfilled.match(result)) {
      closeOnboardModal();
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const openEditResidentModal = (resident: PgResidentUser) => {
    dispatch(setSelectedResident(resident));
    setEditUserFormData({
      firstName: resident.profile?.firstName || "",
      lastName: resident.profile?.lastName || "",
      gender: resident.profile?.gender || "MALE",
      dateOfBirth: resident.profile?.dateOfBirth ? resident.profile.dateOfBirth.split("T")[0] : "",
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
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* 1. Dedicated Resident Directory Header Banner */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
              <Users size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none">
                  Resident Directory
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                  {totalAllocated} Allocated Beds
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {activeResidentsCount} Active
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  {residents.length} Total
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Manage registered PG residents, assign rooms, monitor bed allocations, and track residency status.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => navigate("/bed-allocation?tab=occupied")}
              className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              title="Open Bed Allocation Registry"
            >
              <BedDouble size={14} className="text-orange-600" />
              <span>Occupied Beds ({occupiedBeds.length})</span>
              <ArrowUpRight size={13} className="text-slate-400" />
            </button>

            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              title="Refresh residents"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin text-orange-600" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={openOnboardModal}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <UserPlus size={15} />
              <span>Onboard Resident</span>
            </button>
          </div>
        </div>

        {/* 2. Control Bar: Search & Status Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by resident name, mobile, or room..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-orange-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/90 text-xs overflow-x-auto">
            {["ALL", "ACTIVE", "INACTIVE", "SUSPENDED", "PENDING"].map((status) => (
              <button
                key={status}
                onClick={() => dispatch(setStatusFilter(status))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  statusFilter === status
                    ? "bg-orange-600 text-white shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle size={16} className="flex-shrink-0 text-orange-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <AlertCircle size={16} className="flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. Residents Table / Directory */}
      <div className="p-4 sm:p-5 lg:p-6 bg-white border border-slate-200/90 rounded-3xl space-y-4 shadow-2xs">
        {isLoading && residents.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-orange-600" />
            <p>Loading residents directory...</p>
          </div>
        ) : filteredResidents.length === 0 ? (
          <div className="p-16 text-center rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <Users size={36} className="mx-auto text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">No residents found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? `No residents matching your search "${searchQuery}".`
                : `No residents matching the status filter "${statusFilter}". Onboard a resident using the button below.`}
            </p>
            <button
              onClick={openOnboardModal}
              className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <UserPlus size={14} /> Onboard Resident
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <table className="w-full text-left text-xs text-slate-700 table-auto">
              <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200/80">
                <tr>
                  <th className="py-3 px-3">Resident</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Room</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Bed</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Rent</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Deposit</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Due Day</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Allocated</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Mobile</th>
                  <th className="py-3 px-2.5 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResidents.filter(Boolean).map((resident, idx) => {
                  const residentId =
                    resident._id || (resident as any).id || (resident as any).userId || "";
                  const residentName = resident.profile
                    ? `${resident.profile.firstName} ${resident.profile.lastName}`.trim()
                    : "Resident";
                  const alloc = getResidentAllocation(resident, residentBedMap);

                  return (
                    <tr
                      key={residentId || `resident-${idx}`}
                      className="hover:bg-slate-50/70 transition"
                    >
                      {/* 1. Resident Name & Avatar */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {resident.profile?.firstName?.[0] || "U"}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900 block truncate">
                              {residentName}
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              {resident.profile?.gender && (
                                <span className="capitalize">{resident.profile.gender.toLowerCase()}</span>
                              )}
                              {alloc.propertyName && (
                                <>
                                  <span>•</span>
                                  <span
                                    className="truncate text-slate-500 font-medium"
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

                      {/* 2. Room Number */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.roomNumber ? (
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">
                              {alloc.roomNumber}
                            </span>
                            {alloc.roomType ? (
                              <span className="text-[10px] text-slate-400 font-medium">
                                {formatRoomType(alloc.roomType)}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-medium">Room</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 3. Bed Number */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.bedNumber ? (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-xs font-bold shadow-2xs">
                              <BedDouble size={12} className="text-orange-600" />
                              {alloc.bedNumber}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400 italic">Unallocated</span>
                            <button
                              type="button"
                              onClick={() => navigate(`/bed-allocation?userId=${residentId}`)}
                              className="px-2 py-0.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title="Allocate a bed to this resident"
                            >
                              <BedDouble size={10} /> Allocate
                            </button>
                          </div>
                        )}
                      </td>

                      {/* 4. Rent Amount */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.rentAmount !== undefined && alloc.rentAmount !== null ? (
                          <div>
                            <span className="font-bold text-emerald-700 text-xs block">
                              ₹{Number(alloc.rentAmount).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">/month</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 5. Deposit Amount */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.depositAmount !== undefined && alloc.depositAmount !== null ? (
                          <div>
                            <span className="font-semibold text-slate-800 text-xs block">
                              ₹{Number(alloc.depositAmount).toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">Security</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 6. Due Day of Month */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.dueDayOfMonth !== undefined && alloc.dueDayOfMonth !== null ? (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                            <Calendar size={11} className="text-amber-600 shrink-0" />
                            <span>{getOrdinalSuffix(alloc.dueDayOfMonth)} of mo</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 7. Allocated Date */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {alloc.isAllocated && alloc.allocatedAt ? (
                          <div>
                            <span className="font-medium text-slate-800 text-xs block">
                              {formatDate(alloc.allocatedAt)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatTime(alloc.allocatedAt)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      {/* 8. Mobile */}
                      <td className="py-3 px-2.5 whitespace-nowrap font-medium text-slate-800 text-xs font-mono">
                        {resident.mobile}
                      </td>

                      {/* 9. Status Dropdown */}
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <select
                          value={resident.status}
                          onChange={(e) =>
                            handleStatusChange(residentId, e.target.value as UserStatus)
                          }
                          className={`px-2 py-1 rounded-xl text-[11px] font-semibold border focus:outline-none cursor-pointer bg-white ${getStatusBadge(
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

                      {/* 10. Action Buttons */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openResidentDetails(resident)}
                            className="p-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition cursor-pointer shadow-2xs"
                            title="View Resident Details"
                          >
                            <Info size={13} />
                          </button>
                          <button
                            onClick={() => openEditResidentModal(resident)}
                            className="px-2 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs"
                            title="Edit resident profile"
                          >
                            <Edit size={12} className="text-slate-500" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Onboard New Resident */}
      {isOnboardUserModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Onboard New Resident</h3>
                  <p className="text-xs text-slate-500">Add and invite a new resident to your PG</p>
                </div>
              </div>
              <button
                onClick={closeOnboardModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleOnboardUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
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
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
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
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Mobile Number with 10-Digit Validation */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Mobile Number <span className="text-orange-600">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-mono font-medium ${
                      onboardFormData.mobile.length === 10
                        ? "text-emerald-600 font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    {onboardFormData.mobile.length}/10 digits
                  </span>
                </div>
                <div className="relative flex items-center">
                  <div className="absolute left-0 inset-y-0 flex items-center pl-3 pointer-events-none text-slate-500 font-semibold text-xs border-r border-slate-200 pr-2.5">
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
                    className={`w-full h-10 pl-16 pr-3 rounded-xl bg-slate-50/80 border text-xs text-slate-900 placeholder:text-slate-400 font-mono focus:outline-none focus:bg-white transition ${
                      onboardFormErrors.mobile
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-slate-200 focus:border-orange-500"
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

              {/* Password with Auto-Generate, Eye Toggle, and Copy Button */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Initial Password <span className="text-orange-600">*</span>
                  </label>
                  {dynamicSuggestedPassword ? (
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[11px] font-bold text-orange-700 transition cursor-pointer shadow-2xs animate-in fade-in"
                    >
                      <Sparkles size={12} className="text-orange-500 animate-pulse" />
                      <span>Use &ldquo;{dynamicSuggestedPassword}&rdquo;</span>
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-400">
                      Type first name to generate (e.g. Rohit@1234, Virat@1234)
                    </span>
                  )}
                </div>

                <div className="relative flex items-center">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder={
                      dynamicSuggestedPassword
                        ? `Click button above or enter password (e.g. ${dynamicSuggestedPassword})`
                        : "Min 8 characters (e.g. Rohit@1234)"
                    }
                    value={onboardFormData.password || ""}
                    onChange={(e) => {
                      setOnboardFormData({ ...onboardFormData, password: e.target.value });
                      if (onboardFormErrors.password) {
                        setOnboardFormErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    className={`w-full h-10 pl-3 pr-20 rounded-xl bg-slate-50/80 border text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white transition ${
                      onboardFormErrors.password
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-slate-200 focus:border-orange-500"
                    }`}
                  />

                  {/* Actions: Copy & Eye Toggle */}
                  <div className="absolute right-1.5 inset-y-0 flex items-center gap-0.5 text-slate-400">
                    <button
                      type="button"
                      onClick={handleCopyPassword}
                      disabled={!onboardFormData.password}
                      title="Copy Password"
                      className="p-1.5 rounded-lg hover:text-slate-700 hover:bg-slate-200/70 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
                    >
                      {isPasswordCopied ? (
                        <Check size={14} className="text-emerald-600" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? "Hide password" : "Show password"}
                      className="p-1.5 rounded-lg hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {onboardFormErrors.password ? (
                  <p className="text-[10px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0" />
                    <span>{onboardFormErrors.password}</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Must be at least 8 characters long
                  </p>
                )}
              </div>

              {/* Gender and Optional DOB */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                  <select
                    value={onboardFormData.gender}
                    onChange={(e) =>
                      setOnboardFormData({ ...onboardFormData, gender: e.target.value as any })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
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
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeOnboardModal}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  {isSubmitting ? "Onboarding..." : "Onboard Resident"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Resident Profile */}
      {isEditUserModalOpen && selectedResident && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                  <Edit size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Resident Profile
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedResident.mobile}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateResident} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">First Name</label>
                  <input
                    type="text"
                    required
                    value={editUserFormData.firstName || ""}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, firstName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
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
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                  <select
                    value={editUserFormData.gender || "MALE"}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, gender: e.target.value as any })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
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
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 block">Emergency Contact</span>
                <div className="grid grid-cols-3 gap-2">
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
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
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
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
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
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditUserModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  {isSubmitting ? "Saving..." : "Save Resident Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View Resident Details */}
      {isViewDetailsModalOpen && viewingResident && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-700 font-bold">
                  {viewingResident.profile?.firstName?.[0] || "U"}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {viewingResident.profile?.firstName} {viewingResident.profile?.lastName}
                  </h3>
                  <p className="text-xs text-slate-500">{viewingResident.mobile}</p>
                </div>
              </div>
              <button
                onClick={() => setIsViewDetailsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Allocation Info */}
              {(() => {
                const residentId = viewingResident._id || (viewingResident as any).id || "";
                const alloc = getResidentAllocation(viewingResident, residentBedMap);
                return (
                  <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-orange-800 tracking-wider">
                        Assigned Accommodation
                      </span>
                      {alloc.isAllocated ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Active Allocation
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-200/60 text-slate-600">
                          Not Allocated
                        </span>
                      )}
                    </div>

                    {alloc.isAllocated ? (
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-white border border-orange-200 text-orange-600 flex items-center justify-center shrink-0 shadow-2xs">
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
                            className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 text-orange-700 text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs hover:bg-orange-50 transition cursor-pointer"
                          >
                            View Bed <ArrowUpRight size={11} />
                          </button>
                        </div>

                        {/* Financial Terms Breakdown */}
                        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-white/80 border border-orange-100 text-[11px]">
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
                          className="px-3 py-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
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
                <div className="grid grid-cols-2 gap-2 text-[11px]">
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
                </div>
              </div>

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
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsViewDetailsModalOpen(false)}
                className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

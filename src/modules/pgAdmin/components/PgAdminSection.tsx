import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Users,
  UserPlus,
  Edit,
  Shield,
  Phone,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  BedDouble,
  ArrowUpRight,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPgMeThunk,
  updatePgMeThunk,
  fetchPgUsersThunk,
  createPgUserThunk,
  updatePgUserThunk,
  updatePgUserStatusThunk,
  setStatusFilter,
  setSelectedResident,
  clearPgAdminMessages,
} from "../pgAdminSlice";
import { getBedsAPI } from "../../beds/bedsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import type { Bed, Room } from "../../../types/roomBed.types";
import type {
  CreatePgUserDTO,
  UpdatePgTenantDTO,
  UpdateProfileDTO,
  UserStatus,
  PgResidentUser,
} from "../../../types/management.types";

export default function PgAdminSection() {
  const dispatch = useAppDispatch();
  const {
    pgTenant,
    residents,
    selectedResident,
    statusFilter,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.pgAdmin);

  const navigate = useNavigate();

  // Occupancy and bed allocation states
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  // Modal states
  const [isEditPgModalOpen, setIsEditPgModalOpen] = useState(false);
  const [isOnboardUserModalOpen, setIsOnboardUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);

  // PG tenant edit form
  const [pgFormData, setPgFormData] = useState<UpdatePgTenantDTO>({
    name: "",
    contactMobile: "",
  });

  // Onboard user form
  const [onboardFormData, setOnboardFormData] = useState<CreatePgUserDTO>({
    mobile: "",
    password: "",
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
  });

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
    dispatch(fetchPgMeThunk());
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
    loadOccupancyData();
  }, [dispatch, statusFilter, loadOccupancyData]);

  useEffect(() => {
    if (pgTenant) {
      setPgFormData({
        name: pgTenant.name || "",
        contactMobile: pgTenant.contactMobile || "",
      });
    }
  }, [pgTenant]);

  // Lookup map of rooms
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);

  // Map resident userId -> allocated bed & room details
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
      const id = r._id || (r as any).id || (r as any).userId;
      return id && residentBedMap.has(String(id));
    }).length;
  }, [residents, residentBedMap]);

  const handleRefresh = () => {
    dispatch(fetchPgMeThunk());
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
    loadOccupancyData();
  };

  const handleUpdatePg = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(updatePgMeThunk(pgFormData));
    if (updatePgMeThunk.fulfilled.match(result)) {
      setIsEditPgModalOpen(false);
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const handleOnboardUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(createPgUserThunk(onboardFormData));
    if (createPgUserThunk.fulfilled.match(result)) {
      setIsOnboardUserModalOpen(false);
      setOnboardFormData({
        mobile: "",
        password: "",
        firstName: "",
        lastName: "",
        gender: "MALE",
        dateOfBirth: "",
      });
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-orange-50 text-orange-700 border-orange-200";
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
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Assigned PG Tenant Overview Card (White & Orange) */}
      <div className="p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
              <Building2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                  {pgTenant?.name || "Assigned PG Organization"}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                  {pgTenant?.code || "PG_TENANT"}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(pgTenant?.status || "ACTIVE")}`}>
                  ● {pgTenant?.status || "ACTIVE"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                <Phone size={12} className="text-orange-600" />
                <span>{pgTenant?.contactMobile || "+919876543210"}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              title="Refresh PG details"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin text-orange-600" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={() => setIsEditPgModalOpen(true)}
              className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Edit size={13} className="text-slate-500" /> Update PG Details
            </button>
            <button
              onClick={() => setIsOnboardUserModalOpen(true)}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <UserPlus size={15} /> Onboard Resident
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2 pt-1 border-t border-slate-50">
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-emerald-600" />
            <span>Active Property Management Workspace</span>
          </div>
          <span className="text-xs text-slate-500 font-medium">Authorized PG Administrator</span>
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

      {/* 2. Residents Management Section (White & Orange) */}
      <div className="p-6 bg-white border border-slate-200/90 rounded-3xl space-y-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users size={18} className="text-orange-600" />
                Residents Directory
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                {totalAllocated} Allocated Beds
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                {residents.length} Total Residents
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage registered residents, view assigned rooms, and track bed allocations.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Quick Link to Bed Allocation Registry */}
            <button
              type="button"
              onClick={() => navigate("/bed-allocation?tab=occupied")}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              title="Open Bed Allocation Registry"
            >
              <BedDouble size={13} className="text-orange-600" />
              <span>Occupied Beds ({occupiedBeds.length})</span>
              <ArrowUpRight size={12} className="text-slate-400" />
            </button>

            {/* Status Filter Pills (White & Orange) */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/90 text-xs">
              {["ALL", "ACTIVE", "INACTIVE", "SUSPENDED", "PENDING"].map((status) => (
                <button
                  key={status}
                  onClick={() => dispatch(setStatusFilter(status))}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    statusFilter === status
                      ? "bg-orange-600 text-white shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Residents Table / List */}
        {isLoading && residents.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <RefreshCw size={24} className="animate-spin mx-auto text-orange-600 mb-2" />
            Loading residents...
          </div>
        ) : residents.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <Users size={32} className="mx-auto text-slate-400" />
            <p className="text-sm font-semibold text-slate-800">No residents found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No users matching the status filter "{statusFilter}". Onboard a resident using the button above.
            </p>
            <button
              onClick={() => setIsOnboardUserModalOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <UserPlus size={14} /> Onboard Resident
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200/80">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Assigned Bed & Room</th>
                  <th className="py-3 px-4">Rent Terms</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Emergency Contact</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {residents.filter(Boolean).map((resident, idx) => {
                  const residentId = resident._id || (resident as any).id || (resident as any).userId || "";
                  const residentName = resident.profile
                    ? `${resident.profile.firstName} ${resident.profile.lastName}`.trim()
                    : "Resident";
                  const allocationInfo = residentId ? residentBedMap.get(String(residentId)) : null;

                  return (
                    <tr key={residentId || `resident-${idx}`} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 flex items-center justify-center font-bold">
                            {resident.profile?.firstName?.[0] || "U"}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 block">
                              {residentName}
                            </span>
                            {resident.profile?.gender && (
                              <span className="text-[10px] text-slate-400 font-medium capitalize">
                                {resident.profile.gender.toLowerCase()}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {resident.mobile}
                      </td>

                      {/* Assigned Bed & Room */}
                      <td className="py-3.5 px-4">
                        {allocationInfo ? (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-orange-50 border border-orange-200 text-orange-700 flex items-center justify-center shrink-0">
                              <BedDouble size={14} />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-900 text-xs">
                                  {allocationInfo.bed.bedNumber}
                                </span>
                                <span className="text-slate-400 font-medium">•</span>
                                <span className="font-semibold text-slate-700 text-xs">
                                  {allocationInfo.roomNumber}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/bed-allocation?tab=occupied&search=${encodeURIComponent(
                                      residentName,
                                    )}`,
                                  )
                                }
                                className="text-[10px] text-orange-600 hover:text-orange-700 font-semibold inline-flex items-center gap-0.5 cursor-pointer mt-0.5"
                                title="View in Bed Allocation registry"
                              >
                                View in Allocation <ArrowUpRight size={10} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-slate-400 italic">Unallocated</span>
                            <button
                              type="button"
                              onClick={() => navigate(`/bed-allocation?userId=${residentId}`)}
                              className="px-2 py-0.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              title="Allocate a bed to this resident"
                            >
                              <BedDouble size={10} /> Allocate Bed
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Rent Terms */}
                      <td className="py-3.5 px-4">
                        {allocationInfo?.rent ? (
                          <div>
                            <span className="font-bold text-slate-900 block text-[11px]">
                              ₹{Number(allocationInfo.rent).toLocaleString()} / mo
                            </span>
                            {allocationInfo.dueDay && (
                              <span className="text-[10px] text-slate-400">
                                Due on {allocationInfo.dueDay}th
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={resident.status}
                          onChange={(e) =>
                            handleStatusChange(residentId, e.target.value as UserStatus)
                          }
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border focus:outline-none cursor-pointer bg-white ${getStatusBadge(
                            resident.status,
                          )}`}
                          title="Update resident status"
                        >
                          <option value="ACTIVE" className="bg-white text-orange-700">ACTIVE</option>
                          <option value="INACTIVE" className="bg-white text-slate-700">INACTIVE</option>
                          <option value="SUSPENDED" className="bg-white text-rose-700">SUSPENDED</option>
                          <option value="PENDING" className="bg-white text-amber-700">PENDING</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {resident.profile?.emergencyContact?.phone ? (
                          <span>
                            {resident.profile.emergencyContact.name} ({resident.profile.emergencyContact.phone})
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => openEditResidentModal(resident)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                        >
                          <Edit size={12} className="text-slate-500" /> Edit Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Edit PG Tenant (PATCH /api/pg/me) */}
      {isEditPgModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Update PG Details</h3>
                  <p className="text-xs text-slate-500">Update organization contact details</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditPgModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdatePg} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">PG Tenant Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alpha PG - Premium Branch"
                  value={pgFormData.name || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Contact Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={pgFormData.contactMobile || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, contactMobile: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditPgModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  {isSubmitting ? "Updating..." : "Save PG Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Onboard Resident (POST /api/pg/users) */}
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
                onClick={() => setIsOnboardUserModalOpen(false)}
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

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Mobile Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+919200000001"
                  value={onboardFormData.mobile}
                  onChange={(e) =>
                    setOnboardFormData({ ...onboardFormData, mobile: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">Temporary Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={onboardFormData.password || ""}
                  onChange={(e) =>
                    setOnboardFormData({ ...onboardFormData, password: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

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
                  <label className="text-[11px] font-semibold text-slate-700">Date of Birth</label>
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
                  onClick={() => setIsOnboardUserModalOpen(false)}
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

      {/* Modal: Edit Resident Profile (PATCH /api/pg/users/:userId) */}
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
    </div>
  );
}

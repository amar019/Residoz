import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BedDouble,
  AlertCircle,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Bed } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getAvailableBedsAPI, getBedsAPI, allocateBedAPI } from "../../beds/bedsAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  showToastSuccess,
  showToastInfo,
  showSuccessAlert,
  showErrorAlert,
  showConfirmDialog,
} from "../../../lib/sweetalert";
import { ReleaseBedModal } from "../../beds/components/ReleaseBedModal";

export const BedAllocationPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const preselectedBedId = searchParams.get("bedId") || "";

  // Active Tab
  const [activeTab, setActiveTab] = useState<"allocate" | "occupied">("allocate");

  // Catalog states
  const [properties, setProperties] = useState<Property[]>([]);
  const [availableBeds, setAvailableBeds] = useState<Bed[]>([]);
  const [occupiedBeds, setOccupiedBeds] = useState<Bed[]>([]);
  const [users, setUsers] = useState<PgResidentUser[]>([]);

  // Allocation Form State
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedBedId, setSelectedBedId] = useState<string>(preselectedBedId);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [rentAmount, setRentAmount] = useState<number | "">("");
  const [depositAmount, setDepositAmount] = useState<number | "">("");
  const [maintenanceAmount, setMaintenanceAmount] = useState<number | "">("");
  const [dueDayOfMonth, setDueDayOfMonth] = useState<number>(5);
  const [remarks, setRemarks] = useState<string>("");

  // Search & filter
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [occupiedSearchQuery, setOccupiedSearchQuery] = useState("");

  // Loading & submission
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Release modal
  const [isReleaseModalOpen, setIsReleaseModalOpen] = useState(false);
  const [activeBedToRelease, setActiveBedToRelease] = useState<Bed | null>(null);

  // 1. Fetch available beds, occupied beds, users, properties, rooms
  const loadAllocationData = useCallback(async () => {
    setIsLoading(true);
    setFormError(null);
    try {
      const [propsRes, availBedsRes, occBedsRes, usersRes] = await Promise.all([
        getPropertiesAPI(),
        getAvailableBedsAPI(),
        getBedsAPI({ status: "OCCUPIED" }),
        getPgUsersAPI(), // existing PG user endpoint
      ]);

      if (propsRes.success && Array.isArray(propsRes.data)) {
        setProperties(propsRes.data);
      }
      if (availBedsRes.success && Array.isArray(availBedsRes.data)) {
        setAvailableBeds(availBedsRes.data);
      }
      if (occBedsRes.success && Array.isArray(occBedsRes.data)) {
        setOccupiedBeds(occBedsRes.data);
      }
      if (usersRes.success && Array.isArray(usersRes.data)) {
        setUsers(usersRes.data);
      }
    } catch (err: unknown) {
      setFormError(extractApiErrorMessage(err, "Failed to load allocation data"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllocationData();
  }, [loadAllocationData]);

  // If preselectedBedId exists in URL, sync selected bed
  useEffect(() => {
    if (preselectedBedId) {
      setSelectedBedId(preselectedBedId);
    }
  }, [preselectedBedId]);

  // Selected bed entity details
  const selectedBed = useMemo(() => {
    return availableBeds.find((b) => b._id === selectedBedId) || null;
  }, [availableBeds, selectedBedId]);

  // Selected user entity details
  const selectedUser = useMemo(() => {
    return users.find((u) => u._id === selectedUserId) || null;
  }, [users, selectedUserId]);

  // Filter eligible users (active residents / seekers)
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const name = `${u.profile?.firstName || ""} ${u.profile?.lastName || ""}`.toLowerCase();
      const mobile = u.mobile.toLowerCase();
      const query = userSearchQuery.toLowerCase();
      return name.includes(query) || mobile.includes(query);
    });
  }, [users, userSearchQuery]);

  // Filter occupied beds
  const filteredOccupiedBeds = useMemo(() => {
    return occupiedBeds.filter((b) => {
      const q = occupiedSearchQuery.toLowerCase();
      const bedNum = b.bedNumber.toLowerCase();
      const roomNum =
        typeof b.roomId === "object" ? b.roomId.roomNumber.toLowerCase() : "";
      const userName =
        typeof b.userId === "object" && b.userId?.profile?.firstName
          ? `${b.userId.profile.firstName} ${b.userId.profile.lastName || ""}`.toLowerCase()
          : "";
      return bedNum.includes(q) || roomNum.includes(q) || userName.includes(q);
    });
  }, [occupiedBeds, occupiedSearchQuery]);

  // Submit allocation
  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Form validations
    if (!selectedBedId) {
      setFormError("Please select an available bed to allocate.");
      return;
    }
    if (!selectedUserId) {
      setFormError("Please select a registered resident user.");
      return;
    }
    if (rentAmount === "" || rentAmount <= 0) {
      setFormError("Monthly rent amount must be greater than 0.");
      return;
    }
    if (depositAmount === "" || depositAmount < 0) {
      setFormError("Deposit amount cannot be negative.");
      return;
    }
    if (maintenanceAmount === "" || maintenanceAmount < 0) {
      setFormError("Maintenance amount cannot be negative.");
      return;
    }
    if (!dueDayOfMonth || dueDayOfMonth < 1 || dueDayOfMonth > 31) {
      setFormError("Due day of month must be between 1 and 31.");
      return;
    }

    const residentName = selectedUser?.profile?.firstName
      ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
      : selectedUser?.mobile || "Selected Resident";

    const bedLabel = selectedBed
      ? `${selectedBed.bedNumber} (Room ${typeof selectedBed.roomId === "object" ? selectedBed.roomId.roomNumber : ""})`
      : "Selected Bed";

    // Confirmation Summary Modal before calling API
    const confirmed = await showConfirmDialog({
      title: "Confirm Bed Allocation?",
      text: `Allocate ${bedLabel} to resident ${residentName} for INR ${rentAmount}/month? Note: The backend will automatically create the resident's financial setup and generate their initial rent bill.`,
      confirmButtonText: "Yes, Allocate Bed",
      cancelButtonText: "Cancel",
    });

    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const res = await allocateBedAPI(selectedBedId, {
        userId: selectedUserId,
        rentAmount: Number(rentAmount),
        depositAmount: Number(depositAmount),
        maintenanceAmount: Number(maintenanceAmount),
        dueDayOfMonth: Number(dueDayOfMonth),
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        showSuccessAlert(
          "Bed Allocated Successfully!",
          `<p><b>Bed ${selectedBed?.bedNumber}</b> has been assigned to <b>${residentName}</b>.</p>
           <p class="mt-2 text-slate-500 text-xs">Financial setup created & initial rent bill automatically generated by backend.</p>`,
        );

        // Reset form
        setSelectedBedId("");
        setSelectedUserId("");
        setRentAmount("");
        setDepositAmount("");
        setMaintenanceAmount("");
        setRemarks("");
        setSearchParams({});

        // Reload data
        loadAllocationData();
      } else {
        setFormError(res.message || "Bed allocation failed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to allocate bed");
      setFormError(msg);
      showErrorAlert("Allocation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
            <BedDouble size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-none">
                Bed Allocation & Resident Check-In
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                PG_ADMIN
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Automated Invoicing
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Assign available beds to eligible residents, configure lease financials, and manage bed release operations.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            showToastInfo("Refreshing allocation registry...");
            loadAllocationData();
          }}
          disabled={isLoading}
          className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </header>

      {/* 2. Critical Financial Behavior Banner */}
      <div className="p-4 sm:p-5 rounded-3xl bg-amber-50/80 border border-amber-200/90 text-amber-950 space-y-1.5 shadow-2xs">
        <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
          <ShieldCheck size={18} className="text-amber-600 shrink-0" />
          <span>Important Financial Behavior Notice</span>
        </div>
        <p className="text-xs text-amber-900/90 leading-relaxed pl-6">
          Upon submitting bed allocation, the Residoz backend <b>automatically establishes the resident&apos;s recurring financial setup</b> and <b>generates their initial rent bill</b>. Do not attempt to call separate financial setup APIs or create duplicate initial bills.
        </p>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center p-1 bg-slate-100 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab("allocate")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "allocate"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserCheck size={15} />
          <span>New Bed Allocation</span>
        </button>
        <button
          onClick={() => setActiveTab("occupied")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "occupied"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UserMinus size={15} />
          <span>Active Allocations & Releases ({occupiedBeds.length})</span>
        </button>
      </div>

      {/* 4. Active Tab Content */}
      {activeTab === "allocate" ? (
        /* Allocation Form */
        <form onSubmit={handleAllocate} className="space-y-6">
          {formError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle size={16} className="text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Step 1: Bed Selection */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  1
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Available Bed</h3>
                  <p className="text-[11px] text-slate-500">Pick an unassigned bed</p>
                </div>
              </div>

              {/* Property filter */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Filter Property</label>
                <select
                  value={selectedPropertyId}
                  onChange={(e) => setSelectedPropertyId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                >
                  <option value="">All Properties</option>
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Available Beds Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Available Bed <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedBedId}
                  onChange={(e) => setSelectedBedId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
                >
                  <option value="" disabled>
                    -- Choose Available Bed ({availableBeds.length} available) --
                  </option>
                  {availableBeds
                    .filter((b) => {
                      if (!selectedPropertyId) return true;
                      const propId =
                        typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
                      return propId === selectedPropertyId;
                    })
                    .map((b) => {
                      const roomNum =
                        typeof b.roomId === "object" ? b.roomId.roomNumber : "Room";
                      return (
                        <option key={b._id} value={b._id}>
                          {b.bedNumber} (Room {roomNum})
                        </option>
                      );
                    })}
                </select>
              </div>

              {/* Bed Details Summary Card */}
              {selectedBed ? (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Bed Identifier:</span>
                    <span className="font-bold text-slate-900">{selectedBed.bedNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Status:</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {selectedBed.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Room:</span>
                    <span className="font-semibold text-slate-800">
                      {typeof selectedBed.roomId === "object"
                        ? `Room ${selectedBed.roomId.roomNumber}`
                        : "Assigned Room"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">
                  Choose an available bed from the list above.
                </p>
              )}
            </div>

            {/* Step 2: Resident Selection */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  2
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Select Resident User</h3>
                  <p className="text-[11px] text-slate-500">Pick from tenant users registry</p>
                </div>
              </div>

              {/* Resident Search Bar */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search resident by name or mobile..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              {/* Resident Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Resident Account <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-semibold"
                >
                  <option value="" disabled>
                    -- Choose Resident ({filteredUsers.length} available) --
                  </option>
                  {filteredUsers.map((u) => {
                    const fullName = u.profile?.firstName
                      ? `${u.profile.firstName} ${u.profile.lastName || ""}`.trim()
                      : u.mobile;
                    return (
                      <option key={u._id} value={u._id}>
                        {fullName} ({u.mobile}) - {u.status}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* User Details Summary Card */}
              {selectedUser ? (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Full Name:</span>
                    <span className="font-bold text-slate-900">
                      {selectedUser.profile?.firstName
                        ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
                        : "Profile Pending"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">Mobile Number:</span>
                    <span className="font-semibold text-slate-800">{selectedUser.mobile}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-medium">User Role & Status:</span>
                    <span className="font-mono text-[10px] text-slate-600">
                      {selectedUser.role} • {selectedUser.status}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">
                  Select an eligible resident user from the list.
                </p>
              )}
            </div>

            {/* Step 3: Financial & Lease Terms */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100">
                  3
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Commercial Terms</h3>
                  <p className="text-[11px] text-slate-500">Rent, deposit & billing day</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Monthly Rent */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Monthly Rent (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 8500"
                    value={rentAmount}
                    onChange={(e) =>
                      setRentAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                </div>

                {/* Security Deposit */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Deposit Amount (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 10000"
                    value={depositAmount}
                    onChange={(e) =>
                      setDepositAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                </div>

                {/* Maintenance */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Maintenance (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 500"
                    value={maintenanceAmount}
                    onChange={(e) =>
                      setMaintenanceAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                </div>

                {/* Due Day Of Month */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    Rent Due Day <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    placeholder="e.g. 5"
                    value={dueDayOfMonth}
                    onChange={(e) => setDueDayOfMonth(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-bold"
                  />
                  <span className="text-[10px] text-slate-400">Day 1 to 31 of month</span>
                </div>
              </div>

              {/* Remarks */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Remarks / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Initial payment received via UPI, key issued"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                />
              </div>

              {/* Action Button */}
              <button
                type="submit"
                disabled={isSubmitting || !selectedBedId || !selectedUserId}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-extrabold shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Allocating Bed & Setting Up Billing...</span>
                  </>
                ) : (
                  <>
                    <UserCheck size={16} />
                    <span>Confirm & Allocate Bed</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Active Allocations & Releases Table */
        <div className="space-y-4">
          {/* Search bar */}
          <div className="p-4 bg-white rounded-3xl border border-slate-200/90 shadow-2xs flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search active allocations by bed, room, or resident name..."
                value={occupiedSearchQuery}
                onChange={(e) => setOccupiedSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div className="text-xs font-bold text-slate-600">
              {filteredOccupiedBeds.length} Occupied Beds
            </div>
          </div>

          {filteredOccupiedBeds.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                <BedDouble size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-800">No Occupied Beds</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                There are currently no beds marked as OCCUPIED matching your query.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Bed & Room</th>
                      <th className="px-5 py-3.5">Assigned Resident</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Financial Terms</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOccupiedBeds.map((bed) => {
                      const roomNum =
                        typeof bed.roomId === "object" ? bed.roomId.roomNumber : "Room";
                      const residentName =
                        typeof bed.userId === "object" && bed.userId?.profile?.firstName
                          ? `${bed.userId.profile.firstName} ${bed.userId.profile.lastName || ""}`.trim()
                          : typeof bed.userId === "object" && bed.userId?.mobile
                          ? bed.userId.mobile
                          : "Resident";

                      return (
                        <tr key={bed._id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-xs border border-orange-100 shrink-0">
                                <BedDouble size={16} />
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block">
                                  {bed.bedNumber}
                                </span>
                                <span className="text-[11px] text-slate-500">Room {roomNum}</span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="font-bold text-slate-900 block">{residentName}</span>
                            <span className="text-[11px] text-slate-500">
                              {typeof bed.userId === "object" ? bed.userId?.mobile : ""}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              {bed.status}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            {bed.allocation?.rentAmount ? (
                              <div className="space-y-0.5 text-[11px]">
                                <span className="font-bold text-slate-900 block">
                                  INR {bed.allocation.rentAmount} / month
                                </span>
                                <span className="text-slate-500">
                                  Due on {bed.allocation.dueDayOfMonth || 5}th
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">Active Lease</span>
                            )}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => {
                                setActiveBedToRelease(bed);
                                setIsReleaseModalOpen(true);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition flex items-center gap-1.5 ml-auto cursor-pointer shadow-2xs"
                            >
                              <UserMinus size={13} />
                              <span>Release Bed</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Release Modal */}
      <ReleaseBedModal
        isOpen={isReleaseModalOpen}
        onClose={() => {
          setIsReleaseModalOpen(false);
          setActiveBedToRelease(null);
        }}
        bed={activeBedToRelease}
        onSuccess={loadAllocationData}
      />
    </div>
  );
};

export default BedAllocationPage;

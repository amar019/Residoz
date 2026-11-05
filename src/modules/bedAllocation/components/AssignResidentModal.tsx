import React, { useState, useEffect } from "react";
import {
  X,
  BedDouble,
  UserCheck,
  UserPlus,
  Search,
  Calendar,
  AlertCircle,
  Loader2,
  ShieldCheck,
  RotateCcw,
  Check,
  Phone,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Copy,
  CreditCard,
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { createPgUserAPI } from "../../pgAdmin/pgAdminAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { Modal } from "../../../components/common/Modal";

interface AssignResidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Selected Bed & Location details
  selectedBed: Bed | null;
  selectedBedDetails: {
    propertyName: string;
    buildingName: string;
    floorName: string;
    roomNumber: string;
    roomType: string;
  } | null;
  onChangeBed: () => void;
  // Resident state
  users: PgResidentUser[];
  filteredUsers: PgResidentUser[];
  selectedUserId: string;
  setSelectedUserId: (id: string) => void;
  selectedUser: PgResidentUser | null;
  userSearchQuery: string;
  setUserSearchQuery: (query: string) => void;
  showAllocatedUsers: boolean;
  setShowAllocatedUsers: (show: boolean) => void;
  allocatedUserIdSet: Set<string>;
  // Commercial terms state
  rentAmount: number | "";
  setRentAmount: (val: number | "") => void;
  depositAmount: number | "";
  setDepositAmount: (val: number | "") => void;
  maintenanceAmount: number | "";
  setMaintenanceAmount: (val: number | "") => void;
  dueDayOfMonth: number | "";
  setDueDayOfMonth: (day: number | "") => void;
  remarks: string;
  setRemarks: (val: string) => void;
  // Optional upfront deposit recording
  depositStatus?: "PENDING" | "PAID" | "PARTIALLY_PAID";
  setDepositStatus?: (val: "PENDING" | "PAID" | "PARTIALLY_PAID") => void;
  depositPaidAmount?: number | "";
  setDepositPaidAmount?: (val: number | "") => void;
  depositPaymentMethod?: string;
  setDepositPaymentMethod?: (val: string) => void;
  depositReferenceNumber?: string;
  setDepositReferenceNumber?: (val: string) => void;
  // Submit state
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  formError: string | null;
  setFormError: (err: string | null) => void;
  // Inline resident onboarding callback
  onUserCreated?: (newUser: PgResidentUser) => void;
}

const getOrdinalSuffix = (day: number) => {
  if (day >= 11 && day <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
};

export const AssignResidentModal: React.FC<AssignResidentModalProps> = ({
  isOpen,
  onClose,
  selectedBed,
  selectedBedDetails,
  onChangeBed,
  filteredUsers,
  selectedUserId,
  setSelectedUserId,
  selectedUser,
  userSearchQuery,
  setUserSearchQuery,
  showAllocatedUsers,
  setShowAllocatedUsers,
  allocatedUserIdSet,
  rentAmount,
  setRentAmount,
  depositAmount,
  setDepositAmount,
  maintenanceAmount,
  setMaintenanceAmount,
  dueDayOfMonth,
  setDueDayOfMonth,
  remarks,
  setRemarks,
  depositStatus = "PENDING",
  setDepositStatus,
  depositPaidAmount = "",
  setDepositPaidAmount,
  depositPaymentMethod = "UPI",
  setDepositPaymentMethod,
  depositReferenceNumber = "",
  setDepositReferenceNumber,
  onSubmit,
  isSubmitting,
  formError,
  setFormError,
  onUserCreated,
}) => {
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [isChangingResident, setIsChangingResident] = useState(false);

  // Quick Onboard inline state
  const [isQuickOnboardOpen, setIsQuickOnboardOpen] = useState(false);
  const [quickFirstName, setQuickFirstName] = useState("");
  const [quickLastName, setQuickLastName] = useState("");
  const [quickMobile, setQuickMobile] = useState("");
  const [quickGender, setQuickGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [isQuickSubmitting, setIsQuickSubmitting] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Auto-generated credentials display state
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    mobile: string;
    plainPassword: string;
    whatsAppShareLink?: string;
  } | null>(null);
  const [isCopiedQuickPass, setIsCopiedQuickPass] = useState(false);

  const handleCopyQuickPassword = async () => {
    if (!createdCredentials?.plainPassword) return;
    try {
      await navigator.clipboard.writeText(createdCredentials.plainPassword);
      setIsCopiedQuickPass(true);
      setTimeout(() => setIsCopiedQuickPass(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleQuickOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError(null);

    const rawDigits = quickMobile.replace(/\D/g, "");
    if (!quickFirstName.trim()) {
      setQuickError("First name is required.");
      return;
    }
    if (rawDigits.length !== 10) {
      setQuickError("Mobile number must be exactly 10 digits.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(rawDigits)) {
      setQuickError("Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.");
      return;
    }

    setIsQuickSubmitting(true);
    try {
      const payload = {
        mobile: `+91${rawDigits}`,
        firstName: quickFirstName.trim(),
        lastName: quickLastName.trim(),
        gender: quickGender,
        joiningDate: new Date().toISOString().split("T")[0],
      };

      const res = await createPgUserAPI(payload);
      if (res.success && res.data) {
        const u = res.data.user || (res.data as any);
        const p = res.data.profile;
        const newUser: PgResidentUser = {
          _id: u._id,
          mobile: u.mobile,
          role: u.role || "PG_USER",
          status: u.status || "ACTIVE",
          tenantId: u.tenantId,
          profile: p || {
            firstName: quickFirstName.trim(),
            lastName: quickLastName.trim(),
            gender: quickGender,
          },
          createdAt: u.createdAt || new Date().toISOString(),
          updatedAt: u.updatedAt || new Date().toISOString(),
        };

        onUserCreated?.(newUser);
        setSelectedUserId(newUser._id);
        setIsChangingResident(false);
        setIsQuickOnboardOpen(false);

        const plainPassword = res.data.credentials?.plainPassword || "";
        const whatsAppShareLink = res.data.credentials?.whatsAppShareLink || "";

        setCreatedCredentials({
          name: `${quickFirstName.trim()} ${quickLastName.trim()}`.trim(),
          mobile: u.mobile,
          plainPassword,
          whatsAppShareLink,
        });

        // Reset quick form fields
        setQuickFirstName("");
        setQuickLastName("");
        setQuickMobile("");
        setQuickError(null);
      } else {
        setQuickError(res.message || "Failed to onboard resident.");
      }
    } catch (err: any) {
      if (err.response?.data?.code === "RESIDENT_CURRENTLY_OCCUPIED") {
        setQuickError(
          err.response?.data?.message ||
            "Resident is currently occupying a bed in another PG. They must be vacated by their previous PG first."
        );
      } else {
        const msg = extractApiErrorMessage(err, "Failed to onboard resident.");
        setQuickError(msg);
      }
    } finally {
      setIsQuickSubmitting(false);
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Reset change-resident toggle when modal opens
  useEffect(() => {
    if (isOpen) {
      setIsChangingResident(false);
    }
  }, [isOpen]);

  if (!isOpen || !selectedBed) return null;

  // Validation flag for primary action
  const isFormValid =
    Boolean(selectedUserId) &&
    rentAmount !== "" &&
    Number(rentAmount) > 0 &&
    depositAmount !== "" &&
    Number(depositAmount) >= 0 &&
    (maintenanceAmount === "" || Number(maintenanceAmount) >= 0) &&
    dueDayOfMonth !== "" &&
    Number(dueDayOfMonth) >= 1 &&
    Number(dueDayOfMonth) <= 31;

  const quickDueDays = [1, 5, 7, 10, 15];

  const modalFooter = (
    <div className="w-full flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onClose}
        disabled={isSubmitting}
        className="px-4 py-2.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-bold transition cursor-pointer shadow-2xs"
      >
        Cancel
      </button>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || !isFormValid}
        className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
          isFormValid && !isSubmitting
            ? "bg-[#285F49] hover:bg-[#1e4837] text-white shadow-[#285F49]/20 hover:scale-[1.01] active:scale-[0.99]"
            : "bg-slate-200 text-slate-400 shadow-none cursor-not-allowed opacity-70"
        }`}
      >
        {isSubmitting ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            <span>Allocating Bed...</span>
          </>
        ) : (
          <>
            <UserCheck size={15} />
            <span>Confirm & Allocate Bed</span>
          </>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Resident"
      subtitle="Allocate bed to resident and configure commercial terms."
      icon={UserCheck}
      maxWidth="max-w-2xl"
      preventClose={isSubmitting}
      footer={modalFooter}
    >
      <div className="p-5 sm:p-6 space-y-4">
          {/* Error Banner */}
          {formError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs animate-in fade-in duration-150">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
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

          {/* Compact Selected-Bed Location Summary */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#285F49] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                <BedDouble size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-[#111827] text-sm">
                    {selectedBed.bedNumber}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="font-bold text-slate-700">
                    Room {selectedBedDetails?.roomNumber || ""}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white text-[#285F49] border border-[#E8E0D8]">
                    {selectedBedDetails?.roomType || "Standard"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {[
                    selectedBedDetails?.floorName,
                    selectedBedDetails?.buildingName,
                    selectedBedDetails?.propertyName,
                  ]
                    .filter(Boolean)
                    .join(" › ")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onChangeBed}
              disabled={isSubmitting}
              className="px-3 py-1.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5] text-[#285F49] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs shrink-0 select-none"
              title="Return to room layout to choose another bed"
            >
              <RotateCcw size={13} />
              <span>Change Bed</span>
            </button>
          </div>

          {/* Resident Selection Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-[#111827] flex items-center gap-1.5">
                <span>Select Resident</span>
                <span className="text-rose-500">*</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsQuickOnboardOpen(!isQuickOnboardOpen);
                    setQuickError(null);
                  }}
                  className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-xl transition cursor-pointer ${isQuickOnboardOpen
                      ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                      : "bg-[#F7EEE5] text-[#285F49] hover:bg-[#ebdccf] border border-[#E8E0D8]"
                    }`}
                >
                  <UserPlus size={12} />
                  <span>{isQuickOnboardOpen ? "Cancel Onboard" : "+ Quick Onboard"}</span>
                </button>

                <label className="text-[11px] text-slate-500 flex items-center gap-1.5 cursor-pointer select-none hover:text-slate-800 transition">
                  <input
                    type="checkbox"
                    checked={showAllocatedUsers}
                    onChange={(e) => setShowAllocatedUsers(e.target.checked)}
                    className="rounded text-[#285F49] focus:ring-[#285F49] cursor-pointer"
                  />
                  <span>Show assigned</span>
                </label>
              </div>
            </div>

            {/* Inline Quick Onboard Form */}
            {isQuickOnboardOpen && (
              <form
                onSubmit={handleQuickOnboardSubmit}
                className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#285F49]/30 space-y-3 animate-in fade-in duration-150"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#111827] flex items-center gap-1.5">
                    <UserPlus size={14} className="text-[#285F49]" />
                    <span>Quick Onboard Walk-in Resident</span>
                  </span>
                  <span className="text-[10px] text-[#285F49] bg-white px-2 py-0.5 rounded-full border border-[#E8E0D8] font-bold">
                    Auto-generates credentials
                  </span>
                </div>

                {quickError && (
                  <div className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5 font-medium">
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{quickError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">
                      First Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rahul"
                      value={quickFirstName}
                      onChange={(e) => setQuickFirstName(e.target.value)}
                      required
                      className="w-full h-8 px-2.5 rounded-xl bg-white border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:border-[#285F49]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">Last Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Sharma"
                      value={quickLastName}
                      onChange={(e) => setQuickLastName(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-xl bg-white border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:border-[#285F49]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">
                      10-digit Mobile <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[11px]">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        placeholder="9876543210"
                        value={quickMobile}
                        onChange={(e) => setQuickMobile(e.target.value.replace(/\D/g, ""))}
                        required
                        className="w-full h-8 pl-9 pr-2 rounded-xl bg-white border border-[#E8E0D8] text-xs font-mono text-slate-800 focus:outline-none focus:border-[#285F49]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-700">Gender</label>
                    <select
                      value={quickGender}
                      onChange={(e) => setQuickGender(e.target.value as any)}
                      className="w-full h-8 px-2 rounded-xl bg-white border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:border-[#285F49]"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                {/* Auto-Generated Credentials Notice */}
                <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-900 flex items-center gap-2">
                  <Sparkles size={13} className="text-emerald-700 shrink-0" />
                  <span>
                    A secure password & WhatsApp invitation link will be auto-generated upon onboarding.
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsQuickOnboardOpen(false)}
                    className="flex-1 h-8 rounded-xl bg-white border border-[#E8E0D8] hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isQuickSubmitting}
                    className="flex-1 h-8 rounded-xl bg-[#285F49] hover:bg-[#1e4837] disabled:opacity-50 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isQuickSubmitting ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        <span>Onboarding...</span>
                      </>
                    ) : (
                      <>
                        <Check size={12} strokeWidth={3} />
                        <span>Save & Select Resident</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* If a resident is selected and we're not actively searching to change */}
            {selectedUser && !isChangingResident ? (
              <div className="space-y-2">
                <div className="p-3.5 rounded-2xl bg-white border-2 border-[#285F49]/40 bg-[#EAF4EF]/30 flex items-center justify-between gap-3 shadow-2xs animate-in fade-in duration-150">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#285F49] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                      {selectedUser.profile?.firstName?.[0] || selectedUser.mobile[0] || "U"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#111827] text-xs">
                          {selectedUser.profile?.firstName
                            ? `${selectedUser.profile.firstName} ${selectedUser.profile.lastName || ""}`.trim()
                            : "Resident Profile"}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold bg-white text-[#285F49] border border-[#E8E0D8]">
                          {selectedUser.status}
                        </span>
                        {(selectedUser.propertyCode || selectedUser.profile?.propertyCode) && (
                          <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold bg-white text-[#285F49] border border-[#E8E0D8]">
                            Code: {selectedUser.propertyCode || selectedUser.profile?.propertyCode}
                          </span>
                        )}
                        {allocatedUserIdSet.has(String(selectedUser._id)) && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Assigned elsewhere
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono mt-0.5">
                        <Phone size={11} className="text-slate-400" />
                        <span>{selectedUser.mobile}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsChangingResident(true)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold text-[#285F49] hover:bg-white border border-[#285F49]/30 transition cursor-pointer shrink-0"
                  >
                    Change
                  </button>
                </div>

                {/* Newly Created Resident Credentials & WhatsApp Share Banner */}
                {createdCredentials && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-emerald-900 font-bold">
                        <Sparkles size={14} className="text-emerald-700 shrink-0" />
                        <span>Auto-Generated Credentials Ready</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyQuickPassword}
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white text-[#285F49] border border-emerald-200 hover:bg-emerald-100/50 flex items-center gap-1 transition cursor-pointer"
                      >
                        {isCopiedQuickPass ? <Check size={10} strokeWidth={3} /> : <Copy size={10} />}
                        <span>{isCopiedQuickPass ? "Copied" : "Copy Password"}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-xl border border-emerald-100">
                      <span className="text-slate-600">Password:</span>
                      <span className="font-mono font-bold text-slate-900 tracking-wide select-all">
                        {createdCredentials.plainPassword}
                      </span>
                    </div>

                    {createdCredentials.whatsAppShareLink && (
                      <a
                        href={createdCredentials.whatsAppShareLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-1.5 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-2xs transition select-none"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.004c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                        </svg>
                        <span>Share Credentials on WhatsApp</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Searchable Resident Selector with Compact Rows */
              <div className="space-y-2">
                {/* Search input */}
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Search eligible residents by name or mobile..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    autoFocus={isChangingResident}
                    className="w-full pl-8 pr-8 py-2 rounded-xl border border-[#E8E0D8] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                  />
                  {userSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setUserSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Compact selectable resident rows */}
                <div className="border border-[#E8E0D8] rounded-2xl bg-white overflow-hidden shadow-2xs">
                  <div className="max-h-40 overflow-y-auto divide-y divide-[#E8E0D8] custom-scrollbar">
                    {filteredUsers.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 italic">
                        No eligible residents found matching &quot;{userSearchQuery}&quot;
                      </div>
                    ) : (
                      filteredUsers.map((u) => {
                        const fullName = u.profile?.firstName
                          ? `${u.profile.firstName} ${u.profile.lastName || ""}`.trim()
                          : "Resident Profile";
                        const isSelected = u._id === selectedUserId;
                        const isAlloc = allocatedUserIdSet.has(String(u._id));
                        const bedNum = u.currentAllocation?.bed?.bedNumber;
                        const roomNum = u.currentAllocation?.room?.roomNumber;

                        return (
                          <button
                            key={u._id}
                            type="button"
                            onClick={() => {
                              setSelectedUserId(u._id);
                              setIsChangingResident(false);
                            }}
                            className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition cursor-pointer ${isSelected
                                ? "bg-[#EAF4EF] text-[#285F49] font-bold"
                                : "hover:bg-[#FAF7F2] text-slate-700"
                              }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0 ${isSelected
                                    ? "bg-[#285F49] text-white"
                                    : "bg-[#F7EEE5] text-[#285F49]"
                                  }`}
                              >
                                {u.profile?.firstName?.[0] || u.mobile[0] || "U"}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 truncate text-xs">
                                  <span className="font-bold truncate">{fullName}</span>
                                  {(u.propertyCode || u.profile?.propertyCode) && (
                                    <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-white text-[#285F49] border border-[#E8E0D8] shrink-0">
                                      {u.propertyCode || u.profile?.propertyCode}
                                    </span>
                                  )}
                                  {isAlloc && (
                                    <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 shrink-0">
                                      {bedNum ? `Assigned: ${bedNum} (Rm ${roomNum || ""})` : "Assigned"}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-500 font-mono block">
                                  {u.mobile}
                                </span>
                              </div>
                            </div>

                            <div className="shrink-0">
                              {isSelected ? (
                                <div className="w-5 h-5 rounded-full bg-[#285F49] text-white flex items-center justify-center shadow-xs">
                                  <Check size={11} strokeWidth={3} />
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded hover:bg-slate-200/60">
                                  Select
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {isChangingResident && selectedUser && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsChangingResident(false)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-medium"
                    >
                      Keep currently selected: <b>{selectedUser.profile?.firstName || selectedUser.mobile}</b>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Compact Commercial Terms Form */}
          <div className="space-y-3 pt-3 border-t border-[#E8E0D8]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                Commercial & Lease Terms
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">Monthly billing details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Monthly Rent */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>
                    Monthly Rent (INR) <span className="text-rose-500">*</span>
                  </span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 8500"
                    value={rentAmount}
                    onChange={(e) =>
                      setRentAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] font-bold"
                  />
                </div>
              </div>

              {/* Deposit Amount */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>
                    Deposit Amount (INR) <span className="text-rose-500">*</span>
                  </span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 10000"
                    value={depositAmount}
                    onChange={(e) =>
                      setDepositAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] font-bold"
                  />
                </div>
              </div>

              {/* Maintenance Charges */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">Maintenance (INR)</label>
                  <span className="text-[10px] text-slate-400">Optional</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0 (Optional)"
                    value={maintenanceAmount}
                    onChange={(e) =>
                      setMaintenanceAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full pl-7 pr-3 py-2 rounded-xl border border-[#E8E0D8] text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] font-semibold"
                  />
                </div>
              </div>

              {/* Rent Due Day Picker */}
              <div
                className={`p-2.5 rounded-2xl border-2 transition-all space-y-1.5 ${
                  dueDayOfMonth !== "" && Number(dueDayOfMonth) >= 1 && Number(dueDayOfMonth) <= 31
                    ? "border-[#285F49] bg-emerald-50/25"
                    : "border-rose-400 bg-rose-50/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <label
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      dueDayOfMonth !== "" && Number(dueDayOfMonth) >= 1 && Number(dueDayOfMonth) <= 31
                        ? "text-[#285F49]"
                        : "text-rose-700"
                    }`}
                  >
                    {dueDayOfMonth !== "" && Number(dueDayOfMonth) >= 1 && Number(dueDayOfMonth) <= 31 ? (
                      <Check size={13} strokeWidth={3} className="text-[#285F49]" />
                    ) : (
                      <Calendar size={13} className="text-rose-500" />
                    )}
                    <span>
                      Rent Due Day <span className="text-rose-500">*</span>
                    </span>
                  </label>

                  {dueDayOfMonth !== "" && Number(dueDayOfMonth) >= 1 && Number(dueDayOfMonth) <= 31 ? (
                    <span className="text-[10px] font-black text-white bg-[#285F49] px-2 py-0.5 rounded-full shadow-2xs">
                      {getOrdinalSuffix(Number(dueDayOfMonth))} of month
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-rose-700 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-full">
                      Select Date *
                    </span>
                  )}
                </div>

                {/* Quick Presets & Calendar toggle */}
                <div className="flex items-center gap-1">
                  {quickDueDays.map((presetDay) => (
                    <button
                      key={presetDay}
                      type="button"
                      onClick={() => setDueDayOfMonth(presetDay)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        Number(dueDayOfMonth) === presetDay
                          ? "bg-[#285F49] text-white shadow-2xs"
                          : dueDayOfMonth !== ""
                          ? "bg-[#FAF7F2] text-slate-600 hover:bg-[#F7EEE5] hover:text-[#285F49] border border-[#E8E0D8]"
                          : "bg-white text-slate-700 hover:bg-rose-50 hover:border-rose-300 border border-[#E8E0D8]"
                      }`}
                    >
                      {getOrdinalSuffix(presetDay)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowFullCalendar(!showFullCalendar)}
                    className={`px-2 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-0.5 ${
                      dueDayOfMonth !== ""
                        ? "border-[#E8E0D8] bg-white text-slate-600 hover:bg-[#F7EEE5]"
                        : "border-rose-300 bg-white text-slate-700 hover:bg-rose-50"
                    }`}
                    title="Choose any day 1 to 31"
                  >
                    <span>More</span>
                    {showFullCalendar ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                  </button>
                </div>
              </div>

              {/* Expandable 1-31 Calendar Grid */}
              {showFullCalendar && (
                <div className="sm:col-span-2 p-3 bg-[#FAF7F2] rounded-2xl border border-[#E8E0D8] space-y-1.5 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium">
                    <span>Select Recurring Billing Day of Month:</span>
                    <span className="font-bold text-[#285F49] font-mono">
                      {dueDayOfMonth !== ""
                        ? `Day ${dueDayOfMonth} (${getOrdinalSuffix(Number(dueDayOfMonth))})`
                        : "None selected"}
                    </span>
                  </div>
                  <div className="grid grid-cols-7 sm:grid-cols-11 gap-1 text-center">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          setDueDayOfMonth(day);
                          setShowFullCalendar(false);
                        }}
                        className={`h-7 rounded-lg text-xs font-semibold flex items-center justify-center transition cursor-pointer ${
                          Number(dueDayOfMonth) === day
                            ? "bg-[#285F49] text-white font-black shadow-xs ring-2 ring-[#285F49]/20"
                            : "bg-white hover:bg-[#F7EEE5] hover:text-[#285F49] text-slate-700 border border-[#E8E0D8]"
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Remarks / Notes (full width) */}
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Remarks / Notes <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Initial payment via UPI, keys handed over"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                />
              </div>

              {/* Optional Upfront Deposit Payment Collection */}
              {Number(depositAmount) > 0 && setDepositStatus && (
                <div className="sm:col-span-2 p-3 rounded-2xl border border-[#E8E0D8] bg-[#FAF7F2] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CreditCard size={14} className="text-[#285F49]" />
                      <span className="text-xs font-bold text-slate-800">
                        Collect Security Deposit at Check-in? (Optional)
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={depositStatus !== "PENDING"}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setDepositStatus("PAID");
                            if (setDepositPaidAmount) setDepositPaidAmount(Number(depositAmount));
                          } else {
                            setDepositStatus("PENDING");
                            if (setDepositPaidAmount) setDepositPaidAmount("");
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4.5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-[#285F49]" />
                    </label>
                  </div>

                  {depositStatus !== "PENDING" && (
                    <div className="pt-2 border-t border-[#E8E0D8] grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-in fade-in duration-150">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-700">Collection Status</label>
                        <select
                          value={depositStatus}
                          onChange={(e) => setDepositStatus(e.target.value as any)}
                          className="w-full h-8 px-2 rounded-xl bg-white border border-[#E8E0D8] text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#285F49]"
                        >
                          <option value="PAID">Full Payment (PAID)</option>
                          <option value="PARTIALLY_PAID">Partial Payment</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-700">Amount Collected (INR)</label>
                        <input
                          type="number"
                          min={1}
                          max={Number(depositAmount)}
                          value={depositPaidAmount}
                          onChange={(e) =>
                            setDepositPaidAmount &&
                            setDepositPaidAmount(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          placeholder={String(depositAmount)}
                          className="w-full h-8 px-2 rounded-xl bg-white border border-[#E8E0D8] text-xs font-bold text-emerald-800 focus:outline-none focus:border-[#285F49]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-700">Payment Method</label>
                        <select
                          value={depositPaymentMethod}
                          onChange={(e) => setDepositPaymentMethod && setDepositPaymentMethod(e.target.value)}
                          className="w-full h-8 px-2 rounded-xl bg-white border border-[#E8E0D8] text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#285F49]"
                        >
                          <option value="UPI">UPI</option>
                          <option value="CASH">Cash</option>
                          <option value="BANK_TRANSFER">Bank Transfer</option>
                          <option value="CARD">Card</option>
                          <option value="CHEQUE">Cheque</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10px] font-bold text-slate-700">Reference / UTR Number</label>
                        <input
                          type="text"
                          value={depositReferenceNumber}
                          onChange={(e) =>
                            setDepositReferenceNumber && setDepositReferenceNumber(e.target.value)
                          }
                          placeholder="e.g. UPI123456789"
                          className="w-full h-8 px-2.5 rounded-xl bg-white border border-[#E8E0D8] text-xs font-mono text-slate-800 focus:outline-none focus:border-[#285F49]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Subtle Compact Commercial Provisioning Notice (Not a large banner) */}
          <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 text-[11px] flex items-center gap-2">
            <ShieldCheck size={15} className="text-emerald-700 shrink-0" />
            <span className="leading-tight">
              <b>Automated Zero-Touch Financials:</b> Generates initial monthly rent invoice & persists dedicated Security Deposit record for receipts, payment tracking, and move-out refund audits.
            </span>
          </div>
        </div>
    </Modal>
  );
};

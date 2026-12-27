import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  UserCheck,
  Search,
  Calendar,
  AlertCircle,
  Loader2,
  Check,
  Phone,
  ChevronDown,
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import { formatBedLabel } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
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
  onChangeBed?: () => void;
  // Resident state
  users: PgResidentUser[];
  filteredUsers: PgResidentUser[];
  selectedUserId: string;
  setSelectedUserId: (id: string) => void;
  selectedUser: PgResidentUser | null;
  userSearchQuery: string;
  setUserSearchQuery: (query: string) => void;
  showAllocatedUsers?: boolean;
  setShowAllocatedUsers?: (show: boolean) => void;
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
  // Submit state
  onSubmit: (e: React.FormEvent) => void | Promise<void>;
  isSubmitting: boolean;
  formError: string | null;
  setFormError: (err: string | null) => void;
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

const toIsoDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDisplayDdMmYyyy = (isoDate: string): string => {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return "dd/mm/yyyy";
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
};

export const AssignResidentModal: React.FC<AssignResidentModalProps> = ({
  isOpen,
  onClose,
  selectedBed,
  selectedBedDetails,
  filteredUsers,
  selectedUserId,
  setSelectedUserId,
  selectedUser,
  userSearchQuery,
  setUserSearchQuery,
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
  onSubmit,
  isSubmitting,
  formError,
  setFormError,
}) => {
  const navigate = useNavigate();
  const [selectedDueDate, setSelectedDueDate] = useState<string>(() => toIsoDateString(new Date()));
  const dueDateInputRef = useRef<HTMLInputElement>(null);
  const [showRemarks, setShowRemarks] = useState(false);
  const [localSubmitting, setLocalSubmitting] = useState(false);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting && !localSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, localSubmitting, onClose]);

  // Reset transient modal state and default Rent Due Day to today when opened
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      setSelectedDueDate(toIsoDateString(today));
      setDueDayOfMonth(today.getDate());
      setShowRemarks(Boolean(remarks));
    } else {
      setLocalSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, setDueDayOfMonth]);

  if (!isOpen || !selectedBed) return null;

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

  const isBusy = isSubmitting || localSubmitting;
  const hasDueDay =
    dueDayOfMonth !== "" &&
    Number(dueDayOfMonth) >= 1 &&
    Number(dueDayOfMonth) <= 31;

  const bedPathLabel = [
    selectedBedDetails?.buildingName,
    selectedBedDetails?.floorName,
    selectedBedDetails?.roomNumber ? `Room ${selectedBedDetails.roomNumber}` : "",
    formatBedLabel(selectedBed.bedNumber),
  ]
    .filter(Boolean)
    .join(" / ");

  const inputClass =
    "w-full h-9 rounded-lg border border-[#D9DED7] bg-white px-3 text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]";
  const moneyInputClass =
    "w-full h-9 rounded-lg border border-[#D9DED7] bg-white pl-7 pr-3 text-xs font-semibold text-[#17251D] tabular-nums placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none";

  const handleConfirmClick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy || !isFormValid) return;
    setLocalSubmitting(true);
    try {
      await onSubmit(e);
    } finally {
      setLocalSubmitting(false);
    }
  };

  const modalFooter = (
    <div className="w-full flex items-center justify-between gap-3">
      <button
        type="button"
        onClick={onClose}
        disabled={isBusy}
        className="h-9 px-4 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Cancel
      </button>

      <button
        type="button"
        onClick={handleConfirmClick}
        disabled={isBusy || !isFormValid}
        className={`h-9 px-5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 ${
          isFormValid && !isBusy
            ? "bg-[#28513D] hover:bg-[#19382A] text-white cursor-pointer"
            : "bg-slate-200 text-slate-400 cursor-not-allowed"
        }`}
      >
        {isBusy ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Assigning...</span>
          </>
        ) : (
          <span>Assign Bed</span>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Resident"
      subtitle="Select a resident and set rent details."
      icon={UserCheck}
      maxWidth="max-w-xl"
      preventClose={isBusy}
      footer={modalFooter}
    >
      <div className="p-5 space-y-4">
        {/* Selected Bed Location Strip */}
        {bedPathLabel && (
          <div className="px-3 py-2 rounded-lg bg-[#F5F1E8] border border-[#E5E0D5] text-xs font-medium text-[#17251D] truncate">
            {bedPathLabel}
          </div>
        )}

        {/* Error Banner */}
        {formError && (
          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle size={14} className="text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="p-0.5 text-rose-600 hover:text-rose-800 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Section 1: Resident Selection */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-[#17251D] block">
            Resident <span className="text-rose-500">*</span>
          </label>

          {/* Search Input */}
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search by name or mobile number..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              className={`${inputClass} pl-9 pr-8`}
            />
            {userSearchQuery && (
              <button
                type="button"
                onClick={() => setUserSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Compact Clickable Resident Rows */}
          <div className="border border-[#D9DED7] rounded-lg bg-white overflow-hidden">
            <div className="max-h-44 overflow-y-auto divide-y divide-[#EFECE4] custom-scrollbar">
              {filteredUsers.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500 space-y-1.5">
                  <p>
                    No residents found{userSearchQuery ? ` for "${userSearchQuery}"` : ""}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/residents");
                    }}
                    className="text-[#28513D] font-semibold hover:underline cursor-pointer"
                  >
                    Not listed? Add in Resident Directory →
                  </button>
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const fullName = u.profile?.firstName
                    ? `${u.profile.firstName} ${u.profile.lastName || ""}`.trim()
                    : "Resident Profile";
                  const isSelected = String(u._id) === String(selectedUserId);
                  const isAlloc = allocatedUserIdSet.has(String(u._id));

                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => setSelectedUserId(u._id)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? "bg-[#EAF4EF] text-[#17251D]"
                          : "bg-white hover:bg-[#F5F1E8]/60 text-[#17251D]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">
                            {fullName}
                          </span>
                          {isAlloc && (
                            <span className="text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded shrink-0">
                              Assigned
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                          <Phone size={10} className="text-slate-400 shrink-0" />
                          {formatPhoneDisplay(u.mobile)}
                        </span>
                      </div>

                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-[#28513D] text-white flex items-center justify-center shrink-0">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {filteredUsers.length > 0 && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate("/residents");
                }}
                className="text-[11px] font-medium text-slate-500 hover:text-[#28513D] hover:underline cursor-pointer"
              >
                Not listed? Add in Resident Directory →
              </button>
            </div>
          )}
        </div>

        {/* Section 2: Rent & Deposit Details (hidden until a resident is selected) */}
        {selectedUser && (
          <div className="space-y-3 pt-3.5 border-t border-[#E5E0D5]">
            <h3 className="text-xs font-semibold text-[#17251D]">
              Rent &amp; Deposit Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Monthly Rent */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#17251D] block">
                  Monthly Rent <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={1}
                    placeholder="8500"
                    value={rentAmount}
                    onChange={(e) =>
                      setRentAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className={moneyInputClass}
                  />
                </div>
              </div>

              {/* Security Deposit */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#17251D] block">
                  Security Deposit <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder="10000"
                    value={depositAmount}
                    onChange={(e) =>
                      setDepositAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    required
                    className={moneyInputClass}
                  />
                </div>
              </div>

              {/* Monthly Maintenance */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label className="text-xs font-medium text-[#17251D]">
                    Monthly Maintenance
                  </label>
                  <span className="text-[10px] text-slate-400">Optional</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={maintenanceAmount}
                    onChange={(e) =>
                      setMaintenanceAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className={moneyInputClass}
                  />
                </div>
              </div>

              {/* Rent Due Day */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor="rent-due-date-picker"
                    className="text-xs font-medium text-[#17251D]"
                  >
                    Rent Due Day <span className="text-rose-500">*</span>
                  </label>
                  {hasDueDay && (
                    <span className="text-[10px] font-medium text-[#28513D]">
                      {getOrdinalSuffix(Number(dueDayOfMonth))} of month
                    </span>
                  )}
                </div>

                <div
                  onClick={() => {
                    const el = dueDateInputRef.current;
                    if (!el) return;
                    if (typeof el.showPicker === "function") {
                      try {
                        el.showPicker();
                      } catch {
                        el.focus();
                      }
                    } else {
                      el.focus();
                    }
                  }}
                  className="relative flex items-center justify-between w-full h-9 px-3 rounded-lg border border-[#D9DED7] bg-white hover:border-[#28513D]/60 focus-within:ring-2 focus-within:ring-[#28513D]/15 focus-within:border-[#28513D] cursor-pointer"
                >
                  <span className="text-xs font-medium text-[#17251D] tabular-nums">
                    {formatDisplayDdMmYyyy(selectedDueDate)}
                  </span>
                  <Calendar size={14} className="text-[#28513D] shrink-0" />
                  <input
                    ref={dueDateInputRef}
                    id="rent-due-date-picker"
                    type="date"
                    value={selectedDueDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedDueDate(val);
                      if (val) {
                        const dayNum = Number(val.split("-")[2]);
                        if (!Number.isNaN(dayNum) && dayNum >= 1 && dayNum <= 31) {
                          setDueDayOfMonth(dayNum);
                        }
                      } else {
                        setDueDayOfMonth("");
                      }
                    }}
                    required
                    aria-label="Rent Due Day"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Remarks / Notes (collapsed by default) */}
            <div>
              <button
                type="button"
                onClick={() => setShowRemarks((prev) => !prev)}
                className="text-xs font-medium text-slate-600 hover:text-[#17251D] flex items-center gap-1 cursor-pointer"
              >
                <ChevronDown
                  size={13}
                  className={`transition-transform ${showRemarks ? "rotate-180" : ""}`}
                />
                <span>Remarks / Notes</span>
                <span className="text-[10px] text-slate-400">(Optional)</span>
              </button>

              {showRemarks && (
                <input
                  type="text"
                  placeholder="e.g. Keys handed over"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className={`${inputClass} mt-1.5`}
                />
              )}
            </div>

            {/* Single subtle informational note */}
            <p className="text-[11px] text-slate-500 pt-1">
              No payment is collected during assignment. Record payments in Rent &amp; Collections.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};

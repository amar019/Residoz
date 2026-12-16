import React, { useState, useEffect } from "react";
import {
  Edit3,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  Trash2,
  Home,
  MapPin,
  Phone,
  DollarSign,
  FileText,
} from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import type {
  Listing,
  PGType,
  ListingRoomSharingOption,
  UpdateListingDTO,
} from "../../../../types/listing.types";
import { useUpdateListingMutation } from "../../../../Redux/services/residozApi";
import { showToastSuccess, showToastError } from "../../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";
import { getListingMobile } from "./listingUtils";

interface ListingEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
  onSuccess?: () => void;
}

const COMMON_AMENITIES = [
  "High-Speed Wi-Fi",
  "Air Conditioning (AC)",
  "Attached Washroom",
  "Meals / Food Included",
  "24x7 Power Backup",
  "RO Drinking Water",
  "Daily Housekeeping",
  "Washing Machine / Laundry",
  "CCTV Surveillance & Security",
  "Hot Water / Geyser",
  "Refrigerator",
  "Two-Wheeler Parking",
  "Four-Wheeler Parking",
  "Elevator / Lift",
  "Smart TV / Common Lounge",
  "Gym / Fitness Zone",
];

export const ListingEditModal: React.FC<ListingEditModalProps> = ({
  isOpen,
  onClose,
  listing,
  onSuccess,
}) => {
  const [updateListing, { isLoading }] = useUpdateListingMutation();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [pgType, setPgType] = useState<PGType>("CO_ED");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [landmark, setLandmark] = useState("");
  const [startingRent, setStartingRent] = useState<string>("");
  const [minRent, setMinRent] = useState<string>("");
  const [maxRent, setMaxRent] = useState<string>("");
  const [description, setDescription] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [newRule, setNewRule] = useState("");
  const [rules, setRules] = useState<string[]>([]);
  const [sharingOptions, setSharingOptions] = useState<ListingRoomSharingOption[]>([]);

  useEffect(() => {
    if (isOpen && listing) {
      setErrorMsg(null);
      setName(listing.pgName || listing.name || "");
      setOwnerName(listing.ownerName || listing.contact?.ownerName || listing.contact?.name || "");
      setMobile(getListingMobile(listing));
      setEmail(listing.email || listing.contact?.email || "");
      setPgType((listing.pgType as PGType) || "CO_ED");

      setStreet(listing.address?.street || "");
      setCity(listing.city || listing.address?.city || listing.location || "");
      setState(listing.address?.state || "");
      setZipCode(listing.address?.zipCode || "");
      setLandmark(listing.address?.landmark || "");

      const rentVal =
        listing.startingRent ||
        listing.rent ||
        listing.minRent ||
        listing.rentRange?.min;
      setStartingRent(rentVal ? String(rentVal) : "");
      setMinRent(listing.minRent || listing.rentRange?.min ? String(listing.minRent || listing.rentRange?.min) : "");
      setMaxRent(listing.maxRent || listing.rentRange?.max ? String(listing.maxRent || listing.rentRange?.max) : "");

      setDescription(listing.description || "");
      setAmenities(listing.amenities || []);
      setRules(listing.rules || []);

      const opts = listing.roomSharingOptions || listing.sharingOptions || [];
      if (opts.length > 0) {
        setSharingOptions(opts);
      } else {
        // default placeholder sharing options
        setSharingOptions([
          { sharingType: "SINGLE", rent: rentVal || 12000 },
          { sharingType: "DOUBLE", rent: rentVal ? Math.round(rentVal * 0.75) : 8000 },
          { sharingType: "TRIPLE", rent: rentVal ? Math.round(rentVal * 0.55) : 6000 },
        ]);
      }
    }
  }, [isOpen, listing]);

  if (!listing) return null;

  const listingId = listing._id || listing.id || "";

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleAddRule = () => {
    if (newRule.trim() && !rules.includes(newRule.trim())) {
      setRules([...rules, newRule.trim()]);
      setNewRule("");
    }
  };

  const handleRemoveRule = (index: number) => {
    setRules(rules.filter((_, i) => i !== index));
  };

  const handleSharingChange = (
    index: number,
    field: keyof ListingRoomSharingOption,
    value: string | number
  ) => {
    const updated = [...sharingOptions];
    updated[index] = { ...updated[index], [field]: value };
    setSharingOptions(updated);
  };

  const handleAddSharingOption = () => {
    setSharingOptions([
      ...sharingOptions,
      { sharingType: "FOUR", rent: 5000 },
    ]);
  };

  const handleRemoveSharingOption = (index: number) => {
    setSharingOptions(sharingOptions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("PG Name is required");
      return;
    }
    if (!mobile.trim()) {
      setErrorMsg("Owner mobile number is required");
      return;
    }

    setErrorMsg(null);

    const payload: UpdateListingDTO = {
      name: name.trim(),
      pgName: name.trim(),
      ownerName: ownerName.trim(),
      contactMobile: mobile.trim(),
      mobile: mobile.trim(),
      mobileNumber: mobile.trim(),
      email: email.trim() || undefined,
      pgType,
      city: city.trim(),
      address: {
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        zipCode: zipCode.trim(),
        landmark: landmark.trim(),
      },
      startingRent: startingRent ? Number(startingRent) : undefined,
      minRent: minRent ? Number(minRent) : startingRent ? Number(startingRent) : undefined,
      maxRent: maxRent ? Number(maxRent) : undefined,
      roomSharingOptions: sharingOptions.map((opt) => ({
        ...opt,
        rent: Number(opt.rent) || 0,
        deposit: opt.deposit ? Number(opt.deposit) : undefined,
      })),
      amenities,
      rules,
      description: description.trim(),
    };

    try {
      const res = await updateListing({
        listingId,
        payload,
      }).unwrap();

      if (res.success || res) {
        showToastSuccess("Listing Updated", `Changes to "${name}" saved successfully.`);
        onSuccess?.();
        onClose();
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update listing");
      setErrorMsg(msg);
      showToastError("Update Failed", msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-2xl"
      title={
        <div className="flex items-center gap-2.5 text-[#17251D]">
          <div className="w-8 h-8 rounded-xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center border border-[#28513D]/20 shrink-0">
            <Edit3 size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#17251D]">Edit Public PG Listing</h3>
            <p className="text-xs text-slate-500 font-normal">
              Modify submission parameters before or after platform approval
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 font-sans text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
            <span className="text-xs leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Section 1: Property Identity */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#28513D] uppercase tracking-wide">
            <Home size={14} />
            <span>Property Basic Information</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                PG Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zolo Starlight Luxury PG"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                PG Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={pgType}
                onChange={(e) => setPgType(e.target.value as PGType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-medium"
              >
                <option value="BOYS">Boys PG</option>
                <option value="GIRLS">Girls PG</option>
                <option value="CO_ED">Co-ed PG</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Owner Contact */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#28513D] uppercase tracking-wide">
            <Phone size={14} />
            <span>Owner & Contact Details</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Owner / Manager Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 9876543210"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. owner@gmail.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Location */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#28513D] uppercase tracking-wide">
            <MapPin size={14} />
            <span>Address & Location</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Street Address / Building
              </label>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="e.g. #42, 1st Cross, Koramangala 4th Block"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                City <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-medium"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">State</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Karnataka"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">Pin Code</label>
              <input
                type="text"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="e.g. 560034"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Landmark / Area
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Near Sony World Signal"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Pricing & Sharing */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#28513D] uppercase tracking-wide">
            <DollarSign size={14} />
            <span>Pricing & Room Sharing Options</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Starting Rent (₹/mo)
              </label>
              <input
                type="number"
                value={startingRent}
                onChange={(e) => setStartingRent(e.target.value)}
                placeholder="e.g. 7500"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Min Rent (₹/mo)
              </label>
              <input
                type="number"
                value={minRent}
                onChange={(e) => setMinRent(e.target.value)}
                placeholder="e.g. 6000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-slate-700">
                Max Rent (₹/mo)
              </label>
              <input
                type="number"
                value={maxRent}
                onChange={(e) => setMaxRent(e.target.value)}
                placeholder="e.g. 15000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white font-mono"
              />
            </div>
          </div>

          {/* Sharing options array */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-600">
                Room Sharing Types & Rates
              </span>
              <button
                type="button"
                onClick={handleAddSharingOption}
                className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] hover:bg-[#F5F1E8] flex items-center gap-1 cursor-pointer"
              >
                <Plus size={11} />
                <span>Add Sharing Tier</span>
              </button>
            </div>

            <div className="space-y-2">
              {sharingOptions.map((opt, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <select
                    value={opt.sharingType}
                    onChange={(e) => handleSharingChange(idx, "sharingType", e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#17251D]"
                  >
                    <option value="SINGLE">Single Room</option>
                    <option value="DOUBLE">Double Sharing</option>
                    <option value="TRIPLE">Triple Sharing</option>
                    <option value="FOUR">Four Sharing</option>
                    <option value="OTHER">Other</option>
                  </select>

                  <div className="flex items-center gap-1 flex-1">
                    <span className="text-[11px] text-slate-500 font-mono">₹</span>
                    <input
                      type="number"
                      value={opt.rent}
                      onChange={(e) =>
                        handleSharingChange(idx, "rent", Number(e.target.value))
                      }
                      placeholder="Rent/mo"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveSharingOption(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 5: Amenities */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
            Available Amenities ({amenities.length} selected)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_AMENITIES.map((item) => {
              const isSelected = amenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#28513D] text-white font-bold shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 6: Rules & Description */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs font-bold text-[#28513D] uppercase tracking-wide">
            <FileText size={14} />
            <span>Description & Rules</span>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700">
              PG Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the property, nearby landmarks, facilities, food timings..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-700">
              PG Rules & Policies
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                placeholder="e.g. Gate closes at 10:30 PM"
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 text-xs bg-white"
              />
              <button
                type="button"
                onClick={handleAddRule}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Add Rule
              </button>
            </div>

            {rules.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {rules.map((rule, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#F5F1E8] border border-[#D9DED7] text-[11px] text-slate-700"
                  >
                    <span>{rule}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(idx)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>Save Listing Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};


import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Upload,
  Plus,
  Building2,
  MapPin,
  Phone,
  ShieldAlert,
  Check,
  AlertCircle,
  Copy,
  Share2,
  Sparkles,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import type { CreatePropertyDTO, PGType, Property } from "../../../types/property.types";
import { showToastError, showToastSuccess } from "../../../lib/sweetalert";
import {
  getPropertyCode,
  buildResidentInviteText,
  buildWhatsAppShareUrl,
  formatPropertyAddress,
} from "../propertyUtils";
import { Modal } from "../../../components/common/Modal";

interface CreatePropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePropertyDTO) => Promise<Property | null>;
  isSubmitting: boolean;
}

const COMMON_AMENITIES = [
  "WiFi",
  "AC",
  "Laundry",
  "3 Times Food",
  "CCTV",
  "Geyser",
  "Power Backup",
  "Gym",
  "Housekeeping",
  "RO Water",
  "Attached Washroom",
  "Refrigerator",
];

const COMMON_RULES = [
  "No Smoking",
  "Gate closes at 10 PM",
  "No Visitors after 9 PM",
  "No Alcohol",
  "Keep Common Areas Clean",
  "Quiet Hours 11 PM - 6 AM",
];

export const CreatePropertyModal: React.FC<CreatePropertyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [name, setName] = useState("");
  const [pgType, setPgType] = useState<PGType>("BOYS");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState("");

  const [selectedRules, setSelectedRules] = useState<string[]>([]);
  const [customRule, setCustomRule] = useState("");

  // Direct File Upload State (up to 10 files, max 5MB each)
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);

  // Cloudinary / URL inputs
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [customPhotoUrl, setCustomPhotoUrl] = useState("");

  const [validationError, setValidationError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    pgType?: string;
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    phone?: string;
    email?: string;
  }>({});

  // Success view state for newly created property with auto-generated code
  const [createdProperty, setCreatedProperty] = useState<Property | null>(null);
  const [hasCopiedCode, setHasCopiedCode] = useState<boolean>(false);
  const [hasCopiedInvite, setHasCopiedInvite] = useState<boolean>(false);

  const handleResetAndClose = () => {
    setCreatedProperty(null);
    setName("");
    setPgType("BOYS");
    setStreet("");
    setCity("");
    setState("");
    setZipCode("");
    setPhone("");
    setEmail("");
    setSelectedAmenities([]);
    setCustomAmenity("");
    setSelectedRules([]);
    setCustomRule("");
    setFiles([]);
    setFilePreviews([]);
    setPhotoUrls([]);
    setCustomPhotoUrl("");
    setValidationError(null);
    setFormErrors({});
    setHasCopiedCode(false);
    setHasCopiedInvite(false);
    onClose();
  };

  const handleCopyCode = (code: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setHasCopiedCode(true);
    showToastSuccess(`Property code "${code}" copied!`);
    setTimeout(() => setHasCopiedCode(false), 2500);
  };

  const handleCopyInvite = (propertyName: string, code: string) => {
    if (!code) return;
    const invite = buildResidentInviteText(propertyName, code);
    navigator.clipboard.writeText(invite);
    setHasCopiedInvite(true);
    showToastSuccess("Resident invite message copied to clipboard!");
    setTimeout(() => setHasCopiedInvite(false), 2500);
  };

  if (!isOpen) return null;

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    setValidationError(null);

    const newFiles: File[] = [];
    const newPreviews: string[] = [];

    const totalAllowed = 10 - files.length;
    if (totalAllowed <= 0) {
      const msg = "Maximum 10 photo files allowed per request.";
      setValidationError(msg);
      showToastError(msg);
      return;
    }

    const filesToProcess = Array.from(selectedFiles).slice(0, totalAllowed);

    for (const file of filesToProcess) {
      // 5MB limit check (5 * 1024 * 1024 bytes)
      if (file.size > 5 * 1024 * 1024) {
        const msg = `"${file.name}" exceeds maximum allowed file size of 5MB.`;
        setValidationError(msg);
        showToastError(msg);
        continue;
      }
      if (!file.type.startsWith("image/")) {
        const msg = `"${file.name}" is not a supported image file.`;
        setValidationError(msg);
        showToastError(msg);
        continue;
      }

      newFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    if (newFiles.length > 0) {
      setFiles((prev) => [...prev, ...newFiles]);
      setFilePreviews((prev) => [...prev, ...newPreviews]);
      showToastSuccess(`Attached ${newFiles.length} photo(s) for upload`);
    }
  };

  const handleRemoveFile = (index: number) => {
    // Revoke object URL
    URL.revokeObjectURL(filePreviews[index]);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustomPhotoUrl = () => {
    if (!customPhotoUrl.trim()) return;
    if (!customPhotoUrl.startsWith("http://") && !customPhotoUrl.startsWith("https://")) {
      const msg = "Please enter a valid image URL (http/https)";
      setValidationError(msg);
      showToastError(msg);
      return;
    }
    setPhotoUrls((prev) => [...prev, customPhotoUrl.trim()]);
    setCustomPhotoUrl("");
    setValidationError(null);
    showToastSuccess("Photo URL attached");
  };

  const handleRemovePhotoUrl = (index: number) => {
    setPhotoUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const handleAddCustomAmenity = () => {
    if (customAmenity.trim() && !selectedAmenities.includes(customAmenity.trim())) {
      setSelectedAmenities((prev) => [...prev, customAmenity.trim()]);
      setCustomAmenity("");
    }
  };

  const toggleRule = (rule: string) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule],
    );
  };

  const handleAddCustomRule = () => {
    if (customRule.trim() && !selectedRules.includes(customRule.trim())) {
      setSelectedRules((prev) => [...prev, customRule.trim()]);
      setCustomRule("");
    }
  };

  const validateForm = (): boolean => {
    const errors: {
      name?: string;
      pgType?: string;
      street?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      phone?: string;
      email?: string;
    } = {};

    // 1. Property Name (Required)
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = "Property name is required.";
    }

    // 2. PG Type (Required)
    if (!pgType || !["BOYS", "GIRLS", "CO_ED"].includes(pgType)) {
      errors.pgType = "Please select a PG type.";
    }

    // 3. City (Required)
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      errors.city = "City is required.";
    }

    // 4. State (Required - confirmed by backend validation)
    const trimmedState = state.trim();
    if (!trimmedState) {
      errors.state = "State is required.";
    }

    // 5. Contact Phone (Required & Exactly 10-digit mobile number)
    let digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
      digitsOnly = digitsOnly.slice(2);
    } else if (digitsOnly.length === 11 && digitsOnly.startsWith("0")) {
      digitsOnly = digitsOnly.slice(1);
    }

    if (!digitsOnly) {
      errors.phone = "Contact mobile number is required.";
    } else if (digitsOnly.length !== 10) {
      errors.phone = `Mobile number must be exactly 10 digits (currently ${digitsOnly.length}).`;
    } else if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      errors.phone = "Mobile number must be a valid 10-digit number starting with 6, 7, 8, or 9.";
    }

    // 6. Contact Email (Optional, validate format if provided)
    const trimmedEmail = email.trim();
    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errors.email = "Please enter a valid email address.";
      }
    }

    // 7. Zip / PIN Code (Optional, validate 6-digit format if provided)
    const trimmedZip = zipCode.trim();
    if (trimmedZip) {
      const pinRegex = /^[1-9][0-9]{5}$/;
      const generalPin = /^\d{4,10}$/;
      if (!pinRegex.test(trimmedZip) && !generalPin.test(trimmedZip)) {
        errors.zipCode = "Please enter a valid 6-digit PIN code.";
      }
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      setValidationError(firstError || "Please fill in all required fields marked in red.");
      return false;
    }

    setValidationError(null);
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const payload: CreatePropertyDTO = {
      name: name.trim(),
      pgType,
      address: {
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        zipCode: zipCode.trim(),
      },
      contact: {
        phone: phone.replace(/\D/g, "").slice(0, 10),
        email: email.trim() || undefined,
      },
      photos: photoUrls,
      amenities: selectedAmenities,
      rules: selectedRules,
      files: files.length > 0 ? files : undefined,
    };

    try {
      const result = await onSubmit(payload);
      if (result) {
        // Clean up object URLs
        filePreviews.forEach((url) => URL.revokeObjectURL(url));
        setCreatedProperty(result);
      }
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mappedErrors: typeof formErrors = {};
        for (const [fieldKey, msg] of Object.entries(err.fieldErrors as Record<string, string>)) {
          if (fieldKey === "name") mappedErrors.name = msg;
          else if (fieldKey === "pgType") mappedErrors.pgType = msg;
          else if (fieldKey === "address.city" || fieldKey === "city") mappedErrors.city = msg;
          else if (fieldKey === "address.state" || fieldKey === "state") mappedErrors.state = msg;
          else if (fieldKey === "address.street" || fieldKey === "street") mappedErrors.street = msg;
          else if (fieldKey === "address.zipCode" || fieldKey === "zipCode") mappedErrors.zipCode = msg;
          else if (fieldKey === "contact.phone" || fieldKey === "phone") mappedErrors.phone = msg;
          else if (fieldKey === "contact.email" || fieldKey === "email") mappedErrors.email = msg;
        }
        setFormErrors((prev) => ({ ...prev, ...mappedErrors }));
        const firstBackendError = Object.values(mappedErrors)[0];
        setValidationError(firstBackendError || err.message || "Please fix the highlighted fields.");
      } else if (err?.message) {
        setValidationError(err.message);
      }
    }
  };

  // If a property was successfully created, render the prominent Success Screen with auto-generated code
  if (createdProperty) {
    const propCode = getPropertyCode(createdProperty);
    const formattedAddress = formatPropertyAddress(createdProperty.address);

    return (
      <Modal
        isOpen={isOpen}
        onClose={handleResetAndClose}
        title="Property Created Successfully!"
        subtitle="Auto-generated Property Code is ready to share"
        icon={Sparkles}
        maxWidth="max-w-xl"
      >
        <div className="p-6 space-y-5">
            {/* Property Summary Pill */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-[#111827] truncate">
                    {createdProperty.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] shrink-0">
                    {createdProperty.pgType === "CO_ED" ? "Co-Ed" : `${createdProperty.pgType} Hostel`}
                  </span>
                </div>
                {formattedAddress && (
                  <p className="text-xs text-slate-500 mt-0.5 truncate flex items-center gap-1">
                    <MapPin size={12} className="text-[#285F49] shrink-0" />
                    <span>{formattedAddress}</span>
                  </p>
                )}
              </div>
              <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 size={18} />
              </span>
            </div>

            {/* Auto-Generated Property Code Container */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FAF7F2] to-[#F7EEE5]/60 border-2 border-[#285F49]/25 text-center space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#285F49]/10 text-[#285F49] text-[10px] font-bold uppercase tracking-wider">
                <Sparkles size={11} /> Auto-Generated Unique Code
              </span>

              <div className="flex items-center justify-center gap-2 pt-1">
                <div className="px-6 py-2.5 rounded-2xl bg-white border border-[#E8E0D8] shadow-xs select-all">
                  <span className="font-mono text-3xl font-black text-[#285F49] tracking-widest">
                    {propCode || "N/A"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(propCode)}
                  className="h-12 px-4 rounded-2xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#285F49]/20 transition cursor-pointer"
                  title="Copy Code"
                >
                  {hasCopiedCode ? <Check size={16} /> : <Copy size={16} />}
                  <span>{hasCopiedCode ? "Copied!" : "Copy Code"}</span>
                </button>
              </div>

              <p className="text-xs text-slate-600 max-w-sm mx-auto">
                Guaranteed unique and immutable code generated by the backend. Share this code with incoming residents to allow them to register directly for this property.
              </p>
            </div>

            {/* Sharing Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={buildWhatsAppShareUrl(createdProperty.name, propCode)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-11 px-4 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition"
              >
                <Share2 size={15} />
                <span>Share via WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => handleCopyInvite(createdProperty.name, propCode)}
                className="flex-1 h-11 px-4 rounded-xl bg-white hover:bg-[#FAF7F2] text-[#285F49] border border-[#E8E0D8] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {hasCopiedInvite ? <Check size={15} /> : <Copy size={15} />}
                <span>{hasCopiedInvite ? "Invite Copied!" : "Copy Full Invite"}</span>
              </button>
            </div>

            {/* Educational Info Box */}
            <div className="p-3.5 rounded-2xl bg-[#F7EEE5]/70 border border-[#E8E0D8] text-xs text-slate-700 space-y-1">
              <p className="font-bold text-[#111827] flex items-center gap-1.5">
                <Building2 size={14} className="text-[#285F49]" /> Resident Registration Flow
              </p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                When prospective residents enter <strong>{propCode}</strong> on the Residoz registration screen, they will see <strong>{createdProperty.name}</strong> confirmed immediately, linking their profile directly to this building.
              </p>
            </div>

            {/* Footer Navigation */}
            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E8E0D8]">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-5 py-2.5 rounded-xl border border-[#E8E0D8] hover:bg-[#FAF7F2] text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = createdProperty._id;
                  handleResetAndClose();
                  navigate(`/properties/${id}`);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#285F49]/20 transition cursor-pointer"
              >
                <span>View Property Details</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleResetAndClose}
      title="Add New PG Property"
      subtitle="Onboard a new hostel branch with contact details, amenities, and photo gallery"
      icon={Building2}
      maxWidth="max-w-3xl"
      preventClose={isSubmitting}
    >
      <form noValidate onSubmit={handleSubmit} className="p-6 space-y-6">
          {validationError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Section 1: Basic Information */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#285F49]" />
              Basic Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Property Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sunshine PG Boys Hostel"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }}
                  className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                    formErrors.name
                      ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                      : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                  }`}
                />
                {formErrors.name && (
                  <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0 text-rose-500" />
                    <span>{formErrors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  PG Type <span className="text-rose-500">*</span>
                </label>
                <div
                  className={`grid grid-cols-3 gap-2 p-0.5 rounded-xl transition ${
                    formErrors.pgType ? "ring-2 ring-rose-100 border border-rose-300 rounded-xl" : ""
                  }`}
                >
                  {(["BOYS", "GIRLS", "CO_ED"] as PGType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setPgType(type);
                        if (formErrors.pgType) setFormErrors((prev) => ({ ...prev, pgType: undefined }));
                      }}
                      className={`h-10 rounded-xl text-xs font-bold transition flex items-center justify-center border cursor-pointer ${
                        pgType === type
                          ? "bg-[#285F49] border-[#285F49] text-white shadow-2xs"
                          : "bg-white border-[#E8E0D8] text-slate-600 hover:bg-[#FAF7F2]"
                      }`}
                    >
                      {type === "BOYS" ? "Boys" : type === "GIRLS" ? "Girls" : "Co-Ed"}
                    </button>
                  ))}
                </div>
                {formErrors.pgType && (
                  <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0 text-rose-500" />
                    <span>{formErrors.pgType}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Address */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <MapPin size={14} className="text-[#285F49]" />
              Address Details
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. 100 Feet Rd, Koramangala 4th Block"
                  value={street}
                  onChange={(e) => {
                    setStreet(e.target.value);
                    if (formErrors.street) setFormErrors((prev) => ({ ...prev, street: undefined }));
                  }}
                  className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                    formErrors.street
                      ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                      : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                  }`}
                />
                {formErrors.street && (
                  <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0 text-rose-500" />
                    <span>{formErrors.street}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (formErrors.city) setFormErrors((prev) => ({ ...prev, city: undefined }));
                    }}
                    className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                      formErrors.city
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                    }`}
                  />
                  {formErrors.city && (
                    <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                      <AlertCircle size={11} className="shrink-0 text-rose-500" />
                      <span>{formErrors.city}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Karnataka"
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      if (formErrors.state) setFormErrors((prev) => ({ ...prev, state: undefined }));
                    }}
                    className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                      formErrors.state
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                    }`}
                  />
                  {formErrors.state && (
                    <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                      <AlertCircle size={11} className="shrink-0 text-rose-500" />
                      <span>{formErrors.state}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Zip / PIN Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 560034"
                    value={zipCode}
                    onChange={(e) => {
                      setZipCode(e.target.value);
                      if (formErrors.zipCode) setFormErrors((prev) => ({ ...prev, zipCode: undefined }));
                    }}
                    className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                      formErrors.zipCode
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                    }`}
                  />
                  {formErrors.zipCode && (
                    <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                      <AlertCircle size={11} className="shrink-0 text-rose-500" />
                      <span>{formErrors.zipCode}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Contact */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <Phone size={14} className="text-[#285F49]" />
              Contact Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Contact Mobile (10 Digits) <span className="text-rose-500">*</span>
                  </label>
                  <span className={`text-[10px] font-mono ${phone.length === 10 ? "text-emerald-600 font-bold" : "text-slate-400"}`}>
                    {phone.length}/10 digits
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none select-none text-slate-400 text-xs font-semibold border-r border-[#E8E0D8] pr-2">
                    <Phone size={12} className="text-slate-400" />
                    <span>+91</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={10}
                    placeholder="9876543210"
                    value={phone}
                    onKeyDown={(e) => {
                      // Block any non-numeric key press
                      if (
                        !/[0-9]/.test(e.key) &&
                        !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter"].includes(e.key) &&
                        !(e.ctrlKey || e.metaKey)
                      ) {
                        e.preventDefault();
                      }
                    }}
                    onPaste={(e) => {
                      e.preventDefault();
                      const pasted = e.clipboardData.getData("text") || "";
                      let digits = pasted.replace(/\D/g, "");
                      if (digits.length === 12 && digits.startsWith("91")) {
                        digits = digits.slice(2);
                      } else if (digits.length === 11 && digits.startsWith("0")) {
                        digits = digits.slice(1);
                      }
                      setPhone(digits.slice(0, 10));
                      if (formErrors.phone) setFormErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    onChange={(e) => {
                      let raw = e.target.value.replace(/\D/g, "");
                      if (raw.length === 12 && raw.startsWith("91")) {
                        raw = raw.slice(2);
                      } else if (raw.length === 11 && raw.startsWith("0")) {
                        raw = raw.slice(1);
                      }
                      const onlyDigits = raw.slice(0, 10);
                      setPhone(onlyDigits);
                      if (formErrors.phone) setFormErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    className={`w-full h-10 pl-16 pr-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                      formErrors.phone
                        ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                        : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                    }`}
                  />
                </div>
                {formErrors.phone && (
                  <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0 text-rose-500" />
                    <span>{formErrors.phone}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  placeholder="e.g. sunshine@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formErrors.email) setFormErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className={`w-full h-10 px-3.5 rounded-xl border bg-white text-xs text-[#111827] focus:outline-none transition ${
                    formErrors.email
                      ? "border-rose-400 ring-2 ring-rose-100 focus:border-rose-500"
                      : "border-[#E8E0D8] focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                  }`}
                />
                {formErrors.email && (
                  <p className="text-[10.5px] font-medium text-rose-600 flex items-center gap-1 mt-1 animate-in fade-in">
                    <AlertCircle size={11} className="shrink-0 text-rose-500" />
                    <span>{formErrors.email}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Photo File Upload (Multipart Form Data up to 10 files, 5MB each) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
                <Upload size={14} className="text-[#285F49]" />
                Property Photos (Direct Upload or Cloudinary)
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Max 10 files, up to 5MB each
              </span>
            </div>

            {/* Drag & Drop File Upload Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileSelect(e.dataTransfer.files);
              }}
              className="p-6 border-2 border-dashed border-[#E8E0D8] hover:border-[#285F49] rounded-2xl bg-[#FAF7F2] hover:bg-[#F7EEE5]/50 transition-all cursor-pointer text-center group"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files)}
              />
              <div className="w-12 h-12 rounded-2xl bg-[#F0D8C0]/50 border border-[#E8E0D8] text-[#285F49] flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <Upload size={22} />
              </div>
              <p className="text-xs font-bold text-[#111827]">
                Click or drag & drop property photos here
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                PNG, JPG, WEBP • Max 10 photos • Automatically uploaded via multipart/form-data
              </p>
            </div>

            {/* Direct Files Previews Grid */}
            {files.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-600 block">
                  Selected Files for Upload ({files.length}/10):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl border border-[#E8E0D8] bg-white overflow-hidden shadow-2xs group"
                    >
                      <img
                        src={filePreviews[idx]}
                        alt={file.name}
                        className="w-full h-20 object-cover"
                      />
                      <div className="p-1.5 bg-white text-[10px] text-slate-500 truncate">
                        <p className="font-medium text-[#111827] truncate">{file.name}</p>
                        <p className="text-[9px]">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(idx)}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
                        title="Remove photo"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* External URL Entry (Cloudinary, etc.) */}
            <div className="pt-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Or attach existing Cloudinary / Hosted Image URLs:
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://res.cloudinary.com/.../photo.webp"
                  value={customPhotoUrl}
                  onChange={(e) => setCustomPhotoUrl(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
                />
                <button
                  type="button"
                  onClick={handleAddCustomPhotoUrl}
                  className="px-3.5 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus size={14} /> Add URL
                </button>
              </div>

              {photoUrls.length > 0 && (
                <div className="mt-2 space-y-1">
                  {photoUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#FAF7F2] border border-[#E8E0D8] text-xs text-slate-600 font-mono text-[11px]"
                    >
                      <span className="truncate flex-1">{url}</span>
                      <button
                        type="button"
                        onClick={() => handleRemovePhotoUrl(idx)}
                        className="text-slate-400 hover:text-rose-600 transition p-0.5 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 5: Amenities */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <Check size={14} className="text-[#285F49]" />
              Amenities
            </h3>

            <div className="flex flex-wrap gap-2">
              {COMMON_AMENITIES.map((amenity) => {
                const isSelected = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? "bg-[#285F49] text-white border-[#285F49] shadow-2xs"
                        : "bg-white text-slate-600 border-[#E8E0D8] hover:border-slate-300"
                    }`}
                  >
                    {isSelected && <Check size={13} />}
                    {amenity}
                  </button>
                );
              })}
            </div>

            {/* Custom Amenity Adder */}
            <div className="flex gap-2 max-w-sm pt-1">
              <input
                type="text"
                placeholder="Add other amenity..."
                value={customAmenity}
                onChange={(e) => setCustomAmenity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomAmenity();
                  }
                }}
                className="flex-1 h-8 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
              />
              <button
                type="button"
                onClick={handleAddCustomAmenity}
                className="px-3 h-8 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Section 6: House Rules */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert size={14} className="text-[#285F49]" />
              House Rules
            </h3>

            <div className="flex flex-wrap gap-2">
              {COMMON_RULES.map((rule) => {
                const isSelected = selectedRules.includes(rule);
                return (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => toggleRule(rule)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? "bg-[#111827] text-white border-[#111827] shadow-2xs"
                        : "bg-white text-slate-600 border-[#E8E0D8] hover:border-slate-300"
                    }`}
                  >
                    {isSelected && <Check size={13} />}
                    {rule}
                  </button>
                );
              })}
            </div>

            {/* Custom Rule Adder */}
            <div className="flex gap-2 max-w-sm pt-1">
              <input
                type="text"
                placeholder="Add custom rule..."
                value={customRule}
                onChange={(e) => setCustomRule(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomRule();
                  }
                }}
                className="flex-1 h-8 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/15"
              />
              <button
                type="button"
                onClick={handleAddCustomRule}
                className="px-3 h-8 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-[#E8E0D8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleResetAndClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#E8E0D8] text-slate-600 hover:bg-[#FAF7F2] text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#285F49]/20 transition flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Uploading & Saving...</span>
                </>
              ) : (
                <>
                  <Building2 size={15} />
                  <span>Create Property</span>
                </>
              )}
            </button>
          </div>
        </form>
    </Modal>
  );
};

export default CreatePropertyModal;

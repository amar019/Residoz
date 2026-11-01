import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  Mail,
  ShieldAlert,
  Check,
  AlertCircle,
  Upload,
  Plus,
  Trash2,
  Undo2,
  X,
  Save,
  Copy,
  Share2,
  Sparkles,
} from "lucide-react";
import type {
  Property,
  UpdatePropertyDTO,
  PGType,
} from "../../../types/property.types";
import { getPropertyByIdAPI, updatePropertyAPI } from "../propertyAPI";
import {
  sanitizeStringList,
  getPropertyCode,
  buildWhatsAppShareUrl,
} from "../propertyUtils";
import {
  showToastError,
  showToastSuccess,
  showToastInfo,
} from "../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";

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

export const EditPropertyPage: React.FC = () => {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Loading & Property Data state
  const [property, setProperty] = useState<Property | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Form Fields State
  const [name, setName] = useState<string>("");
  const [pgType, setPgType] = useState<PGType>("BOYS");
  const [street, setStreet] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [state, setState] = useState<string>("");
  const [zipCode, setZipCode] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState<string>("");

  const [selectedRules, setSelectedRules] = useState<string[]>([]);
  const [customRule, setCustomRule] = useState<string>("");

  // Existing Photos & Marked Removals
  const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);

  // Newly Added Binary Files
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newFilePreviews, setNewFilePreviews] = useState<string[]>([]);

  // Newly Added Image / Cloudinary URLs
  const [addedPhotoUrls, setAddedPhotoUrls] = useState<string[]>([]);
  const [customUrl, setCustomUrl] = useState<string>("");

  // Fetch existing property details on mount
  const fetchProperty = useCallback(async () => {
    if (!propertyId) {
      setLoadError("No Property ID was provided in the URL.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    try {
      const res = await getPropertyByIdAPI(propertyId);
      if (res.success && res.data) {
        const prop = res.data;
        setProperty(prop);
        setName(prop.name || "");
        setPgType(prop.pgType || "BOYS");
        setStreet(prop.address?.street || "");
        setCity(prop.address?.city || "");
        setState(prop.address?.state || "");
        setZipCode(prop.address?.zipCode || "");
        setPhone(prop.contact?.phone || "");
        setEmail(prop.contact?.email || "");
        setSelectedAmenities(sanitizeStringList(prop.amenities || []));
        setSelectedRules(sanitizeStringList(prop.rules || []));
      } else {
        setLoadError(res.message || "Failed to load property details.");
      }
    } catch (err: any) {
      console.error("Error fetching property for edit:", err);
      setLoadError(
        err?.response?.data?.message ||
          err?.message ||
          "An error occurred while fetching property information.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [propertyId]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      await fetchProperty();
      if (!isMounted) return;
    })();
    return () => {
      isMounted = false;
    };
  }, [fetchProperty]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      newFilePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFilePreviews]);

  // Toggle Cloudinary photo removal
  const toggleRemoveExistingPhoto = (url: string) => {
    setRemovedPhotos((prev) => {
      const willRemove = !prev.includes(url);
      if (willRemove) {
        showToastInfo("Photo marked for removal from Cloudinary upon save");
        return [...prev, url];
      } else {
        showToastSuccess("Photo restored to keep list");
        return prev.filter((u) => u !== url);
      }
    });
  };

  // Handle binary file selection
  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    setValidationError(null);

    const filesToProcess = Array.from(selectedFiles);
    const validFiles: File[] = [];
    const validPreviews: string[] = [];

    const existingCount = (property?.photos?.length || 0) - removedPhotos.length;
    const currentNewCount = newFiles.length + addedPhotoUrls.length;
    const remainingSlots = 15 - (existingCount + currentNewCount);

    if (remainingSlots <= 0) {
      const msg = "Maximum photo limit reached (15 photos max).";
      setValidationError(msg);
      showToastError(msg);
      return;
    }

    const limitedFiles = filesToProcess.slice(0, remainingSlots);

    for (const file of limitedFiles) {
      if (file.size > 5 * 1024 * 1024) {
        const msg = `"${file.name}" exceeds maximum allowed file size of 5MB.`;
        setValidationError(msg);
        showToastError(msg);
        continue;
      }
      if (!file.type.startsWith("image/")) {
        const msg = `"${file.name}" is not a valid image file.`;
        setValidationError(msg);
        showToastError(msg);
        continue;
      }
      validFiles.push(file);
      validPreviews.push(URL.createObjectURL(file));
    }

    if (validFiles.length > 0) {
      setNewFiles((prev) => [...prev, ...validFiles]);
      setNewFilePreviews((prev) => [...prev, ...validPreviews]);
      showToastSuccess(`Attached ${validFiles.length} photo(s) for upload`);
    }
  };

  // Remove newly selected binary file
  const handleRemoveNewFile = (index: number) => {
    URL.revokeObjectURL(newFilePreviews[index]);
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Add custom photo URL
  const handleAddCustomUrl = () => {
    if (!customUrl.trim()) return;
    if (!customUrl.startsWith("http://") && !customUrl.startsWith("https://")) {
      const msg = "Please enter a valid image URL starting with http:// or https://";
      setValidationError(msg);
      showToastError(msg);
      return;
    }
    setAddedPhotoUrls((prev) => [...prev, customUrl.trim()]);
    setCustomUrl("");
    setValidationError(null);
    showToastSuccess("Photo URL added to upload queue");
  };

  // Remove added photo URL
  const handleRemoveAddedUrl = (index: number) => {
    setAddedPhotoUrls((prev) => prev.filter((_, i) => i !== index));
  };

  // Amenities toggle & custom add
  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const handleAddCustomAmenity = () => {
    const trimmed = customAmenity.trim();
    if (trimmed && !selectedAmenities.includes(trimmed)) {
      setSelectedAmenities((prev) => [...prev, trimmed]);
      setCustomAmenity("");
    }
  };

  // Rules toggle & custom add
  const toggleRule = (rule: string) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule],
    );
  };

  const handleAddCustomRule = () => {
    const trimmed = customRule.trim();
    if (trimmed && !selectedRules.includes(trimmed)) {
      setSelectedRules((prev) => [...prev, trimmed]);
      setCustomRule("");
    }
  };

  // Handle Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!propertyId) return;

    if (!name.trim()) {
      setValidationError("Property Name is required.");
      showToastError("Please provide a property name.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const digitsPhone = phone.replace(/\D/g, "").slice(0, 10);
    if (phone.trim() && digitsPhone.length !== 10) {
      const msg = `Contact mobile number must be exactly 10 digits (currently ${digitsPhone.length}).`;
      setValidationError(msg);
      showToastError(msg);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        const msg = "Please enter a valid email address (e.g. name@example.com).";
        setValidationError(msg);
        showToastError(msg);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const payload: UpdatePropertyDTO = {
        name: name.trim(),
        pgType,
        address: {
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          zipCode: zipCode.trim(),
        },
        contact: {
          phone: digitsPhone || undefined,
          email: trimmedEmail || undefined,
        },
        amenities: selectedAmenities,
        rules: selectedRules,
        removePhotos: removedPhotos.length > 0 ? removedPhotos : undefined,
        addPhotos: addedPhotoUrls.length > 0 ? addedPhotoUrls : undefined,
        newFiles: newFiles.length > 0 ? newFiles : undefined,
      };

      const res = await updatePropertyAPI(propertyId, payload);
      if (res.success && res.data) {
        showToastSuccess(`"${res.data.name}" updated successfully!`);
        // Navigate back to property details page
        navigate(`/properties/${propertyId}`);
      } else {
        const errorMsg = res.message || "Failed to update property details.";
        setValidationError(errorMsg);
        showToastError(errorMsg);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err: any) {
      console.error("Failed to update property:", err);
      const errorMsg = extractApiErrorMessage(
        err,
        "An unexpected error occurred while saving changes.",
      );
      setValidationError(errorMsg);
      showToastError(errorMsg);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // 1. Loading Skeleton
  if (isLoading) {
    return (
      <div className="w-full max-w-7xl mx-auto space-y-5 animate-pulse">
        {/* Header Skeleton */}
        <div className="p-5 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-slate-100" />
            <div className="space-y-2">
              <div className="h-5 bg-slate-100 rounded w-44" />
              <div className="h-3 bg-slate-100 rounded w-64" />
            </div>
          </div>
          <div className="h-10 w-28 bg-slate-100 rounded-xl" />
        </div>

        {/* 2-Column Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="h-48 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
            <div className="h-56 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
            <div className="h-72 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
          </div>
          <div className="lg:col-span-4 space-y-5">
            <div className="h-44 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
            <div className="h-64 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
            <div className="h-64 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8]" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (loadError || !property) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 sm:p-10 text-center bg-white rounded-2xl sm:rounded-3xl border border-rose-200 shadow-2xs space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
          <AlertCircle size={32} />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-[#111827]">Property Not Found</h2>
          <p className="text-xs text-rose-700 max-w-md mx-auto">
            {loadError || "The requested property could not be loaded for editing."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate("/properties")}
            className="px-4 py-2 rounded-xl border border-[#E8E0D8] text-slate-700 hover:bg-[#FAF7F2] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back to Properties</span>
          </button>
          <button
            onClick={fetchProperty}
            className="px-5 py-2 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold shadow-md shadow-[#285F49]/20 flex items-center gap-2 transition cursor-pointer"
          >
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-5 animate-in fade-in duration-200">
      {/* 1. Page Header with Back Navigation */}
      <header className="p-5 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate(`/properties/${propertyId}`)}
            className="w-10 h-10 rounded-2xl border border-[#E8E0D8] bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] flex items-center justify-center transition cursor-pointer shrink-0 shadow-2xs"
            title="Cancel and return to Property Details"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="w-11 h-11 rounded-2xl bg-[#285F49] flex items-center justify-center text-white shadow-md shadow-[#285F49]/20 shrink-0">
            <Building2 size={22} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                Edit Property Details
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
                {property.name}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1 sm:line-clamp-none">
              Update hostel name, classification, physical address, contact directory, rules, amenities, and photo gallery.
            </p>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/properties/${propertyId}`)}
            disabled={isSubmitting}
            className="h-9.5 px-4 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-semibold transition cursor-pointer shadow-2xs"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={(e) => handleSubmit(e as any)}
            disabled={isSubmitting}
            className="h-9.5 px-5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#285F49]/20 transition flex items-center gap-2 cursor-pointer shrink-0"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={14} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 2. Main Full-Page Edit Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Validation Error Alert */}
        {validationError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between shadow-2xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle size={15} className="text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Primary Column (8 cols): Basic Info, Address, Contacts, Photos */}
          <div className="lg:col-span-8 space-y-5">
            {/* Section 1: Basic Information */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-[#E8E0D8]">
                <span className="w-2 h-2 rounded-full bg-[#285F49]" />
                <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Basic Information
                </h2>
              </div>

              <div className="space-y-4 pt-1">
                {/* Auto-Generated Property Code (Read-Only & Immutable) */}
                {property && getPropertyCode(property) && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white border border-[#E8E0D8] flex items-center justify-center text-[#285F49] shrink-0 shadow-2xs">
                        <Sparkles size={16} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                            Property Code (Auto-Generated)
                          </span>
                          <span className="text-[10px] px-2 py-0.2 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Immutable
                          </span>
                        </div>
                        <span className="font-mono text-sm font-black text-[#285F49] select-all">
                          {getPropertyCode(property)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const code = getPropertyCode(property);
                          navigator.clipboard.writeText(code);
                          showToastSuccess(`Property code "${code}" copied!`);
                        }}
                        className="h-8 px-3 rounded-lg bg-white hover:bg-[#F7EEE5] border border-[#E8E0D8] text-xs font-bold text-[#285F49] flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                        title="Copy Property Code"
                      >
                        <Copy size={13} />
                        <span>Copy Code</span>
                      </button>
                      <a
                        href={buildWhatsAppShareUrl(name || property.name, getPropertyCode(property))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-3 rounded-lg bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-bold flex items-center gap-1.5 transition shadow-2xs"
                        title="Share property code on WhatsApp"
                      >
                        <Share2 size={13} />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Property Name */}
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      Property Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Green Nest PG Boys Hostel"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>

                  {/* PG Type Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      PG Classification
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(["BOYS", "GIRLS", "CO_ED"] as PGType[]).map((type) => {
                        const isSelected = pgType === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setPgType(type)}
                            className={`h-10 rounded-xl text-xs font-bold transition flex items-center justify-center border cursor-pointer ${
                              isSelected
                                ? "bg-[#285F49] border-[#285F49] text-white shadow-xs"
                                : "bg-[#FAF7F2] border-[#E8E0D8] text-slate-700 hover:bg-[#F7EEE5]"
                            }`}
                          >
                            {type === "BOYS"
                              ? "Boys"
                              : type === "GIRLS"
                              ? "Girls"
                              : "Co-Ed"}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Address Details */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-[#E8E0D8]">
                <MapPin size={16} className="text-[#285F49]" />
                <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Physical Address Details
                </h2>
              </div>

              <div className="space-y-4 pt-1">
                {/* Street Address */}
                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Street Address & Locality
                  </label>
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="e.g. Baner Road, Baner, Near Comfort Suites"
                    className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                  />
                </div>

                {/* City, State, ZIP in 3 columns */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Pune"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      State
                    </label>
                    <input
                      type="text"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="e.g. Maharashtra"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                      Zip / Postal Code
                    </label>
                    <input
                      type="text"
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                      placeholder="e.g. 411045"
                      className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Contact Details */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-[#E8E0D8]">
                <Phone size={16} className="text-[#285F49]" />
                <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Hostel Contact Directory
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Contact Mobile (10 Digits)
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
                      value={phone}
                      onKeyDown={(e) => {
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
                      }}
                      placeholder="9876543210"
                      className="w-full h-10 pl-16 pr-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                    Contact Email Address
                  </label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. contact@greennest.com"
                      className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: Photo Gallery & Cloudinary Management */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E8E0D8]">
                <div className="flex items-center gap-2">
                  <Upload size={16} className="text-[#285F49]" />
                  <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                    Photo Gallery & Uploads
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  Automated Cloudinary synchronization on save
                </span>
              </div>

              {/* Existing Photos Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">
                    Current Photos ({property.photos?.length || 0})
                  </span>
                  {removedPhotos.length > 0 && (
                    <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                      {removedPhotos.length} photo(s) marked for deletion
                    </span>
                  )}
                </div>

                {property.photos && property.photos.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {property.photos.map((photoUrl, idx) => {
                      const isMarkedForRemoval = removedPhotos.includes(photoUrl);

                      return (
                        <div
                          key={idx}
                          className={`relative rounded-2xl border overflow-hidden shadow-2xs group transition-all ${
                            isMarkedForRemoval
                              ? "border-rose-400 opacity-60 bg-rose-50 ring-2 ring-rose-300"
                              : "border-[#E8E0D8] bg-white hover:border-[#285F49]/40"
                          }`}
                        >
                          <img
                            src={photoUrl}
                            alt={`Property photo ${idx + 1}`}
                            className={`w-full h-28 object-cover transition-transform duration-300 ${
                              isMarkedForRemoval ? "grayscale scale-95" : "group-hover:scale-105"
                            }`}
                          />

                          {/* Deletion Warning Overlay */}
                          {isMarkedForRemoval && (
                            <div className="absolute inset-0 bg-rose-950/70 backdrop-blur-2xs flex flex-col items-center justify-center p-2 text-center text-white">
                              <Trash2 size={18} className="text-rose-200 mb-1" />
                              <span className="text-[10px] font-bold">Marked for Removal</span>
                              <span className="text-[8px] text-rose-200">Will delete from Cloudinary</span>
                            </div>
                          )}

                          {/* Removal Toggle Button */}
                          <button
                            type="button"
                            onClick={() => toggleRemoveExistingPhoto(photoUrl)}
                            className={`absolute top-2 right-2 w-7 h-7 rounded-xl flex items-center justify-center transition cursor-pointer shadow-md ${
                              isMarkedForRemoval
                                ? "bg-white text-slate-900 hover:bg-slate-100 ring-2 ring-rose-500"
                                : "bg-slate-900/80 hover:bg-rose-600 text-white"
                            }`}
                            title={isMarkedForRemoval ? "Restore photo" : "Mark photo for deletion"}
                          >
                            {isMarkedForRemoval ? <Undo2 size={13} /> : <Trash2 size={12} />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-[#FAF7F2] border border-dashed border-[#E8E0D8] text-center text-slate-400 text-xs">
                    No existing photos uploaded for this property yet.
                  </div>
                )}
              </div>

              {/* Upload New Photos Dropzone */}
              <div className="space-y-3 pt-3 border-t border-[#E8E0D8]">
                <span className="text-xs font-semibold text-[#111827] block">
                  Upload New Image Files Directly:
                </span>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-5 border-2 border-dashed border-[#E8E0D8] hover:border-[#285F49] rounded-2xl bg-[#FAF7F2] hover:bg-[#F7EEE5]/50 text-center cursor-pointer group transition-all"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                  />
                  <div className="w-10 h-10 rounded-2xl bg-white border border-[#E8E0D8] flex items-center justify-center mx-auto mb-2 text-[#285F49] group-hover:scale-110 transition-transform shadow-2xs">
                    <Upload size={18} />
                  </div>
                  <p className="text-xs font-bold text-[#111827]">
                    Click or drag & drop new property photos here
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Supports JPG, PNG, WEBP files up to 5MB each (Max 15 total)
                  </p>
                </div>

                {/* Selected New Files Previews */}
                {newFiles.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold text-emerald-800 block">
                      New Photos Ready for Upload ({newFiles.length}):
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {newFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl border border-emerald-300 bg-white overflow-hidden shadow-2xs"
                        >
                          <img
                            src={newFilePreviews[idx]}
                            alt={file.name}
                            className="w-full h-24 object-cover"
                          />
                          <div className="p-1.5 bg-emerald-50 text-[10px] text-emerald-900 truncate font-semibold border-t border-emerald-200">
                            {file.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveNewFile(idx)}
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer shadow-xs"
                            title="Remove file"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Add Photos via Hosted URL */}
              <div className="space-y-2.5 pt-3 border-t border-[#E8E0D8]">
                <span className="text-xs font-semibold text-[#111827] block">
                  Or Attach Hosted Photo URLs:
                </span>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://res.cloudinary.com/.../new-photo.webp"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="flex-1 h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomUrl}
                    className="px-4 h-10 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-2xs"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>

                {/* List of Added URLs */}
                {addedPhotoUrls.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {addedPhotoUrls.map((url, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#EEF4F1] border border-[#C5DCCE] text-xs text-[#285F49]"
                      >
                        <span className="truncate font-mono text-[11px] flex-1">
                          + Queued: {url}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAddedUrl(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          title="Remove URL"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right / Secondary Column (4 cols): Quick Save Card, Amenities, Rules */}
          <div className="lg:col-span-4 space-y-5">
            {/* Action Summary Card */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E0D8]">
                <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Save & Publish
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Ready
                </span>
              </div>

              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between py-1 text-slate-500">
                  <span>Hostel</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[150px]">
                    {name || property.name}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 text-slate-500">
                  <span>Classification</span>
                  <span className="font-semibold text-[#285F49] capitalize">
                    {pgType.toLowerCase()}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 text-slate-500">
                  <span>City / State</span>
                  <span className="font-semibold text-slate-800">
                    {city || property.address?.city || "—"}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E8E0D8]">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10.5 rounded-xl bg-[#285F49] hover:bg-[#1e4837] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#285F49]/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Save size={15} />
                      <span>Save Property Changes</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/properties/${propertyId}`)}
                  disabled={isSubmitting}
                  className="w-full h-9.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel & Return
                </button>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                Updates sync immediately across the directory, room allocations, and rent invoice templates.
              </p>
            </div>

            {/* Section 5: Provided Amenities */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E0D8]">
                <div className="flex items-center gap-2">
                  <Check size={16} className="text-[#285F49]" />
                  <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                    Amenities
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
                  {selectedAmenities.length} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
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
                          : "bg-[#FAF7F2] text-slate-700 border-[#E8E0D8] hover:border-[#285F49]/40 hover:bg-[#F7EEE5]"
                      }`}
                    >
                      {isSelected && <Check size={12} />}
                      <span>{amenity}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Amenity Input */}
              <div className="flex gap-2 pt-2 border-t border-[#E8E0D8]">
                <input
                  type="text"
                  placeholder="Add custom amenity..."
                  value={customAmenity}
                  onChange={(e) => setCustomAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomAmenity();
                    }
                  }}
                  className="flex-1 h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                />
                <button
                  type="button"
                  onClick={handleAddCustomAmenity}
                  className="px-3.5 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                >
                  <Plus size={13} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Section 6: House Rules */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8E0D8] shadow-2xs p-5 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E0D8]">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={16} className="text-[#285F49]" />
                  <h2 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                    Rules & Policies
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF7F2] text-slate-700 border border-[#E8E0D8]">
                  {selectedRules.length} active
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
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
                          : "bg-[#FAF7F2] text-slate-700 border-[#E8E0D8] hover:border-slate-300 hover:bg-[#F7EEE5]"
                      }`}
                    >
                      {isSelected && <Check size={12} />}
                      <span>{rule}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Rule Input */}
              <div className="flex gap-2 pt-2 border-t border-[#E8E0D8]">
                <input
                  type="text"
                  placeholder="Add custom hostel rule..."
                  value={customRule}
                  onChange={(e) => setCustomRule(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomRule();
                    }
                  }}
                  className="flex-1 h-9 px-3 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-[#285F49] focus:ring-1 focus:ring-[#285F49]/20 transition"
                />
                <button
                  type="button"
                  onClick={handleAddCustomRule}
                  className="px-3.5 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#F7EEE5] text-slate-800 border border-[#E8E0D8] text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
                >
                  <Plus size={13} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile / Fallback Bottom Form Action Bar */}
        <div className="lg:hidden p-4 sm:p-5 bg-white rounded-2xl border border-[#E8E0D8] shadow-2xs flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(`/properties/${propertyId}`)}
            disabled={isSubmitting}
            className="flex-1 h-10 rounded-xl border border-[#E8E0D8] text-slate-700 hover:bg-[#FAF7F2] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 h-10 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#285F49]/20 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditPropertyPage;

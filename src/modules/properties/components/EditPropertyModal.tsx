import React, { useState, useRef } from "react";
import {
  X,
  Upload,
  Plus,
  Trash2,
  Building2,
  MapPin,
  Phone,
  ShieldAlert,
  Check,
  AlertCircle,
  Undo2,
} from "lucide-react";
import type { Property, UpdatePropertyDTO, PGType } from "../../../types/property.types";
import { showToastError, showToastSuccess, showToastInfo } from "../../../lib/sweetalert";
import { sanitizeStringList } from "../propertyUtils";

interface EditPropertyModalProps {
  isOpen: boolean;
  property: Property | null;
  onClose: () => void;
  onSubmit: (propertyId: string, data: UpdatePropertyDTO) => Promise<boolean>;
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

export const EditPropertyModal: React.FC<EditPropertyModalProps> = ({
  isOpen,
  property,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State initialized from property
  const [name, setName] = useState(property?.name || "");
  const [pgType, setPgType] = useState<PGType>(property?.pgType || "BOYS");
  const [street, setStreet] = useState(property?.address?.street || "");
  const [city, setCity] = useState(property?.address?.city || "");
  const [state, setState] = useState(property?.address?.state || "");
  const [zipCode, setZipCode] = useState(property?.address?.zipCode || "");
  const [phone, setPhone] = useState(property?.contact?.phone || "");
  const [email, setEmail] = useState(property?.contact?.email || "");

  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(() =>
    sanitizeStringList(property?.amenities || ["WiFi", "AC"]),
  );
  const [customAmenity, setCustomAmenity] = useState("");

  const [selectedRules, setSelectedRules] = useState<string[]>(() =>
    sanitizeStringList(property?.rules || ["No Smoking"]),
  );
  const [customRule, setCustomRule] = useState("");

  // Existing Photos & Marked Removals
  const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);

  // Newly Added Files
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newFilePreviews, setNewFilePreviews] = useState<string[]>([]);

  // Newly Added Cloudinary / Image URLs (addPhotos)
  const [addedPhotoUrls, setAddedPhotoUrls] = useState<string[]>([]);
  const [customUrl, setCustomUrl] = useState("");

  const [validationError, setValidationError] = useState<string | null>(null);

  if (!isOpen || !property) return null;

  const toggleRemoveExistingPhoto = (url: string) => {
    setRemovedPhotos((prev) => {
      const willRemove = !prev.includes(url);
      if (willRemove) {
        showToastInfo("Photo marked for deletion from Cloudinary");
        return [...prev, url];
      } else {
        showToastSuccess("Photo restored to keep list");
        return prev.filter((u) => u !== url);
      }
    });
  };

  const handleFileSelect = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    setValidationError(null);

    const filesToProcess = Array.from(selectedFiles);
    const validFiles: File[] = [];
    const validPreviews: string[] = [];

    for (const file of filesToProcess) {
      if (file.size > 5 * 1024 * 1024) {
        const msg = `"${file.name}" exceeds 5MB limit.`;
        setValidationError(msg);
        showToastError(msg);
        continue;
      }
      if (!file.type.startsWith("image/")) {
        const msg = `"${file.name}" is not an image file.`;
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
      showToastSuccess(`Attached ${validFiles.length} new photo(s)`);
    }
  };

  const handleRemoveNewFile = (index: number) => {
    URL.revokeObjectURL(newFilePreviews[index]);
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
    setNewFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustomUrl = () => {
    if (!customUrl.trim()) return;
    if (!customUrl.startsWith("http://") && !customUrl.startsWith("https://")) {
      const msg = "Please enter a valid image URL (http/https)";
      setValidationError(msg);
      showToastError(msg);
      return;
    }
    setAddedPhotoUrls((prev) => [...prev, customUrl.trim()]);
    setCustomUrl("");
    setValidationError(null);
    showToastSuccess("Photo URL added to addPhotos");
  };

  const handleRemoveAddedUrl = (index: number) => {
    setAddedPhotoUrls((prev) => prev.filter((_, i) => i !== index));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!name.trim()) {
      setValidationError("Property Name is required.");
      return;
    }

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
        phone: phone.trim(),
        email: email.trim(),
      },
      amenities: selectedAmenities,
      rules: selectedRules,
      removePhotos: removedPhotos.length > 0 ? removedPhotos : undefined,
      addPhotos: addedPhotoUrls.length > 0 ? addedPhotoUrls : undefined,
      newFiles: newFiles.length > 0 ? newFiles : undefined,
    };

    const success = await onSubmit(property._id, payload);
    if (success) {
      newFilePreviews.forEach((url) => URL.revokeObjectURL(url));
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl border border-slate-200/90 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-[#F7EEE5]/70 border-b border-[#E8E0D8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#285F49]/10 border border-[#285F49]/20 text-[#285F49] flex items-center justify-center">
              <Building2 size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Edit Property Details & Photos
              </h2>
              <p className="text-xs text-slate-500">
                Update hostel information, rules, amenities, and photo gallery
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {validationError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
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
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  PG Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["BOYS", "GIRLS", "CO_ED"] as PGType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPgType(type)}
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
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Zip Code</label>
                  <input
                    type="text"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Contact */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
              <Phone size={14} className="text-[#285F49]" />
              Contact Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Photo Manager (Existing Photos, removePhotos & addPhotos) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#111827] uppercase tracking-wider flex items-center gap-2">
                <Upload size={14} className="text-[#285F49]" />
                Manage Photos (removePhotos / addPhotos)
              </h3>
              <span className="text-[11px] text-slate-500">
                Cloudinary cleanup is automated on deletion
              </span>
            </div>

            {/* Existing Photos Grid */}
            {property.photos && property.photos.length > 0 ? (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-700 block">
                  Current Photos on Cloudinary (Click trash to mark for removal):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {property.photos.map((photoUrl, idx) => {
                    const isMarkedForRemoval = removedPhotos.includes(photoUrl);

                    return (
                      <div
                        key={idx}
                        className={`relative rounded-xl border overflow-hidden shadow-2xs group transition-all ${
                          isMarkedForRemoval
                            ? "border-rose-400 opacity-50 bg-rose-50"
                            : "border-[#E8E0D8] bg-white"
                        }`}
                      >
                        <img
                          src={photoUrl}
                          alt={`Property photo ${idx + 1}`}
                          className={`w-full h-24 object-cover ${
                            isMarkedForRemoval ? "grayscale" : ""
                          }`}
                        />

                        {isMarkedForRemoval && (
                          <div className="absolute inset-0 bg-rose-900/60 flex flex-col items-center justify-center p-1 text-center text-white text-[10px] font-bold">
                            <span>Marked for removal</span>
                            <span className="text-[8px] font-normal opacity-80">
                              Will be deleted from Cloudinary
                            </span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleRemoveExistingPhoto(photoUrl)}
                          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center transition cursor-pointer shadow-xs ${
                            isMarkedForRemoval
                              ? "bg-white text-slate-800 hover:bg-slate-100"
                              : "bg-slate-900/80 hover:bg-rose-600 text-white"
                          }`}
                          title={isMarkedForRemoval ? "Undo removal" : "Mark for removal"}
                        >
                          {isMarkedForRemoval ? <Undo2 size={13} /> : <Trash2 size={12} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No existing photos on record.</p>
            )}

            {/* Upload New Files */}
            <div className="space-y-2 pt-2 border-t border-[#E8E0D8]">
              <span className="text-[11px] font-semibold text-slate-700 block">
                Upload Additional Photos Directly:
              </span>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-4 border-2 border-dashed border-[#E8E0D8] hover:border-[#285F49] rounded-2xl bg-[#FAF7F2] text-center cursor-pointer group transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
                <Upload size={18} className="text-[#285F49] mx-auto mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-[#111827]">
                  Select new image files to upload
                </span>
                <span className="text-[10px] text-slate-400 block">Up to 5MB each</span>
              </div>

              {newFiles.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3 pt-2">
                  {newFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-xl border border-emerald-300 bg-white overflow-hidden shadow-2xs"
                    >
                      <img
                        src={newFilePreviews[idx]}
                        alt={file.name}
                        className="w-full h-20 object-cover"
                      />
                      <div className="p-1 bg-emerald-50 text-[10px] text-emerald-800 truncate font-semibold">
                        + New: {file.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveNewFile(idx)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Or Add Cloudinary URL to addPhotos */}
            <div className="pt-2">
              <span className="text-[11px] font-semibold text-slate-700 block mb-1">
                Or add new Cloudinary / Hosted Image URLs to addPhotos:
              </span>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://res.cloudinary.com/.../new.webp"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
                />
                <button
                  type="button"
                  onClick={handleAddCustomUrl}
                  className="px-3.5 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={14} /> Add URL
                </button>
              </div>

              {addedPhotoUrls.length > 0 && (
                <div className="mt-2 space-y-1">
                  {addedPhotoUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-emerald-50/50 border border-emerald-200 text-xs text-emerald-900 font-mono text-[11px]"
                    >
                      <span className="truncate flex-1">+ addPhoto: {url}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAddedUrl(idx)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer"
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
                        : "bg-white text-slate-600 border-[#E8E0D8] hover:border-[#285F49]/40"
                    }`}
                  >
                    {isSelected && <Check size={13} />}
                    {amenity}
                  </button>
                );
              })}
            </div>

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
                className="flex-1 h-8 px-3 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
              />
              <button
                type="button"
                onClick={handleAddCustomAmenity}
                className="px-3 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Section 6: Rules */}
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
                className="flex-1 h-8 px-3 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:border-[#285F49] focus:ring-2 focus:ring-[#285F49]/10"
              />
              <button
                type="button"
                onClick={handleAddCustomRule}
                className="px-3 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-[#E8E0D8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#E8E0D8] text-slate-600 hover:bg-slate-100 text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1f4b39] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#285F49]/20 transition flex items-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Updating Property...</span>
                </>
              ) : (
                <>
                  <Building2 size={15} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPropertyModal;

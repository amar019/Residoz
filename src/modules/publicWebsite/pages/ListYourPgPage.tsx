import React, { useState, useId, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Building2,
  User,
  Users,
  Bed,
  CheckCircle2,
  X,
  AlertCircle,
  ArrowRight,
  Home,
  ChevronRight,
  ShieldCheck,
  Info,
  LogIn,
  Loader2,
  Wifi,
  Wind,
  Utensils,
  Zap,
  Tv,
  ShowerHead,
  Shield,
  Layers,
  MapPin,
  Camera,
  Check,
} from "lucide-react";
import {
  useGetPublicLocationsQuery,
  useSubmitFreeListingMutation,
} from "../api/publicPgApi";
import { SeoHead } from "../../../components/common/SeoHead";

// Essential amenity chips (8 top essentials + 4 extra)
const PRIMARY_AMENITIES = [
  { id: "WiFi", label: "WiFi", icon: <Wifi className="w-3.5 h-3.5" /> },
  { id: "Food", label: "Food / Mess", icon: <Utensils className="w-3.5 h-3.5" /> },
  { id: "AC", label: "AC", icon: <Wind className="w-3.5 h-3.5" /> },
  { id: "Power Backup", label: "Power Backup", icon: <Zap className="w-3.5 h-3.5" /> },
  { id: "Daily Cleaning", label: "Daily Cleaning" },
  { id: "CCTV", label: "CCTV Security", icon: <Shield className="w-3.5 h-3.5" /> },
  { id: "Attached Bathroom", label: "Attached Bath", icon: <ShowerHead className="w-3.5 h-3.5" /> },
  { id: "Laundry", label: "Laundry", icon: <Layers className="w-3.5 h-3.5" /> },
];

const EXTRA_AMENITIES = [
  { id: "Geyser", label: "Geyser", icon: <Zap className="w-3.5 h-3.5" /> },
  { id: "TV", label: "Television", icon: <Tv className="w-3.5 h-3.5" /> },
  { id: "Refrigerator", label: "Refrigerator" },
  { id: "Lift", label: "Elevator / Lift" },
];

// Room options with smart labels
const ROOM_OPTIONS = [
  { id: "Single Room", label: "Single Room", sub: "Private Room" },
  { id: "Double Sharing", label: "Double Sharing", sub: "2 Sharing" },
  { id: "Triple Sharing", label: "Triple Sharing", sub: "3 Sharing" },
  { id: "Four Sharing", label: "Four Sharing", sub: "4+ Sharing" },
];

// Pre-defined PG rules options
const PRESET_RULES = [
  "Curfew / Gate Closes by 10:30 PM",
  "No Smoking Inside",
  "No Alcohol Allowed",
  "Visitors Allowed with Prior Notice",
  "Quiet Hours (11 PM - 6 AM)",
  "ID Verification Mandatory",
  "No Loud Music / Parties",
  "Notice Period: 30 Days",
];

// Popular cities for instant 1-tap selection
const POPULAR_CITY_PRESETS = [
  { name: "Pune", state: "Maharashtra" },
  { name: "Bengaluru", state: "Karnataka" },
  { name: "Hyderabad", state: "Telangana" },
  { name: "Delhi NCR", state: "Delhi" },
  { name: "Mumbai", state: "Maharashtra" },
  { name: "Noida", state: "Uttar Pradesh" },
];

// Quick budget presets
const BUDGET_PRESETS = ["6000", "8000", "10000", "12000", "15000"];

// City to State Auto-Resolution map
const CITY_TO_STATE: Record<string, string> = {
  pune: "Maharashtra",
  mumbai: "Maharashtra",
  nagpur: "Maharashtra",
  nashik: "Maharashtra",
  bengaluru: "Karnataka",
  bangalore: "Karnataka",
  mysuru: "Karnataka",
  hyderabad: "Telangana",
  delhi: "Delhi",
  "new delhi": "Delhi",
  "delhi ncr": "Delhi",
  noida: "Uttar Pradesh",
  gurugram: "Haryana",
  gurgaon: "Haryana",
  chennai: "Tamil Nadu",
  kolkata: "West Bengal",
  ahmedabad: "Gujarat",
  jaipur: "Rajasthan",
  kota: "Rajasthan",
  indore: "Madhya Pradesh",
  bhopal: "Madhya Pradesh",
  chandigarh: "Chandigarh",
  kochi: "Kerala",
};

interface FormErrors {
  name?: string;
  startingRent?: string;
  maxRent?: string;
  city?: string;
  locality?: string;
  zipCode?: string;
  ownerName?: string;
  mobile?: string;
  description?: string;
}

export const ListYourPgPage: React.FC = () => {
  const navigate = useNavigate();
  const fileInputId = useId();

  // Dynamic locations from backend API & submission mutation
  const { data: locationsData } = useGetPublicLocationsQuery();
  const [submitFreeListing] = useSubmitFreeListingMutation();
  const apiCities = useMemo(() => {
    const raw = [
      ...(locationsData?.data?.popularLocations || []).map((p) => p.city),
      ...(locationsData?.data?.cities || []),
    ];
    return Array.from(new Set(raw.filter(Boolean).map((c) => c.trim()))).sort();
  }, [locationsData]);

  // Form State with Smart Defaults
  const [name, setName] = useState("");
  const [pgType, setPgType] = useState<"BOYS" | "GIRLS" | "CO_LIVING">("CO_LIVING");
  const [startingRent, setStartingRent] = useState("8000");
  const [maxRent, setMaxRent] = useState("");
  const [city, setCity] = useState("Pune");
  const [locality, setLocality] = useState("");
  const [zipCode, setZipCode] = useState("");

  // Owner Info
  const [ownerName, setOwnerName] = useState("");
  const [mobile, setMobile] = useState("");

  // Rooms & Amenities
  const [selectedRooms, setSelectedRooms] = useState<string[]>([
    "Single Room",
    "Double Sharing",
  ]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    "WiFi",
    "Food",
    "Daily Cleaning",
    "Power Backup",
  ]);
  const [showMoreAmenities, setShowMoreAmenities] = useState(false);

  // House Rules & Description
  const [selectedRules, setSelectedRules] = useState<string[]>([
    "Curfew / Gate Closes by 10:30 PM",
    "No Smoking Inside",
  ]);
  const [customRuleInput, setCustomRuleInput] = useState("");
  const [description, setDescription] = useState("");

  // Photos
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  // Validation States
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // UI / Status states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [existingOwnerMatch, setExistingOwnerMatch] = useState<{
    mobile: string;
    message?: string;
  } | null>(null);

  // Helper to normalize phone number to clean 10 digits
  const cleanPhone = (val: string) => {
    let digits = val.replace(/\D/g, "");
    if (digits.startsWith("91") && digits.length === 12) {
      digits = digits.slice(2);
    } else if (digits.startsWith("0") && digits.length === 11) {
      digits = digits.slice(1);
    }
    return digits;
  };

  // Field validator helper
  const validateField = (field: keyof FormErrors, value?: string): string | undefined => {
    switch (field) {
      case "name": {
        const val = value !== undefined ? value : name;
        if (!val.trim()) return "PG name is required.";
        if (val.trim().length < 3) return "Name must be at least 3 characters.";
        return undefined;
      }
      case "startingRent": {
        const val = value !== undefined ? value : startingRent;
        const num = Number(val);
        if (!val || isNaN(num) || num <= 0) return "Starting rent is required.";
        if (num < 1000) return "Minimum monthly rent is ₹1,000.";
        return undefined;
      }
      case "maxRent": {
        const val = value !== undefined ? value : maxRent;
        if (!val.trim()) return undefined;
        const num = Number(val);
        if (isNaN(num) || num <= 0) return "Please enter a valid maximum rent amount.";
        const startNum = Number(startingRent);
        if (!isNaN(startNum) && startNum > 0 && num < startNum) {
          return "Maximum rent cannot be less than starting rent.";
        }
        return undefined;
      }
      case "description": {
        const val = value !== undefined ? value : description;
        if (val && val.length > 1000) return "Description must be under 1,000 characters.";
        return undefined;
      }
      case "city": {
        const val = value !== undefined ? value : city;
        if (!val.trim()) return "City is required.";
        return undefined;
      }
      case "locality": {
        const val = value !== undefined ? value : locality;
        if (!val.trim()) return "Area or locality is required.";
        if (val.trim().length < 3) return "Locality must be at least 3 characters.";
        return undefined;
      }
      case "zipCode": {
        const val = value !== undefined ? value : zipCode;
        if (val.trim()) {
          const clean = val.replace(/\D/g, "");
          if (clean.length !== 6) return "PIN code must be exactly 6 digits.";
        }
        return undefined;
      }
      case "ownerName": {
        const val = value !== undefined ? value : ownerName;
        if (!val.trim()) return "Owner full name is required.";
        if (val.trim().length < 2) return "Please enter a valid full name.";
        return undefined;
      }
      case "mobile": {
        const val = value !== undefined ? value : mobile;
        const clean = cleanPhone(val);
        if (!clean) return "Mobile number is required.";
        if (clean.length !== 10) return "Mobile number must be exactly 10 digits.";
        if (!/^[6-9]\d{9}$/.test(clean)) {
          return "Enter a valid 10-digit Indian mobile number (starts with 6-9).";
        }
        return undefined;
      }
      default:
        return undefined;
    }
  };

  const validateAll = (): FormErrors => {
    const errs: FormErrors = {};
    const nameErr = validateField("name");
    if (nameErr) errs.name = nameErr;

    const rentErr = validateField("startingRent");
    if (rentErr) errs.startingRent = rentErr;

    const maxRentErr = validateField("maxRent");
    if (maxRentErr) errs.maxRent = maxRentErr;

    const descErr = validateField("description");
    if (descErr) errs.description = descErr;

    const cityErr = validateField("city");
    if (cityErr) errs.city = cityErr;

    const localityErr = validateField("locality");
    if (localityErr) errs.locality = localityErr;

    const zipErr = validateField("zipCode");
    if (zipErr) errs.zipCode = zipErr;

    const ownerErr = validateField("ownerName");
    if (ownerErr) errs.ownerName = ownerErr;

    const mobileErr = validateField("mobile");
    if (mobileErr) errs.mobile = mobileErr;

    return errs;
  };

  const handleBlur = (field: keyof FormErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field);
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleChange = (
    field: keyof FormErrors,
    val: string,
    setter: (v: string) => void
  ) => {
    setter(val);
    if (touched[field]) {
      const err = validateField(field, val);
      setErrors((prev) => ({ ...prev, [field]: err }));
    }
    // Also revalidate maxRent if startingRent updates
    if (field === "startingRent" && touched.maxRent && maxRent) {
      const maxErr = validateField("maxRent", maxRent);
      setErrors((prev) => ({ ...prev, maxRent: maxErr }));
    }
  };

  // Toggle helpers
  const toggleRoom = (roomLabel: string) => {
    setSelectedRooms((prev) =>
      prev.includes(roomLabel)
        ? prev.length > 1
          ? prev.filter((r) => r !== roomLabel)
          : prev
        : [...prev, roomLabel]
    );
  };

  const toggleAmenity = (id: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const toggleRule = (ruleText: string) => {
    setSelectedRules((prev) =>
      prev.includes(ruleText)
        ? prev.filter((r) => r !== ruleText)
        : [...prev, ruleText]
    );
  };

  const handleAddCustomRule = () => {
    const trimmed = customRuleInput.trim();
    if (trimmed && !selectedRules.includes(trimmed)) {
      setSelectedRules((prev) => [...prev, trimmed]);
      setCustomRuleInput("");
    }
  };

  const handleRemoveRule = (ruleText: string) => {
    setSelectedRules((prev) => prev.filter((r) => r !== ruleText));
  };

  // Quick preset handlers
  const handleCityPreset = (cityName: string) => {
    setCity(cityName);
    if (touched.city) {
      setErrors((prev) => ({ ...prev, city: undefined }));
    }
  };

  const handleRentPreset = (amount: string) => {
    setStartingRent(amount);
    if (touched.startingRent) {
      setErrors((prev) => ({ ...prev, startingRent: undefined }));
    }
    if (touched.maxRent && maxRent) {
      const maxErr = validateField("maxRent", maxRent);
      setErrors((prev) => ({ ...prev, maxRent: maxErr }));
    }
  };

  // Mobile number change handler: strictly digits only, max 10 digits, strips leading 91 or 0 if pasted
  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, "");
    if (raw.startsWith("91") && raw.length === 12) {
      raw = raw.slice(2);
    } else if (raw.startsWith("0") && raw.length === 11) {
      raw = raw.slice(1);
    }
    const cleanDigits = raw.slice(0, 10);
    handleChange("mobile", cleanDigits, setMobile);
  };

  // Photo handlers
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    const validFiles: File[] = [];
    let err = "";

    for (const f of files) {
      if (!f.type.startsWith("image/")) {
        err = "Please select valid image files (JPEG, PNG, WebP).";
        continue;
      }
      if (f.size > 10 * 1024 * 1024) {
        err = "Images must be under 10MB each.";
        continue;
      }
      validFiles.push(f);
    }

    if (err) setFormError(err);
    const combined = [...photos, ...validFiles].slice(0, 10);
    setPhotos(combined);
    setPhotoPreviews(combined.map((f) => URL.createObjectURL(f)));
  };

  const handleRemovePhoto = (idx: number) => {
    const updatedP = photos.filter((_, i) => i !== idx);
    const updatedPrev = photoPreviews.filter((_, i) => i !== idx);
    setPhotos(updatedP);
    setPhotoPreviews(updatedPrev);
  };

  // Polished input styling helper: turns RED on error, elegant focus ring otherwise (16px on mobile prevents iOS focus zoom)
  const getInputClass = (hasError: boolean, extra: string = "") =>
    `w-full px-4 py-2.5 rounded-xl border text-base sm:text-sm transition-all duration-200 outline-none ${hasError
      ? "border-rose-400 bg-rose-50/40 text-rose-950 placeholder:text-rose-300 focus:bg-white focus:border-rose-500 focus:ring-4 focus:ring-rose-500/15 shadow-[0_1px_2px_rgba(244,63,94,0.04)]"
      : "border-[#E5DDD5] bg-[#FBF9F6] text-stone-900 placeholder:text-stone-400 hover:bg-white hover:border-[#D5CBC1] focus:bg-white focus:border-[#28513D] focus:ring-4 focus:ring-[#28513D]/10 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
    } ${extra}`;

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setExistingOwnerMatch(null);

    // Mark all fields as touched for comprehensive red highlighting
    setTouched({
      name: true,
      startingRent: true,
      maxRent: true,
      city: true,
      locality: true,
      zipCode: true,
      ownerName: true,
      mobile: true,
      description: true,
    });

    const validationErrors = validateAll();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setFormError("Please correct the highlighted fields before submitting.");
      // Smoothly scroll and focus the first invalid field
      const fieldOrder = [
        { key: "name", id: "field-name" },
        { key: "startingRent", id: "field-startingRent" },
        { key: "maxRent", id: "field-maxRent" },
        { key: "city", id: "field-city" },
        { key: "locality", id: "field-locality" },
        { key: "zipCode", id: "field-zipCode" },
        { key: "ownerName", id: "field-ownerName" },
        { key: "mobile", id: "field-mobile" },
        { key: "description", id: "field-description" },
      ];
      for (const f of fieldOrder) {
        if (validationErrors[f.key as keyof FormErrors]) {
          const el = document.getElementById(f.id);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.focus();
          }
          break;
        }
      }
      return;
    }

    const rentNum = Number(startingRent);
    const cleanMobile = cleanPhone(mobile);

    // Auto-resolve State from City map or fallback
    const lowerCity = city.trim().toLowerCase();
    const resolvedState = CITY_TO_STATE[lowerCity] || "Maharashtra";
    const resolvedZip = zipCode.replace(/\D/g, "") || "411001";

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("pgName", name.trim());
      formData.append("pgType", pgType);
      formData.append("startingRent", String(rentNum));
      formData.append("rent", String(rentNum));

      if (maxRent.trim()) {
        const maxRentNum = Number(maxRent.trim());
        if (!isNaN(maxRentNum) && maxRentNum > 0) {
          formData.append("maxRent", String(maxRentNum));
        }
      }

      if (description.trim()) {
        formData.append("description", description.trim());
      }

      if (selectedRules.length > 0) {
        formData.append("rules", JSON.stringify(selectedRules));
      }

      // Owner info
      formData.append("ownerName", ownerName.trim());
      formData.append("mobile", cleanMobile);
      formData.append("mobileNumber", cleanMobile);
      formData.append("contactMobile", cleanMobile);
      formData.append("phone", cleanMobile);
      formData.append(
        "contact",
        JSON.stringify({
          ownerName: ownerName.trim(),
          mobile: cleanMobile,
          contactMobile: cleanMobile,
          phone: cleanMobile,
        })
      );
      formData.append("contact[contactMobile]", cleanMobile);
      formData.append("contact[mobile]", cleanMobile);
      formData.append("contact[ownerName]", ownerName.trim());

      // Address synthesized cleanly
      formData.append("street", locality.trim());
      formData.append("city", city.trim());
      formData.append("state", resolvedState);
      formData.append("zipCode", resolvedZip);
      formData.append("pincode", resolvedZip);
      formData.append("landmark", locality.trim());
      formData.append(
        "address",
        JSON.stringify({
          street: locality.trim(),
          city: city.trim(),
          state: resolvedState,
          zipCode: resolvedZip,
          landmark: locality.trim(),
        })
      );

      // Rooms & Amenities
      const sharingNumbers = selectedRooms.map((r) => {
        if (r.includes("Single")) return 1;
        if (r.includes("Double")) return 2;
        if (r.includes("Triple")) return 3;
        return 4;
      });

      formData.append("roomTypes", JSON.stringify(selectedRooms));
      formData.append("sharingOptions", JSON.stringify(sharingNumbers));
      formData.append(
        "roomSharingOptions",
        JSON.stringify(
          selectedRooms.map((r) => ({
            sharingType: r.toUpperCase().replace(/\s+/g, "_"),
            rent: rentNum,
          }))
        )
      );
      formData.append("amenities", JSON.stringify(selectedAmenities));

      // Photos
      photos.forEach((file) => {
        formData.append("photos", file);
      });

      // Submit through RTK Query publicPgApi
      const result = await submitFreeListing(formData).unwrap();

      if (result.isExistingOwner) {
        setIsSubmitting(false);
        setExistingOwnerMatch({
          mobile: cleanMobile,
          message:
            result.message ||
            "This mobile number matches an existing registered PG owner account.",
        });
        document.getElementById("public-scroll-container")?.scrollTo({ top: 150, behavior: "smooth" });
        window.scrollTo({ top: 150, behavior: "smooth" });
        return;
      }

      // Success -> navigate to confirmation
      navigate("/listing-submitted", {
        replace: true,
        state: {
          pgName: name.trim(),
          city: city.trim(),
          state: resolvedState,
          ownerName: ownerName.trim(),
          mobile: cleanMobile,
          contactMobile: cleanMobile,
          listingId: result.listingId,
          startingRent: rentNum,
          maxRent: maxRent.trim() ? Number(maxRent.trim()) : undefined,
          description: description.trim() || undefined,
          rules: selectedRules,
        },
      });
    } catch (err: any) {
      setIsSubmitting(false);
      setFormError(
        err?.data?.message ||
          err?.message ||
          "Could not submit your PG listing. Please verify your details and try again."
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F9F7F4] via-[#FDFCF8] to-[#F5F2EB] py-5 sm:py-12 selection:bg-[#28513D]/15 selection:text-[#28513D]">
      <SeoHead
        title="List Your PG Free | Residoz"
        description="List your Boys, Girls, or Co-Living PG property for free on Residoz and reach verified tenants looking for accommodation."
        canonicalPath="/list-your-pg"
      />
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-7">

        {/* =========================================================
            1. REFINED TOP HERO & HEADER
        ========================================================== */}
        <div className="relative rounded-3xl bg-white/70 backdrop-blur-md p-4 sm:p-8 border border-[#D9DED7]/90 shadow-[0_4px_24px_rgba(40,95,73,0.03)] overflow-hidden">
          {/* Subtle warm ambient glow in top corner */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-gradient-to-br from-[#E7EEE8]/60 to-[#F5F1E8]/30 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-5">
            <div className="space-y-2">
              <nav className="flex items-center flex-wrap gap-1.5 text-xs text-stone-500 font-medium">
                <Link to="/" className="hover:text-[#28513D] flex items-center gap-1 transition-colors">
                  <Home className="w-3.5 h-3.5" />
                  <span>Home</span>
                </Link>
                <ChevronRight className="w-3 h-3 text-stone-400" />
                <Link to="/explore" className="hover:text-[#28513D] transition-colors">
                  Explore PGs
                </Link>
                <ChevronRight className="w-3 h-3 text-stone-400" />
                <span className="font-semibold text-stone-800">List Your PG</span>
              </nav>

              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#28513D] bg-[#E7EEE8] px-2.5 py-0.5 rounded-md mb-2">

                  <span>Free Host Discovery</span>
                </span>
                <h1 className="text-2xl sm:text-4xl font-black text-stone-900 tracking-tight font-display">
                  List Your PG for Free
                </h1>
                <p className="text-xs sm:text-sm text-stone-500 max-w-xl leading-relaxed mt-1">
                  Connect directly with verified students and working professionals. Zero commission, zero middleman, instant tenant leads.
                </p>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold bg-[#E7EEE8] text-[#28513D] border border-[#28513D]/20 shadow-2xs">
                <ShieldCheck className="w-4 h-4 text-[#28513D]" />
                <span>100% Free Listing</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold bg-white text-stone-700 border border-[#D9DED7] shadow-2xs">

                <span>Direct Tenant Calls</span>
              </div>
            </div>
          </div>
        </div>

        {/* Existing Owner Notice Banner */}
        {existingOwnerMatch && (
          <div className="p-5 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-950 shadow-xs space-y-3 animate-in fade-in duration-200">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-amber-950 font-display">
                  Owner Account Already Registered
                </h3>
                <p className="text-xs text-amber-900/90 mt-0.5 leading-relaxed">
                  The mobile number <span className="font-bold">+91 {existingOwnerMatch.mobile}</span> already has an active Residoz Owner dashboard. Log in to manage all your properties together.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-all shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Go to Owner Login</span>
              </Link>
              <button
                type="button"
                onClick={() => setExistingOwnerMatch(null)}
                className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100/50 cursor-pointer transition-colors"
              >
                Change Mobile Number
              </button>
            </div>
          </div>
        )}

        {/* Form Error Banner */}
        {formError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between text-rose-900 text-xs sm:text-sm font-medium animate-in fade-in duration-200 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-100/50 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* =========================================================
            2. MAIN SPLIT LAYOUT: STREAMLINED FORM (LEFT) + LIVE PREVIEW (RIGHT)
        ========================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* =========================================================
              LEFT COLUMN: 3 INTUITIVE STREAMLINED FORM CARDS (~60%)
          ========================================================== */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-7 space-y-6">

            {/* CARD 1: PROPERTY & RENT */}
            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-[#D9DED7]/90 shadow-[0_4px_24px_rgba(40,95,73,0.03)] space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#F0F2EE]">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#28513D] to-[#19382A] text-white flex items-center justify-center font-black text-xs shadow-xs ring-2 ring-[#28513D]/10">
                  1
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-900 font-display tracking-tight">
                    Property & Rent
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    What is your PG called and what is the starting monthly rent?
                  </p>
                </div>
              </div>

              {/* PG Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="field-name"
                  className={`text-xs font-bold transition-colors ${errors.name && touched.name ? "text-rose-600" : "text-stone-700"
                    }`}
                >
                  PG Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="field-name"
                  type="text"
                  value={name}
                  onBlur={() => handleBlur("name")}
                  onChange={(e) => handleChange("name", e.target.value, setName)}
                  placeholder="e.g. Sunshine Luxury Living PG"
                  className={getInputClass(Boolean(errors.name && touched.name))}
                />
                {errors.name && touched.name && (
                  <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              {/* Accommodation Type (1-Tap Selection) */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-stone-700">
                  Accommodation Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {[
                    { id: "BOYS", label: "Boys PG", icon: <User className="w-4 h-4" /> },
                    { id: "GIRLS", label: "Girls PG", icon: <User className="w-4 h-4" /> },
                    { id: "CO_LIVING", label: "Co-Living", icon: <Users className="w-4 h-4" /> },
                  ].map((t) => {
                    const isSelected = pgType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPgType(t.id as any)}
                        className={`py-2.5 sm:py-3 px-2 sm:px-3 rounded-2xl border text-[11px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-all duration-200 cursor-pointer ${isSelected
                          ? "bg-gradient-to-r from-[#28513D] to-[#19382A] text-white border-[#28513D] shadow-[0_4px_12px_rgba(40,95,73,0.25)] ring-2 ring-[#28513D]/20"
                          : "bg-[#F5F1E8] text-stone-700 border-[#D9DED7] hover:bg-white hover:border-[#D5CBC1] hover:shadow-2xs"
                          }`}
                      >
                        <span className={isSelected ? "text-white" : "text-[#28513D]"}>
                          {t.icon}
                        </span>
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rent Details: Starting Monthly Rent (Required) + Maximum Rent (Optional) */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Starting Rent (Required) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="field-startingRent"
                        className={`text-xs font-bold transition-colors ${
                          errors.startingRent && touched.startingRent
                            ? "text-rose-600"
                            : "text-stone-700"
                        }`}
                      >
                        Starting Monthly Rent <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] text-stone-400 font-medium">₹ / month</span>
                    </div>

                    <div className="relative">
                      <span
                        className={`absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold ${
                          errors.startingRent && touched.startingRent
                            ? "text-rose-500"
                            : "text-stone-500"
                        }`}
                      >
                        ₹
                      </span>
                      <input
                        id="field-startingRent"
                        type="number"
                        min={1000}
                        value={startingRent}
                        onBlur={() => handleBlur("startingRent")}
                        onChange={(e) =>
                          handleChange("startingRent", e.target.value, setStartingRent)
                        }
                        placeholder="8000"
                        className={getInputClass(
                          Boolean(errors.startingRent && touched.startingRent),
                          "pl-9 font-bold text-base text-stone-900"
                        )}
                      />
                    </div>

                    {errors.startingRent && touched.startingRent && (
                      <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.startingRent}</span>
                      </p>
                    )}
                    <p className="text-[10px] text-stone-400">
                      Starting rent amount in ₹ for shared beds
                    </p>
                  </div>

                  {/* Maximum Rent (Optional) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="field-maxRent"
                        className={`text-xs font-bold transition-colors ${
                          errors.maxRent && touched.maxRent
                            ? "text-rose-600"
                            : "text-stone-700"
                        }`}
                      >
                        Maximum Rent <span className="text-[11px] font-normal text-stone-400">(Optional)</span>
                      </label>
                      <span className="text-[11px] text-stone-400 font-medium">₹ / month</span>
                    </div>

                    <div className="relative">
                      <span
                        className={`absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold ${
                          errors.maxRent && touched.maxRent
                            ? "text-rose-500"
                            : "text-stone-500"
                        }`}
                      >
                        ₹
                      </span>
                      <input
                        id="field-maxRent"
                        type="number"
                        min={1000}
                        value={maxRent}
                        onBlur={() => handleBlur("maxRent")}
                        onChange={(e) =>
                          handleChange("maxRent", e.target.value, setMaxRent)
                        }
                        placeholder="e.g. 15000"
                        className={getInputClass(
                          Boolean(errors.maxRent && touched.maxRent),
                          "pl-9 font-bold text-base text-stone-900"
                        )}
                      />
                    </div>

                    {errors.maxRent && touched.maxRent && (
                      <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.maxRent}</span>
                      </p>
                    )}
                    <p className="text-[10px] text-stone-400">
                      Maximum rent amount in ₹ for private/premium rooms
                    </p>
                  </div>
                </div>

                {/* Quick rent chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[11px] text-stone-400 mr-1 font-medium">Quick Starting Presets:</span>
                  {BUDGET_PRESETS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => handleRentPreset(b)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all duration-200 cursor-pointer ${
                        startingRent === b
                          ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs"
                          : "bg-white text-stone-600 border-[#D9DED7] hover:bg-[#F5F1E8] hover:border-[#D5CBC1]"
                      }`}
                    >
                      ₹{Number(b).toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              </div>

              {/* City Selection (Quick 1-Tap City Chips + Autocomplete) */}
              <div className="space-y-3 pt-3 border-t border-[#F0F2EE]">
                <label className="text-xs font-bold text-stone-700">
                  City & Locality <span className="text-rose-500">*</span>
                </label>

                {/* 1-Tap Popular Cities */}
                <div className="flex items-center gap-2 flex-wrap">
                  {POPULAR_CITY_PRESETS.map((c) => {
                    const isSelected = city.toLowerCase() === c.name.toLowerCase();
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleCityPreset(c.name)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${isSelected
                          ? "bg-[#28513D] text-white border-[#28513D] shadow-2xs font-bold"
                          : "bg-[#F5F1E8] text-stone-700 border-[#D9DED7] hover:bg-white hover:border-[#D5CBC1]"
                          }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                  {/* City Input/Datalist */}
                  <div className="sm:col-span-1">
                    <input
                      id="field-city"
                      type="text"
                      list="city-options-list"
                      value={city}
                      onBlur={() => handleBlur("city")}
                      onChange={(e) => handleChange("city", e.target.value, setCity)}
                      placeholder="City..."
                      className={getInputClass(
                        Boolean(errors.city && touched.city),
                        "font-semibold sm:text-xs"
                      )}
                    />
                    <datalist id="city-options-list">
                      {apiCities.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    {errors.city && touched.city && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-1">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  {/* Area / Locality Input */}
                  <div className="sm:col-span-2">
                    <input
                      id="field-locality"
                      type="text"
                      value={locality}
                      onBlur={() => handleBlur("locality")}
                      onChange={(e) =>
                        handleChange("locality", e.target.value, setLocality)
                      }
                      placeholder="Area / Locality (e.g. Baner Road, near Metro)"
                      className={getInputClass(
                        Boolean(errors.locality && touched.locality),
                        "sm:text-xs"
                      )}
                    />
                    {errors.locality && touched.locality && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-1">
                        {errors.locality}
                      </p>
                    )}
                  </div>

                  {/* Optional PIN Code */}
                  <div className="sm:col-span-1">
                    <input
                      id="field-zipCode"
                      type="text"
                      maxLength={6}
                      value={zipCode}
                      onBlur={() => handleBlur("zipCode")}
                      onChange={(e) =>
                        handleChange("zipCode", e.target.value, setZipCode)
                      }
                      placeholder="PIN Code"
                      className={getInputClass(
                        Boolean(errors.zipCode && touched.zipCode),
                        "sm:text-xs"
                      )}
                    />
                    {errors.zipCode && touched.zipCode && (
                      <p className="text-[10px] font-semibold text-rose-600 mt-1">
                        {errors.zipCode}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: ROOMS & AMENITIES */}
            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-[#D9DED7]/90 shadow-[0_4px_24px_rgba(40,95,73,0.03)] space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#F0F2EE]">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#28513D] to-[#19382A] text-white flex items-center justify-center font-black text-xs shadow-xs ring-2 ring-[#28513D]/10">
                  2
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-900 font-display tracking-tight">
                    Rooms & Amenities
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Tap to toggle room options and included facilities
                  </p>
                </div>
              </div>

              {/* Room Sharing Chips */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-stone-700">
                  Available Room Configurations
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ROOM_OPTIONS.map((opt) => {
                    const isSelected = selectedRooms.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleRoom(opt.id)}
                        className={`p-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer ${isSelected
                          ? "bg-gradient-to-b from-[#F2F7F4] to-[#E9F1EC] border-[#28513D] text-[#28513D] shadow-xs font-bold ring-1 ring-[#28513D]/30"
                          : "bg-[#F5F1E8] border-[#D9DED7] text-stone-600 hover:bg-white hover:border-[#D5CBC1] font-medium"
                          }`}
                      >
                        <Bed className={`w-4 h-4 mx-auto mb-1.5 transition-colors ${isSelected ? "text-[#28513D]" : "text-stone-400"}`} />
                        <span className="text-xs block leading-tight">{opt.label}</span>
                        <span className={`text-[10px] mt-0.5 block ${isSelected ? "text-[#28513D]/80" : "text-stone-400"}`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Top Essential Amenities Chips */}
              <div className="space-y-3 pt-3 border-t border-[#F0F2EE]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    Key Facilities Included
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowMoreAmenities(!showMoreAmenities)}
                    className="text-xs font-bold text-[#28513D] hover:text-[#19382A] hover:underline cursor-pointer transition-colors"
                  >
                    {showMoreAmenities ? "Show Fewer" : "+ More Amenities"}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PRIMARY_AMENITIES.map((am) => {
                    const isSelected = selectedAmenities.includes(am.id);
                    return (
                      <button
                        key={am.id}
                        type="button"
                        onClick={() => toggleAmenity(am.id)}
                        className={`py-2.5 px-3 rounded-xl border text-xs flex items-center gap-2 transition-all duration-200 cursor-pointer ${isSelected
                          ? "bg-gradient-to-r from-[#EBF3EE] to-[#E2EEE6] border-[#28513D]/40 text-[#28513D] font-bold shadow-2xs ring-1 ring-[#28513D]/15"
                          : "bg-[#F5F1E8] border-[#D9DED7] text-stone-700 hover:bg-white hover:border-[#D5CBC1] font-medium"
                          }`}
                      >
                        <span className={isSelected ? "text-[#28513D]" : "text-stone-500"}>
                          {am.icon}
                        </span>
                        <span className="truncate">{am.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Expanded Extra Amenities */}
                {showMoreAmenities && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 animate-in fade-in duration-200">
                    {EXTRA_AMENITIES.map((am) => {
                      const isSelected = selectedAmenities.includes(am.id);
                      return (
                        <button
                          key={am.id}
                          type="button"
                          onClick={() => toggleAmenity(am.id)}
                          className={`py-2.5 px-3 rounded-xl border text-xs flex items-center gap-2 transition-all duration-200 cursor-pointer ${isSelected
                            ? "bg-gradient-to-r from-[#EBF3EE] to-[#E2EEE6] border-[#28513D]/40 text-[#28513D] font-bold shadow-2xs ring-1 ring-[#28513D]/15"
                            : "bg-[#F5F1E8] border-[#D9DED7] text-stone-700 hover:bg-white hover:border-[#D5CBC1] font-medium"
                            }`}
                        >
                          <span className={isSelected ? "text-[#28513D]" : "text-stone-500"}>
                            {am.icon}
                          </span>
                          <span className="truncate">{am.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* House Rules & Policies (give rules option for rules) */}
              <div className="space-y-3 pt-4 border-t border-[#F0F2EE]">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <label className="text-xs font-bold text-stone-800 block">
                      House Rules & Guidelines
                    </label>
                    <span className="text-[11px] text-stone-500">
                      Select rules that apply to your PG or add your own custom rules
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#28513D] bg-[#E7EEE8] px-2.5 py-0.5 rounded-md">
                    {selectedRules.length} rules selected
                  </span>
                </div>

                {/* Preset Rule Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRESET_RULES.map((rule) => {
                    const isSelected = selectedRules.includes(rule);
                    return (
                      <button
                        key={rule}
                        type="button"
                        onClick={() => toggleRule(rule)}
                        className={`p-2.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-r from-[#EBF3EE] to-[#E2EEE6] border-[#28513D]/40 text-[#28513D] font-bold shadow-2xs ring-1 ring-[#28513D]/15"
                            : "bg-[#F5F1E8] border-[#D9DED7] text-stone-700 hover:bg-white hover:border-[#D5CBC1] font-medium"
                        }`}
                      >
                        <span className="truncate">{rule}</span>
                        {isSelected ? (
                          <CheckCircle2 className="w-4 h-4 text-[#28513D] shrink-0" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-stone-300 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Rules List (if any added outside presets) */}
                {selectedRules.filter((r) => !PRESET_RULES.includes(r)).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedRules
                      .filter((r) => !PRESET_RULES.includes(r))
                      .map((cr) => (
                        <span
                          key={cr}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#28513D] text-white shadow-2xs"
                        >
                          <span>{cr}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveRule(cr)}
                            className="hover:text-rose-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                {/* Add Custom Rule Input */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customRuleInput}
                    onChange={(e) => setCustomRuleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomRule();
                      }
                    }}
                    placeholder="Add custom rule..."
                    className="flex-1 min-w-0 px-3.5 py-2.5 sm:py-2 rounded-xl border border-[#E5DDD5] bg-[#FBF9F6] text-base sm:text-xs text-stone-800 placeholder:text-stone-400 focus:bg-white focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/10 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomRule}
                    disabled={!customRuleInput.trim()}
                    className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:bg-stone-200 disabled:text-stone-400 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
                  >
                    + Add Rule
                  </button>
                </div>
              </div>

              {/* Description / Additional Details (description string No) */}
              <div className="space-y-1.5 pt-4 border-t border-[#F0F2EE]">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="field-description"
                    className={`text-xs font-bold transition-colors ${
                      errors.description && touched.description
                        ? "text-rose-600"
                        : "text-stone-700"
                    }`}
                  >
                    Description & Additional Details <span className="text-[11px] font-normal text-stone-400">(Optional)</span>
                  </label>
                  <span className="text-[10px] text-stone-400 font-medium">
                    {description.length} / 1000
                  </span>
                </div>
                <textarea
                  id="field-description"
                  rows={3}
                  maxLength={1000}
                  value={description}
                  onBlur={() => handleBlur("description")}
                  onChange={(e) =>
                    handleChange("description", e.target.value, setDescription)
                  }
                  placeholder="Additional details or rules: describe room features, proximity to colleges/IT parks, food menu, deposit or refund terms, quiet hours..."
                  className={getInputClass(
                    Boolean(errors.description && touched.description),
                    "resize-none sm:text-xs leading-relaxed"
                  )}
                />
                {errors.description && touched.description && (
                  <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1 animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.description}</span>
                  </p>
                )}
                <p className="text-[10px] text-stone-400">
                  Optional notes or specifics to help potential residents know what makes your PG special.
                </p>
              </div>
            </div>

            {/* CARD 3: OWNER CONTACT & PHOTOS */}
            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-[#D9DED7]/90 shadow-[0_4px_24px_rgba(40,95,73,0.03)] space-y-5 sm:space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-[#F0F2EE]">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#28513D] to-[#19382A] text-white flex items-center justify-center font-black text-xs shadow-xs ring-2 ring-[#28513D]/10">
                  3
                </div>
                <div>
                  <h2 className="text-base font-bold text-stone-900 font-display tracking-tight">
                    Contact & Photographs
                  </h2>
                  <p className="text-[11px] text-stone-500">
                    Tenants will directly contact you through this verified phone number
                  </p>
                </div>
              </div>

              {/* Owner Name & Mobile in 2 Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Owner Name */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="field-ownerName"
                    className={`text-xs font-bold transition-colors ${errors.ownerName && touched.ownerName ? "text-rose-600" : "text-stone-700"
                      }`}
                  >
                    Owner Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="field-ownerName"
                    type="text"
                    value={ownerName}
                    onBlur={() => handleBlur("ownerName")}
                    onChange={(e) => handleChange("ownerName", e.target.value, setOwnerName)}
                    placeholder="e.g. Rajesh Kumar"
                    className={getInputClass(Boolean(errors.ownerName && touched.ownerName))}
                  />
                  {errors.ownerName && touched.ownerName && (
                    <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.ownerName}</span>
                    </p>
                  )}
                </div>

                {/* Mobile Number */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="field-mobile"
                      className={`text-xs font-bold transition-colors ${
                        errors.mobile && touched.mobile ? "text-rose-600" : "text-stone-700"
                      }`}
                    >
                      10-Digit Mobile Number <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-medium">
                      {mobile.length}/10 digits
                    </span>
                  </div>
                  <div className="relative">
                    <span
                      className={`absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold ${
                        errors.mobile && touched.mobile ? "text-rose-500" : "text-stone-500"
                      }`}
                    >
                      +91
                    </span>
                    <input
                      id="field-mobile"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      value={mobile}
                      onBlur={() => handleBlur("mobile")}
                      onChange={handleMobileChange}
                      onKeyDown={(e) => {
                        if (
                          [
                            "Backspace",
                            "Delete",
                            "ArrowLeft",
                            "ArrowRight",
                            "Tab",
                            "Enter",
                            "Home",
                            "End",
                          ].includes(e.key) ||
                          ((e.ctrlKey || e.metaKey) &&
                            ["a", "c", "v", "x", "z"].includes(e.key.toLowerCase()))
                        ) {
                          return;
                        }
                        if (!/^[0-9]$/.test(e.key)) {
                          e.preventDefault();
                        }
                      }}
                      placeholder="9876543210"
                      className={getInputClass(
                        Boolean(errors.mobile && touched.mobile),
                        "pl-12 font-semibold"
                      )}
                    />
                  </div>
                  {errors.mobile && touched.mobile && (
                    <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 mt-1.5 animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.mobile}</span>
                    </p>
                  )}
                  <p className="text-[10px] text-stone-400">
                    Only 10-digit number allowed (without +91 or leading 0)
                  </p>
                </div>
              </div>

              {/* Photos Dropzone */}
              <div className="space-y-2.5 pt-3 border-t border-[#F0F2EE]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-stone-700">
                    Property Photos <span className="text-[11px] font-normal text-stone-400">(Recommended)</span>
                  </label>
                  <span className="text-[11px] text-stone-400 font-semibold">
                    {photos.length} / 10 added
                  </span>
                </div>

                {photos.length < 10 && (
                  <label
                    htmlFor={fileInputId}
                    className="border-2 border-dashed border-[#D5CBC1] hover:border-[#28513D] bg-gradient-to-b from-[#F5F1E8] to-[#F5F1EB]/50 hover:bg-[#F5F1E8] rounded-2xl p-5 flex items-center justify-center gap-3.5 cursor-pointer transition-all duration-200 group shadow-2xs"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-xs group-hover:scale-105 transition-transform">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <span className="text-xs font-bold text-stone-900 block">
                        Tap to select room & building photographs
                      </span>
                      <span className="text-[10px] text-stone-500 block">
                        JPEG, PNG, WebP up to 10MB each
                      </span>
                    </div>
                    <input
                      id={fileInputId}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/jpg"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                )}

                {/* Previews Thumbnails */}
                {photoPreviews.length > 0 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pt-2 pb-1">
                    {photoPreviews.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative w-16 h-16 rounded-2xl overflow-hidden border border-[#D9DED7] shrink-0 group shadow-2xs"
                      >
                        <img src={src} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-black text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SUBMIT BUTTON BAR */}
            <div className="bg-gradient-to-r from-[#F5F1E8] via-[#FCFAF7] to-[#F4EEE5] rounded-3xl p-4 sm:p-7 border border-[#D9DED7]/90 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="text-left space-y-0.5">
                <span className="text-sm font-bold text-stone-900 block font-display">
                  Publish Your PG on Residoz
                </span>
                <span className="text-xs text-stone-500 block">
                  Reviewed and activated within 24 hours. Zero brokerage forever.
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-2xl bg-gradient-to-r from-[#28513D] to-[#19382A] hover:from-[#19382A] hover:to-[#19382A] disabled:bg-stone-400 text-white font-bold text-sm shadow-[0_6px_20px_rgba(40,95,73,0.25)] hover:shadow-[0_8px_25px_rgba(40,95,73,0.35)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing Listing...</span>
                  </>
                ) : (
                  <>
                    <span>Submit PG for Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* =========================================================
              RIGHT COLUMN: LIVE REAL-TIME PROPERTY CARD PREVIEW (~40%)
          ========================================================== */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">

                <span>Live Marketplace Preview</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/80 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Feed</span>
              </span>
            </div>

            {/* The Live PG Card */}
            <div className="bg-white rounded-3xl border border-[#D9DED7]/90 shadow-[0_8px_30px_rgba(0,0,0,0.06)] overflow-hidden flex flex-col transition-all duration-200 hover:shadow-[0_12px_40px_rgba(40,95,73,0.08)]">
              {/* Photo Area */}
              <div className="relative h-48 w-full bg-gradient-to-br from-[#F5F1E8] via-[#F4EEE5] to-[#EAE3DA] overflow-hidden select-none flex items-center justify-center text-center">
                {photoPreviews.length > 0 ? (
                  <img
                    src={photoPreviews[0]}
                    alt="Cover preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-4 space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-[#D9DED7] text-[#28513D] mx-auto flex items-center justify-center shadow-xs">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-stone-800 block">
                      {name || "Your PG Name"}
                    </span>
                    <span className="text-[10px] text-stone-400 block font-medium">
                      Photos will display here
                    </span>
                  </div>
                )}

                {/* Live Badges */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#28513D] text-white shadow-xs">
                    Community Listing
                  </span>
                </div>

                <div className="absolute top-3 right-3">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/95 backdrop-blur-xs text-stone-800 shadow-xs border border-white/60">
                    {pgType === "BOYS" ? "Boys" : pgType === "GIRLS" ? "Girls" : "Co-Living"}
                  </span>
                </div>
              </div>

              {/* Information Body */}
              <div className="p-5 space-y-3.5">
                <div>
                  <h3 className="text-base font-bold text-stone-900 font-display line-clamp-1">
                    {name.trim() || "Your PG Accommodation"}
                  </h3>
                  <div className="flex items-center gap-1 text-xs text-stone-500 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                    <span className="truncate">
                      {locality.trim() ? `${locality}, ${city}` : city || "Location on Request"}
                    </span>
                  </div>
                </div>

                {/* Price Bar */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#F5F1E8] to-[#F5EFEB] border border-[#EAE3DA] flex items-baseline justify-between shadow-2xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                      Monthly Rent
                    </span>
                    <div className="flex items-baseline gap-1 mt-0.5">
                      <span className="text-xl font-black text-stone-950 font-display">
                        ₹{Number(startingRent || 0).toLocaleString("en-IN")}
                      </span>
                      {maxRent && Number(maxRent) > Number(startingRent) && (
                        <span className="text-sm font-bold text-stone-600">
                          - ₹{Number(maxRent).toLocaleString("en-IN")}
                        </span>
                      )}
                      <span className="text-xs text-stone-500 font-medium"> / mo</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    Zero Brokerage
                  </span>
                </div>

                {/* Description snippet in preview if present */}
                {description.trim() && (
                  <div className="p-2.5 rounded-xl bg-[#FBF9F6] border border-[#EFE8DF] text-[11px] text-stone-600 leading-relaxed line-clamp-2">
                    <span className="font-bold text-stone-800">Details: </span>
                    {description.trim()}
                  </div>
                )}

                {/* Selected Amenities Chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {selectedAmenities.slice(0, 3).map((a) => (
                    <span
                      key={a}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[#F5F1E8] text-stone-700 border border-[#D9DED7]"
                    >
                      <Check className="w-3 h-3 text-[#28513D]" />
                      <span>{a}</span>
                    </span>
                  ))}
                  {selectedAmenities.length > 3 && (
                    <span className="text-[10px] font-semibold text-stone-400 px-1">
                      +{selectedAmenities.length - 3} more
                    </span>
                  )}
                </div>

                {/* Selected Rules in preview if present */}
                {selectedRules.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mr-1">
                      Rules:
                    </span>
                    {selectedRules.slice(0, 2).map((r) => (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#E7EEE8] text-[#28513D] truncate max-w-[140px]"
                      >
                        <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{r}</span>
                      </span>
                    ))}
                    {selectedRules.length > 2 && (
                      <span className="text-[10px] font-semibold text-stone-400">
                        +{selectedRules.length - 2} more
                      </span>
                    )}
                  </div>
                )}

                {/* Footer preview */}
                <div className="pt-3 border-t border-[#F0F2EE] flex items-center justify-between text-xs text-stone-500">
                  <span className="font-medium truncate">
                    Host: {ownerName.trim() || "Property Owner"}
                  </span>
                  <span className="font-bold text-[#28513D] shrink-0 hover:underline cursor-pointer">
                    View Details →
                  </span>
                </div>
              </div>
            </div>

            {/* Why Residoz Perks Card */}
            <div className="p-5 rounded-3xl bg-white border border-[#D9DED7]/90 space-y-3 shadow-2xs">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-700 block">
                Why PG Owners Choose Residoz
              </span>
              <ul className="space-y-2 text-xs text-stone-600">
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#28513D]" />
                  </div>
                  <span>100% Free listing with no hidden subscription fees</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#28513D]" />
                  </div>
                  <span>Direct tenant inquiries on your mobile or WhatsApp</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-[#E7EEE8] text-[#28513D] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#28513D]" />
                  </div>
                  <span>Active discovery across top colleges and tech parks</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListYourPgPage;

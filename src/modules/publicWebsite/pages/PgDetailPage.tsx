import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Bed,
  CheckCircle2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Building,
  Building2,
  AlertCircle,
  Copy,
  Check,
  Share2,
  Heart,
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Wifi,
  Wind,
  Utensils,
  Car,
  Zap,
  Tv,
  Sparkles,
  Users,
  User,
  Shield,
  Home,
  CheckCircle,
  Flame,
} from "lucide-react";
import { useGetPublicPgByIdQuery } from "../api/publicPgApi";
import { SimilarPgsSection } from "../components/explore/SimilarPgsSection";
import { RealTimeBedBadge } from "../components/common/RealTimeBedBadge";
import { WhatsAppIcon } from "../../../components/common/WhatsAppIcon";
import { getWhatsAppInquiryUrl } from "../utils/whatsappUtils";
import { getBedAvailabilityStatus } from "../utils/bedAvailabilityUtils";
import { SeoHead, SITE_URL } from "../../../components/common/SeoHead";

export const PgDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, error } = useGetPublicPgByIdQuery(id || "");
  const pg = data?.data;

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [amenitiesExpanded, setAmenitiesExpanded] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const galleryTouchStartX = React.useRef<number | null>(null);
  const lightboxTouchStartX = React.useRef<number | null>(null);

  // Automatically scroll to top whenever the selected property ID changes
  React.useEffect(() => {
    document.getElementById("public-scroll-container")?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  // Strictly use actual property images from backend. Zero hardcoded Unsplash fallback images.
  const rawPhotos =
    pg?.photos && Array.isArray(pg.photos) && pg.photos.length > 0
      ? pg.photos
      : (pg as any)?.images && Array.isArray((pg as any)?.images)
      ? (pg as any)?.images
      : [];
  const photos: string[] = rawPhotos.filter(
    (p: any): p is string => typeof p === "string" && p.trim().length > 0
  );
  const photoCount = photos.length;

  const handleCopyAddress = () => {
    if (!pg?.address) return;
    const full = [
      pg.address.street,
      pg.address.city,
      pg.address.state,
      pg.address.zipCode,
    ]
      .filter(Boolean)
      .join(", ");
    navigator.clipboard.writeText(full || pg.address.city);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const nextSlide = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (photoCount > 1) {
      setActivePhotoIdx((prev) => (prev + 1) % photoCount);
    }
  };

  const prevSlide = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (photoCount > 1) {
      setActivePhotoIdx((prev) => (prev - 1 + photoCount) % photoCount);
    }
  };

  const prevLightboxPhoto = React.useCallback(() => {
    if (photoCount > 1) {
      setActivePhotoIdx((prev) => (prev - 1 + photoCount) % photoCount);
    }
  }, [photoCount]);

  const nextLightboxPhoto = React.useCallback(() => {
    if (photoCount > 1) {
      setActivePhotoIdx((prev) => (prev + 1) % photoCount);
    }
  }, [photoCount]);

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowLeft") prevLightboxPhoto();
      else if (e.key === "ArrowRight") nextLightboxPhoto();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, prevLightboxPhoto, nextLightboxPhoto]);

  // Property name fallback
  const propertyName = pg?.name || pg?.pgName || "PG Accommodation";

  // Real backend pricing data
  const startingRent =
    pg?.pricing?.startingRent ??
    (pg as any)?.startingRent ??
    (pg as any)?.rent;
  const maxRent = pg?.pricing?.maxRent ?? (pg as any)?.maxRent;
  const depositAmount =
    pg?.pricing?.deposit ??
    pg?.pricing?.securityDeposit ??
    (pg as any)?.deposit ??
    (pg as any)?.securityDeposit;

  // Real backend occupancy data
  const availableBeds = pg?.occupancy?.availableBeds ?? (pg as any)?.availableBeds;
  const totalBeds = pg?.occupancy?.totalBeds ?? (pg as any)?.totalBeds;

  // Source & Verification handling strictly following backend data
  const source = pg?.source || ((pg as any)?.claimedTenant ? "VERIFIED_PARTNER" : "FREE_LISTING");
  const isVerified = Boolean((pg as any)?.isVerified || (pg as any)?.verified);
  const isPartner = source === "VERIFIED_PARTNER";
  const isCommunity = source === "FREE_LISTING";

  // Contact details
  const phone =
    pg?.contactMobile ||
    pg?.contact?.contactMobile ||
    pg?.contact?.phone ||
    pg?.contact?.mobile ||
    pg?.tenant?.contactMobile ||
    (pg as any)?.mobile ||
    (pg as any)?.mobileNumber ||
    (pg as any)?.phone;
  const email = pg?.contact?.email || (pg as any)?.email;
  const hostName =
    pg?.tenant?.name ||
    pg?.ownerName ||
    pg?.contact?.ownerName ||
    (pg as any)?.ownerName;

  // Real-time bed availability & urgency status
  const bedStatus = getBedAvailabilityStatus(pg);

  // WhatsApp click-to-chat inquiry URL - must be called before conditional returns to obey React Rules of Hooks
  const whatsappUrl = React.useMemo(
    () =>
      getWhatsAppInquiryUrl({
        phone,
        propertyName,
        propertyCode: pg?.tenant?.code,
        city: pg?.address?.city || (pg as any)?.city,
        startingRent: typeof startingRent === "number" ? startingRent : undefined,
      }),
    [phone, propertyName, pg?.tenant?.code, pg?.address?.city, (pg as any)?.city, startingRent]
  );

  // Dynamic room options strictly from backend (supports partner & free community formats)
  const roomTypesList: string[] =
    pg?.roomOptions?.roomTypes && pg.roomOptions.roomTypes.length > 0
      ? pg.roomOptions.roomTypes
      : (pg as any)?.roomSharingOptions && (pg as any).roomSharingOptions.length > 0
      ? (pg as any).roomSharingOptions.map((r: any) =>
          typeof r === "string" ? r : r.sharingType ? `${r.sharingType.replace(/_/g, " ")} Sharing` : "Room Option"
        )
      : (pg as any)?.roomTypes && (pg as any).roomTypes.length > 0
      ? (pg as any).roomTypes
      : (pg?.roomOptions?.sharingOptions || []).map((s) => `${s} Sharing`);

  const hasRoomTypes = roomTypesList.length > 0;

  // Detailed room sharing options resolving real bed counts & pricing - must be called before conditional returns
  const detailedRoomOptions = React.useMemo(() => {
    if (Array.isArray(pg?.roomSharingOptions) && pg.roomSharingOptions.length > 0) {
      return pg.roomSharingOptions.map((opt: any) => {
        const typeName =
          typeof opt === "string"
            ? opt
            : opt.sharingType
            ? `${opt.sharingType.replace(/_/g, " ")} Sharing`
            : "Room Option";
        return {
          name: typeName,
          rent: typeof opt.rent === "number" ? opt.rent : startingRent,
          deposit: typeof opt.deposit === "number" ? opt.deposit : depositAmount,
          availableBeds: typeof opt.availableBeds === "number" ? opt.availableBeds : undefined,
          totalBeds: typeof opt.totalBeds === "number" ? opt.totalBeds : undefined,
        };
      });
    }

    return roomTypesList.map((roomType) => ({
      name: roomType,
      rent: startingRent,
      deposit: depositAmount,
      availableBeds: undefined,
      totalBeds: undefined,
    }));
  }, [pg?.roomSharingOptions, roomTypesList, startingRent, depositAmount]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FDFCF8] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-pulse space-y-6">
          <div className="h-5 bg-gray-200 rounded-md w-64" />
          <div className="space-y-2">
            <div className="h-8 bg-gray-200 rounded-lg w-2/5" />
            <div className="h-4 bg-gray-200 rounded-md w-1/4" />
          </div>
          {/* 2-column Hero Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 pt-2">
            <div className="h-[420px] bg-gray-200 rounded-3xl" />
            <div className="h-[420px] bg-gray-200 rounded-3xl" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-32 bg-gray-200 rounded-2xl" />
              <div className="h-48 bg-gray-200 rounded-2xl" />
              <div className="h-48 bg-gray-200 rounded-2xl" />
            </div>
            <div className="h-96 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !pg) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-[#FDFCF8] px-4">
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-[#D9DED7] text-center max-w-md shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 flex items-center justify-center mx-auto text-rose-600">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 font-display">
              Property Not Found
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              {(error as any)?.data?.message ||
                "This PG listing might have been unlisted, moved, or is temporarily unavailable."}
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to PG Directory</span>
          </Link>
        </div>
      </div>
    );
  }

  // PG Type label
  const getGenderLabel = (type?: string) => {
    switch (type) {
      case "BOYS":
        return { label: "Boys PG", icon: <User className="w-3.5 h-3.5 text-blue-600" /> };
      case "GIRLS":
        return { label: "Girls PG", icon: <User className="w-3.5 h-3.5 text-pink-600" /> };
      case "CO_LIVING":
      default:
        return { label: "Co-Living", icon: <Users className="w-3.5 h-3.5 text-teal-600" /> };
    }
  };

  const genderInfo = getGenderLabel(pg.pgType);

  // Address formatting from real backend data
  const locationString = [
    pg.address?.street,
    pg.address?.city,
    pg.address?.state,
    pg.address?.zipCode,
  ]
    .filter(Boolean)
    .join(", ");

  // Dynamic amenity icon mapping for genuine amenities
  const getAmenityDetails = (amenity: string) => {
    const lower = amenity.toLowerCase();
    if (lower.includes("wifi")) return { label: "High-Speed WiFi", icon: <Wifi className="w-4 h-4" /> };
    if (lower.includes("ac")) return { label: "Air Conditioning", icon: <Wind className="w-4 h-4" /> };
    if (lower.includes("food") || lower.includes("mess")) return { label: "Homely Food / Meals", icon: <Utensils className="w-4 h-4" /> };
    if (lower.includes("power") || lower.includes("backup")) return { label: "Power Backup", icon: <Zap className="w-4 h-4" /> };
    if (lower.includes("parking")) return { label: "Vehicle Parking", icon: <Car className="w-4 h-4" /> };
    if (lower.includes("tv")) return { label: "Television", icon: <Tv className="w-4 h-4" /> };
    if (lower.includes("cctv") || lower.includes("security")) return { label: "CCTV Surveillance", icon: <Shield className="w-4 h-4" /> };
    if (lower.includes("clean") || lower.includes("housekeeping")) return { label: "Daily Cleaning", icon: <Sparkles className="w-4 h-4" /> };
    if (lower.includes("lift")) return { label: "Elevator / Lift", icon: <Building className="w-4 h-4" /> };
    return { label: amenity, icon: <CheckCircle2 className="w-4 h-4" /> };
  };

  const pgCity = pg.address?.city || "";
  const pgLocation = pg.address?.location || pg.address?.landmark || "";
  const pgImages = pg.photos?.length ? pg.photos : pg.images || [];
  const canonicalId = pg._id || id || "";

  const seoTitle = pgCity
    ? `${propertyName} in ${pgCity} | Residoz`
    : `${propertyName} | Residoz`;

  const seoDescription =
    pg.description?.trim() ||
    `${propertyName}${pgLocation ? ` near ${pgLocation}` : ""}${pgCity ? `, ${pgCity}` : ""}. ${pg.pgType ? `${pg.pgType.replace("_", "-")} PG` : "PG accommodation"}${startingRent ? ` starting at ₹${startingRent}/month` : ""}. View amenities, room sharing options, and real-time bed availability on Residoz.`;

  const pgJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: propertyName,
    description: seoDescription,
    url: `${SITE_URL}/pgs/${canonicalId}`,
    ...(pgImages.length > 0 && { image: pgImages }),
    ...(startingRent !== undefined && { priceRange: `₹${startingRent}+ / month` }),
    ...(pg.address && {
      address: {
        "@type": "PostalAddress",
        ...(pg.address.street && { streetAddress: pg.address.street }),
        ...(pg.address.city && { addressLocality: pg.address.city }),
        ...(pg.address.state && { addressRegion: pg.address.state }),
        ...(pg.address.zipCode && { postalCode: pg.address.zipCode }),
        addressCountry: pg.address.country || "IN",
      },
    }),
    ...(pg.amenities?.length > 0 && {
      amenityFeature: pg.amenities.map((amenity) => ({
        "@type": "LocationFeatureSpecification",
        name: amenity,
        value: true,
      })),
    }),
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] pt-5 pb-24 sm:pt-8 lg:pb-10">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        canonicalPath={`/pgs/${canonicalId}`}
        ogType="place"
        ogImage={pgImages[0]}
        jsonLd={pgJsonLd}
      />
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {/* 1. TOP BREADCRUMB & HEADER ACTIONS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <nav className="flex items-center flex-wrap gap-1.5 text-xs text-gray-500 font-medium">
            <Link to="/" className="hover:text-[#28513D] flex items-center gap-1 transition-colors">
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <Link to="/explore" className="hover:text-[#28513D] transition-colors">
              Explore PGs
            </Link>
            {pg.address?.city && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
                <Link
                  to={`/explore?city=${encodeURIComponent(pg.address.city)}`}
                  className="hover:text-[#28513D] transition-colors"
                >
                  {pg.address.city}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-semibold text-gray-900 truncate max-w-[180px] sm:max-w-xs">
              {propertyName}
            </span>
          </nav>

          {/* Quick utility actions */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-700 hover:bg-[#F5F1E8] shadow-2xs transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-gray-500" />}
              <span>{copiedLink ? "Link Copied" : "Share"}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyAddress}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-white border border-[#D9DED7] text-xs font-semibold text-gray-700 hover:bg-[#F5F1E8] shadow-2xs transition-colors"
            >
              {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
              <span>{copiedAddress ? "Address Copied" : "Copy Address"}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFavorite(!isFavorite)}
              aria-label="Save to Wishlist"
              className="p-2 rounded-xl bg-white border border-[#D9DED7] text-gray-700 hover:bg-[#F5F1E8] shadow-2xs transition-colors"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${isFavorite ? "fill-rose-500 text-rose-500" : "text-gray-600 hover:text-rose-500"
                  }`}
              />
            </button>
          </div>
        </div>

        {/* 2. PROPERTY HEADER */}
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-display">
            {propertyName}
          </h1>

          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-600 font-medium">
            <MapPin className="w-4 h-4 text-[#28513D] shrink-0" />
            <span>{locationString}</span>
          </div>
        </div>

        {/* 3. HERO SECTION: LEFT (IMPORTANT INFO CARD) + RIGHT (IMAGE GALLERY SECTION) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          {/* LEFT: CARD WITH ONLY IMPORTANT INFORMATION (~50% width: lg:col-span-6) */}
          <div className="order-2 lg:order-1 lg:col-span-6 bg-white rounded-3xl p-5 sm:p-7 border border-[#D9DED7] shadow-xs space-y-5 flex flex-col justify-between">
            {/* Badges Header */}
            <div className="flex flex-wrap items-center gap-2">
              {pg.pgType && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#F5F1E8] text-gray-800 border border-[#D9DED7]">
                  {genderInfo.icon}
                  <span>{genderInfo.label}</span>
                </span>
              )}

              {/* Real-Time Bed Availability Badge with live urgency / move-in indicators */}
              <RealTimeBedBadge pg={pg} size="md" />

              {isPartner && isVerified && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Partner Property</span>
                </span>
              )}

              {isCommunity && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#F5F1E8] text-gray-700 border border-[#D9DED7]">
                  <Building2 className="w-3.5 h-3.5 text-[#28513D]" />
                  <span>Community Listing</span>
                </span>
              )}

              {!isPartner && !isCommunity && isVerified && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Property</span>
                </span>
              )}
            </div>

            {/* Monthly Rent & Security Deposit Box */}
            <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block">
                Monthly Rent
              </span>
              <div className="flex items-baseline gap-1">
                {typeof startingRent === "number" ? (
                  <>
                    <span className="text-3xl font-black text-gray-900 font-display tracking-tight">
                      ₹{startingRent.toLocaleString("en-IN")}
                    </span>
                    {typeof maxRent === "number" && maxRent > startingRent ? (
                      <span className="text-sm font-bold text-gray-600">
                        - ₹{maxRent.toLocaleString("en-IN")}
                      </span>
                    ) : null}
                    <span className="text-xs font-semibold text-gray-500">/ month</span>
                  </>
                ) : (
                  <span className="text-xl font-bold text-gray-900 font-display">Contact for Price</span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-600 pt-2 border-t border-[#D9DED7]">
                <span>Security Deposit</span>
                <span className="font-bold text-gray-800">
                  {typeof depositAmount === "number" && depositAmount > 0
                    ? `₹${depositAmount.toLocaleString("en-IN")}`
                    : "As per host agreement"}
                </span>
              </div>
            </div>

            {/* Core Important Information Highlights (2x2 Grid) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-white border border-[#D9DED7] shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">Accommodation</span>
                <span className="text-xs font-bold text-gray-800 truncate block mt-0.5">{genderInfo.label}</span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#D9DED7] shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">Beds Available</span>
                <span className="text-xs font-bold text-gray-800 truncate block mt-0.5">
                  {typeof availableBeds === "number"
                    ? `${availableBeds}${typeof totalBeds === "number" && totalBeds > 0 ? ` / ${totalBeds}` : ""} Vacant`
                    : "Inquire"}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#D9DED7] shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">Total Rooms</span>
                <span className="text-xs font-bold text-gray-800 truncate block mt-0.5">
                  {typeof pg.roomOptions?.totalRooms === "number" ? `${pg.roomOptions.totalRooms} Rooms` : "Multi-Room PG"}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white border border-[#D9DED7] shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-gray-400 block">House Timings</span>
                <span className="text-xs font-bold text-gray-800 truncate block mt-0.5">
                  {pg.checkInTime ? `In ${pg.checkInTime}` : "Flexible Timings"}
                </span>
              </div>
            </div>

            {/* Location with Copy Address Action */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF]">
              <div className="flex items-center gap-2 min-w-0">
                <MapPin className="w-4 h-4 text-[#28513D] shrink-0" />
                <span className="text-xs text-gray-700 truncate font-medium">{locationString}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#D9DED7] text-[11px] font-bold text-gray-700 hover:bg-gray-50 shrink-0 transition-colors shadow-2xs cursor-pointer"
              >
                {copiedAddress ? "Copied" : "Copy"}
              </button>
            </div>

            {/* Quick Contact Actions: Call + WhatsApp + Email */}
            <div className="flex items-center gap-2 pt-1 flex-wrap sm:flex-nowrap">
              {phone ? (
                <a
                  href={`tel:${phone}`}
                  className="flex-1 min-w-[160px] min-h-[44px] flex items-center justify-center gap-2 py-3 px-3.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-xs transition-all hover:shadow-md active:scale-98"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span className="truncate">Call Host ({phone})</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="flex-1 min-w-[160px] min-h-[44px] flex items-center justify-center gap-2 py-3 px-3.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-xs transition-all"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Contact Host</span>
                </button>
              )}

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-4 min-h-[44px] rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold shadow-xs transition-all hover:shadow-md active:scale-98 shrink-0 cursor-pointer"
                  title="Direct WhatsApp chat with pre-filled property details"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}

              {email && (
                <a
                  href={`mailto:${email}?subject=Enquiry regarding ${encodeURIComponent(pg.name)}`}
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-3.5 min-h-[44px] rounded-xl bg-[#F5F1E8] hover:bg-[#F0F2EE] text-[#28513D] border border-[#D9DED7] text-xs font-bold transition-all shrink-0"
                >
                  <Mail className="w-4 h-4" />
                  <span className="hidden sm:inline">Enquiry</span>
                </a>
              )}
            </div>
          </div>

          {/* RIGHT: IMAGE SECTION IN RIGHT CORNER UNDER PG NAME (~50% width: lg:col-span-6) */}
          <div className="order-1 lg:order-2 lg:col-span-6 space-y-3">
            {photoCount === 0 ? (
              /* Graceful Missing Images State */
              <div className="w-full h-64 sm:h-96 lg:h-[430px] rounded-3xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 rounded-2xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-2xs mb-3">
                  <Building2 className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-gray-800 font-display">No Photographs Uploaded</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-sm leading-relaxed">
                  The property host has not uploaded photos for this listing yet. You can contact the owner directly to inquire or schedule an in-person visit.
                </p>
              </div>
            ) : (
              <>
                {/* Main Sliding Viewport */}
                <div
                  className="relative h-64 sm:h-[380px] lg:h-[420px] w-full rounded-3xl overflow-hidden bg-gray-950 border border-[#D9DED7] shadow-xs select-none group touch-pan-y"
                  onTouchStart={(e) => {
                    galleryTouchStartX.current = e.touches[0].clientX;
                  }}
                  onTouchEnd={(e) => {
                    if (galleryTouchStartX.current === null || photoCount <= 1) return;
                    const diff = galleryTouchStartX.current - e.changedTouches[0].clientX;
                    if (Math.abs(diff) > 40) {
                      if (diff > 0) nextSlide();
                      else prevSlide();
                    }
                    galleryTouchStartX.current = null;
                  }}
                >
                  {/* Sliding Track */}
                  <div
                    className="flex h-full w-full transition-transform duration-500 ease-out"
                    style={{ transform: `translateX(-${activePhotoIdx * 100}%)` }}
                  >
                    {photos.map((src, index) => (
                      <div
                        key={index}
                        onClick={() => setLightboxOpen(true)}
                        className="w-full h-full shrink-0 relative cursor-pointer overflow-hidden"
                      >
                        <img
                          src={src}
                          alt={`${pg.name} - Photo ${index + 1}`}
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700 ease-out"
                          loading={index === 0 ? "eager" : "lazy"}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10 pointer-events-none" />
                      </div>
                    ))}
                  </div>

                  {/* Top Action Overlay: Counter and Fullscreen button */}
                  <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-black/60 backdrop-blur-md text-white shadow-md">
                      {activePhotoIdx + 1} / {photoCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-white/95 hover:bg-white text-gray-900 shadow-md backdrop-blur-xs flex items-center gap-1.5 transition-all hover:scale-102 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#28513D]" />
                      <span className="hidden sm:inline">Fullscreen</span>
                    </button>
                  </div>

                  {/* Navigation Arrows for multi-photo */}
                  {photoCount > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevSlide}
                        aria-label="Previous photo"
                        className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>
                      <button
                        type="button"
                        onClick={nextSlide}
                        aria-label="Next photo"
                        className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 hover:bg-white text-gray-800 shadow-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                      </button>
                    </>
                  )}

                  {/* Bottom Carousel Dots */}
                  {photoCount > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 sm:gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full pointer-events-auto">
                      {photos.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActivePhotoIdx(i)}
                          aria-label={`Go to slide ${i + 1}`}
                          className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer ${
                            activePhotoIdx === i
                              ? "w-5 sm:w-6 bg-white shadow-xs"
                              : "w-1.5 sm:w-2 bg-white/50 hover:bg-white/80"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Thumbnail Strip for quick jumping between images */}
                {photoCount > 1 && (
                  <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 custom-scrollbar">
                    {photos.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        aria-label={`View photo ${idx + 1}`}
                        className={`relative h-14 w-20 sm:h-16 sm:w-24 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                          activePhotoIdx === idx
                            ? "border-[#28513D] ring-2 ring-[#28513D]/30 scale-102 shadow-sm opacity-100"
                            : "border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={src}
                          alt={`${pg.name} thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* 5. MAIN CONTENT TWO-COLUMN LAYOUT (68% Content, 32% Sticky Panel) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: ~68% (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-5 sm:space-y-8">
            {/* Description */}
            {pg.description && (
              <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#D9DED7] shadow-xs space-y-3">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 font-display">
                  About this Property
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {pg.description}
                </p>
              </div>
            )}

            {/* Room & Sharing Options */}
            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#D9DED7] shadow-xs space-y-5">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 font-display">
                  Room & Sharing Options
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Compare available room configurations and individual sharing options.
                </p>
              </div>

              {hasRoomTypes ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                  {detailedRoomOptions.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] space-y-3 flex flex-col justify-between hover:border-[#28513D]/30 transition-all shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                            {item.name}
                          </span>
                          <Bed className="w-4 h-4 text-[#28513D]" />
                        </div>

                        {/* Real-Time Room Availability Tag */}
                        {item.availableBeds !== undefined ? (
                          item.availableBeds > 0 ? (
                            <span
                              className={`inline-flex items-center gap-1 mt-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                item.availableBeds <= 2
                                  ? "bg-[#FFF3E0] text-[#9A3412] border border-[#FED7AA]"
                                  : "bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE]"
                              }`}
                            >
                              {item.availableBeds <= 2 && (
                                <Flame className="w-3 h-3 text-[#EA580C] shrink-0" />
                              )}
                              <span>
                                {item.availableBeds === 1
                                  ? "Only 1 Bed Left!"
                                  : `${item.availableBeds} Beds Vacant`}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                              Fully Occupied
                            </span>
                          )
                        ) : (
                          <span className="inline-block mt-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            Available for Occupancy
                          </span>
                        )}

                        <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                          Equipped with bed, mattress, personal wardrobe & study area.
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#D9DED7]">
                        <span className="text-[10px] uppercase font-bold text-gray-400 block">
                          Monthly Rent
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-base font-extrabold text-[#28513D] font-display">
                            {typeof item.rent === "number"
                              ? `₹${item.rent.toLocaleString("en-IN")}`
                              : "On request"}
                          </span>
                          <span className="text-xs text-gray-500"> / mo</span>
                        </div>

                        {whatsappUrl && (
                          <a
                            href={
                              getWhatsAppInquiryUrl({
                                phone,
                                propertyName,
                                propertyCode: pg?.tenant?.code,
                                city: pg?.address?.city || (pg as any)?.city,
                                startingRent: typeof item.rent === "number" ? item.rent : undefined,
                                sharingType: item.name,
                              }) || whatsappUrl
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2.5 w-full py-1.5 px-3 rounded-xl bg-white hover:bg-[#25D366] text-[#1E7E34] hover:text-white border border-[#25D366]/40 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer"
                            title={`Inquire about ${item.name} on WhatsApp`}
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                            <span>Inquire this Room</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] text-xs text-gray-600 leading-relaxed">
                  Room options and sharing configurations are available upon enquiry. Contact the property host directly to check current vacancies for single, double or multiple sharing rooms.
                </div>
              )}
            </div>

            {/* Amenities & Facilities (Collapsible Accordion Section) */}
            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#D9DED7] shadow-xs transition-all duration-200">
              <button
                type="button"
                onClick={() => setAmenitiesExpanded(!amenitiesExpanded)}
                aria-expanded={amenitiesExpanded}
                aria-controls="amenities-content"
                className="w-full flex items-center justify-between text-left group focus:outline-hidden cursor-pointer"
              >
                <div className="space-y-1 pr-4">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900 font-display group-hover:text-[#28513D] transition-colors">
                    Amenities & Facilities
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    WiFi, Food, AC and other available facilities
                  </p>
                </div>

                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    amenitiesExpanded
                      ? "bg-[#E7EEE8] text-[#28513D]"
                      : "bg-[#F5F1E8] text-gray-500 border border-[#EFE8DF] group-hover:border-[#28513D]/40 group-hover:text-[#28513D]"
                  }`}
                >
                  {amenitiesExpanded ? (
                    <ChevronUp className="w-5 h-5 transition-transform" />
                  ) : (
                    <ChevronDown className="w-5 h-5 transition-transform" />
                  )}
                </div>
              </button>

              <div
                id="amenities-content"
                className={`grid transition-all duration-300 ease-in-out ${
                  amenitiesExpanded
                    ? "grid-rows-[1fr] opacity-100 pt-5 border-t border-[#F0F2EE] mt-5"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden space-y-4">
                  {pg.amenities && pg.amenities.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      {pg.amenities.map((amenity, idx) => {
                        const info = getAmenityDetails(amenity);
                        return (
                          <div
                            key={idx}
                            className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] transition-colors hover:bg-white"
                          >
                            <div className="w-8 h-8 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0 shadow-2xs">
                              {info.icon}
                            </div>
                            <span className="text-xs font-bold text-gray-800">{info.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 pt-1">Standard amenities available as confirmed by host.</p>
                  )}
                </div>
              </div>
            </div>

            {/* House Rules & Policies (Collapsible Accordion Section) */}
            <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#D9DED7] shadow-xs transition-all duration-200">
              <button
                type="button"
                onClick={() => setRulesExpanded(!rulesExpanded)}
                aria-expanded={rulesExpanded}
                aria-controls="rules-content"
                className="w-full flex items-center justify-between text-left group focus:outline-hidden cursor-pointer"
              >
                <div className="space-y-1 pr-4">
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900 font-display group-hover:text-[#28513D] transition-colors">
                    House Rules & Policies
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Check-in, check-out and property guidelines
                  </p>
                </div>

                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    rulesExpanded
                      ? "bg-[#E7EEE8] text-[#28513D]"
                      : "bg-[#F5F1E8] text-gray-500 border border-[#EFE8DF] group-hover:border-[#28513D]/40 group-hover:text-[#28513D]"
                  }`}
                >
                  {rulesExpanded ? (
                    <ChevronUp className="w-5 h-5 transition-transform" />
                  ) : (
                    <ChevronDown className="w-5 h-5 transition-transform" />
                  )}
                </div>
              </button>

              <div
                id="rules-content"
                className={`grid transition-all duration-300 ease-in-out ${
                  rulesExpanded
                    ? "grid-rows-[1fr] opacity-100 pt-5 border-t border-[#F0F2EE] mt-5"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden space-y-5 pt-1">
                  {/* Check-in / Check-out timing cards (only show if data present) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-gray-500 block">Check-in Time</span>
                        <span className="text-sm font-bold text-gray-900">
                          {pg.checkInTime || "Flexible / On Request"}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold text-gray-500 block">Check-out Time</span>
                        <span className="text-sm font-bold text-gray-900">
                          {pg.checkOutTime || "Standard Notice Period"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rules List */}
                  {pg.rules && pg.rules.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-700">Property Guidelines:</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700">
                        {pg.rules.map((rule, idx) => (
                          <div key={idx} className="flex items-start gap-2 p-2.5 rounded-xl bg-white border border-[#D9DED7]/70">
                            <CheckCircle className="w-3.5 h-3.5 text-[#28513D] shrink-0 mt-0.5" />
                            <span>{rule}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Location & Accessibility */}

          </div>

          {/* RIGHT COLUMN: ~32% (lg:col-span-4) - STICKY ENQUIRY / CONTACT PANEL (HIGHEST PRIORITY) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="lg:sticky lg:top-24 bg-white rounded-3xl p-5 sm:p-7 border border-[#D9DED7] shadow-md space-y-5">
              {/* 1. Monthly Rent (Prominent) */}
              <div className="pb-4 border-b border-[#D9DED7]">
                <span className="text-[11px] uppercase font-bold tracking-wider text-gray-400 block">
                  Monthly Rent
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  {typeof startingRent === "number" ? (
                    <>
                      <span className="text-3xl font-black text-gray-900 font-display tracking-tight">
                        ₹{startingRent.toLocaleString("en-IN")}
                      </span>
                      {typeof maxRent === "number" && maxRent > startingRent ? (
                        <span className="text-sm font-bold text-gray-600">
                          - ₹{maxRent.toLocaleString("en-IN")}
                        </span>
                      ) : null}
                      <span className="text-xs font-semibold text-gray-500">/ month</span>
                    </>
                  ) : (
                    <span className="text-xl font-bold text-gray-900 font-display">Contact for Price</span>
                  )}
                </div>

                {/* 2. Security Deposit (Secondary) */}
                <div className="flex items-center justify-between text-xs text-gray-600 mt-3 pt-3 border-t border-[#F0F2EE]">
                  <span>Security Deposit</span>
                  <span className="font-bold text-gray-800">
                    {typeof depositAmount === "number" && depositAmount > 0
                      ? `₹${depositAmount.toLocaleString("en-IN")}`
                      : "As per host agreement"}
                  </span>
                </div>

                {/* 3. Applicable Maintenance / Additional Charges */}
                <div className="flex items-center justify-between text-xs text-gray-600 mt-1.5">
                  <span>Maintenance / Charges</span>
                  <span className="font-semibold text-emerald-700">Included in Rent</span>
                </div>
              </div>

              {/* 4. Real-Time Bed Availability Status (Live Sync) */}
              {bedStatus.hasData ? (
                <div
                  className={`p-3.5 rounded-2xl flex items-center gap-3 border transition-all ${
                    bedStatus.badgeTone === "urgent"
                      ? "bg-[#FFF3E0] border-[#FED7AA] text-[#9A3412]"
                      : bedStatus.badgeTone === "available"
                      ? "bg-[#EAF4EF] border-[#C5DCCE] text-[#28513D]"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {bedStatus.badgeTone === "urgent" ? (
                    <Flame className="w-5 h-5 text-[#EA580C] shrink-0 animate-bounce" />
                  ) : (
                    <Bed className="w-5 h-5 text-[#28513D] shrink-0" />
                  )}
                  <div className="text-xs leading-tight min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold block text-sm tracking-tight">
                        {bedStatus.statusLabel}
                      </span>
                      {isPartner && (
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/90 border border-current shadow-2xs">
                          LIVE PMS
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] opacity-85 block mt-0.5">
                      {bedStatus.subLabel}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] flex items-center gap-2.5 text-xs text-gray-600">
                  <Bed className="w-4 h-4 text-[#28513D] shrink-0" />
                  <span>Occupancy details available directly from host</span>
                </div>
              )}

              {/* 5. Owner Information */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  Property Host
                </span>
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF]">
                  <div className="w-10 h-10 rounded-xl bg-[#E7EEE8] text-[#28513D] font-bold text-sm flex items-center justify-center shrink-0 font-display">
                    {(hostName || "R").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {hostName || (isPartner ? "Verified PG Operator" : "Direct PG Host")}
                    </span>
                    {pg.tenant?.code && (
                      <span className="text-[10px] font-mono text-gray-500">
                        Code: {pg.tenant.code}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* 6. Contact Actions: Call + WhatsApp + Email + Copy Address */}
              <div className="space-y-2.5 pt-1">
                {/* Contact PG Owner via Phone (Primary Button) */}
                {phone ? (
                  <a
                    href={`tel:${phone}`}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-xs transition-all hover:shadow-md active:scale-98"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call PG Owner ({phone})</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-xs transition-all"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Contact Host for Visit</span>
                  </button>
                )}

                {/* WhatsApp Chat Action (High Conversion) */}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold shadow-xs transition-all hover:shadow-md active:scale-98 cursor-pointer"
                    title="Direct WhatsApp chat with pre-filled property details"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    <span>Chat on WhatsApp</span>
                  </a>
                )}

                {/* Send Enquiry via Email */}
                {email ? (
                  <a
                    href={`mailto:${email}?subject=Enquiry regarding ${encodeURIComponent(pg.name)}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F5F1E8] hover:bg-[#F0F2EE] text-[#28513D] border border-[#D9DED7] text-xs font-bold transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Send Enquiry</span>
                  </a>
                ) : null}

                {/* Copy Property Address */}
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-[#D9DED7] text-xs font-semibold transition-all cursor-pointer"
                >
                  {copiedAddress ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-gray-500" />}
                  <span>{copiedAddress ? "Address Copied!" : "Copy Property Address"}</span>
                </button>
              </div>

              {/* Trust badges */}
              <div className="pt-4 border-t border-[#D9DED7] space-y-2 text-[11px] text-gray-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Zero brokerage fee on Residoz. Direct deal with host.</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#28513D] shrink-0" />
                  <span>Direct agreement with PG management.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 8. SIMILAR PGS NEARBY SECTION */}
        <SimilarPgsSection currentPg={pg} />
      </div>

      {/* 6. MOBILE STICKY BOTTOM ACTION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D9DED7] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Starting Rent</span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-gray-900 font-display truncate">
              {typeof startingRent === "number" ? `₹${startingRent.toLocaleString("en-IN")}` : "On Request"}
            </span>
            <span className="text-[11px] text-gray-500 shrink-0">/ mo</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="w-11 h-11 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer active:scale-95 transition-transform"
              title="Chat with owner on WhatsApp"
            >
              <WhatsAppIcon className="w-5 h-5" />
            </a>
          )}

          {phone ? (
            <a
              href={`tel:${phone}`}
              className="px-4 sm:px-5 min-h-[44px] rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs active:scale-95 transition-transform"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Contact Owner</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={handleCopyAddress}
              className="px-4 min-h-[44px] rounded-xl bg-[#28513D] text-white text-xs font-bold cursor-pointer active:scale-95 transition-transform"
            >
              Copy Address
            </button>
          )}
        </div>
      </div>

      {/* 7. FULLSCREEN LIGHTBOX PHOTO MODAL (Strictly Real Images) */}
      {lightboxOpen && photoCount > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property Photo Gallery"
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] animate-fade-in select-none"
        >
          {/* Header */}
          <div className="flex items-center justify-between text-white pb-3 max-w-6xl mx-auto w-full gap-3">
            <span className="text-sm font-semibold truncate max-w-md">
              {pg.name} ({activePhotoIdx + 1} of {photoCount})
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen gallery"
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Main Photo Display */}
          <div
            className="relative flex-1 flex items-center justify-center max-w-5xl mx-auto w-full my-auto touch-pan-y"
            onTouchStart={(e) => {
              lightboxTouchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (lightboxTouchStartX.current === null || photoCount <= 1) return;
              const diff = lightboxTouchStartX.current - e.changedTouches[0].clientX;
              if (Math.abs(diff) > 40) {
                if (diff > 0) nextLightboxPhoto();
                else prevLightboxPhoto();
              }
              lightboxTouchStartX.current = null;
            }}
          >
            <img
              src={photos[activePhotoIdx]}
              alt={`${pg.name} full view ${activePhotoIdx + 1}`}
              className="max-h-[70vh] sm:max-h-[75vh] w-auto max-w-full object-contain rounded-2xl shadow-2xl"
            />

            {photoCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevLightboxPhoto}
                  className="absolute left-2 sm:-left-12 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={nextLightboxPhoto}
                  className="absolute right-2 sm:-right-12 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center backdrop-blur-xs transition-colors"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnails */}
          {photoCount > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto pt-3 max-w-2xl mx-auto custom-scrollbar">
              {photos.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={`relative w-14 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${activePhotoIdx === idx
                    ? "border-white ring-2 ring-[#28513D] scale-105"
                    : "border-transparent opacity-50 hover:opacity-100"
                    }`}
                >
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PgDetailPage;

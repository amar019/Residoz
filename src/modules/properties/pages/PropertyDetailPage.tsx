import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  Mail,
  CheckCircle,
  ShieldAlert,
  Edit,
  BarChart3,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Power,
  Layers,
  DoorOpen,
  BedDouble,
  TrendingUp,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Share2,
  Sparkles,
} from "lucide-react";
import {
  getPropertyByIdAPI,
  updatePropertyStatusAPI,
} from "../propertyAPI";
import { getBuildingsAPI } from "../../buildings/buildingsAPI";
import { getFloorsAPI } from "../../floors/floorsAPI";
import { getRoomsAPI } from "../../rooms/roomsAPI";
import { getBedsAPI } from "../../beds/bedsAPI";
import type {
  Property,
  PropertyStatus,
} from "../../../types/property.types";
import type { Building, Floor, Room, Bed } from "../../../types/roomBed.types";
import {
  sanitizeStringList,
  formatPropertyAddress,
  getPropertyCode,
  buildResidentInviteText,
  buildWhatsAppShareUrl,
} from "../propertyUtils";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
  showConfirmDialog,
} from "../../../lib/sweetalert";
import PropertyDashboardModal from "../components/PropertyDashboardModal";

export const PropertyDetailPage: React.FC = () => {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();

  // Primary data states
  const [property, setProperty] = useState<Property | null>(null);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);

  // UI & Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isStatusChanging, setIsStatusChanging] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  // Modals state
  const [isDashboardModalOpen, setIsDashboardModalOpen] = useState(false);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);
  const [hasCopiedInvite, setHasCopiedInvite] = useState(false);

  const handleCopyPropertyCode = (code: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setHasCopiedCode(true);
    showToastSuccess(`Property code "${code}" copied to clipboard!`);
    setTimeout(() => setHasCopiedCode(false), 2000);
  };

  const handleCopyInviteMessage = (propertyName: string, code: string) => {
    if (!code) return;
    const msg = buildResidentInviteText(propertyName, code);
    navigator.clipboard.writeText(msg);
    setHasCopiedInvite(true);
    showToastSuccess("Resident invite message copied to clipboard!");
    setTimeout(() => setHasCopiedInvite(false), 2000);
  };

  // Fetch full property information along with facility hierarchy
  const loadPropertyData = useCallback(async (isRefresh = false) => {
    if (!propertyId) {
      setErrorMessage("No Property ID was provided in the route.");
      setIsLoading(false);
      return;
    }

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      // 1. Fetch the primary property details
      const propRes = await getPropertyByIdAPI(propertyId);
      if (!propRes.success || !propRes.data) {
        setErrorMessage(propRes.message || "Property could not be found.");
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const propData = propRes.data;

      // 2. Concurrently fetch facility breakdown for this property
      const [bldRes, flrRes, rmRes, bdRes] = await Promise.allSettled([
        getBuildingsAPI({ propertyId }),
        getFloorsAPI({ propertyId }),
        getRoomsAPI({ propertyId }),
        getBedsAPI({ propertyId }),
      ]);

      const propBuildings =
        bldRes.status === "fulfilled" && Array.isArray(bldRes.value.data)
          ? bldRes.value.data
          : [];
      const propFloors =
        flrRes.status === "fulfilled" && Array.isArray(flrRes.value.data)
          ? flrRes.value.data
          : [];
      const propRooms =
        rmRes.status === "fulfilled" && Array.isArray(rmRes.value.data)
          ? rmRes.value.data
          : [];
      const propBeds =
        bdRes.status === "fulfilled" && Array.isArray(bdRes.value.data)
          ? bdRes.value.data
          : [];

      // Calculate totals
      const totalBuildings =
        propData.totalBuildings ?? propData.buildingsCount ?? propBuildings.length;
      const totalFloors =
        propData.totalFloors ?? propData.floorsCount ?? propFloors.length;
      const totalRooms =
        propData.totalRooms ?? propData.roomsCount ?? propRooms.length;
      const totalBeds =
        propData.totalBeds ?? propData.bedsCount ?? propBeds.length;
      const occupiedBeds =
        propData.occupiedBeds ?? propBeds.filter((b) => b.status === "OCCUPIED").length;
      const availableBeds =
        propData.availableBeds ?? propBeds.filter((b) => b.status === "AVAILABLE").length;

      const enrichedProperty: Property = {
        ...propData,
        totalBuildings,
        totalFloors,
        totalRooms,
        totalBeds,
        occupiedBeds,
        availableBeds,
        buildingsCount: totalBuildings,
        floorsCount: totalFloors,
        roomsCount: totalRooms,
        bedsCount: totalBeds,
      };

      setProperty(enrichedProperty);
      setBuildings(propBuildings);
      setFloors(propFloors);
      setRooms(propRooms);
      setBeds(propBeds);
    } catch (err: any) {
      console.error("Failed to load property details:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "An error occurred while loading property details.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [propertyId]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      await loadPropertyData();
      if (!isMounted) return;
    })();
    return () => {
      isMounted = false;
    };
  }, [loadPropertyData]);

  // Handle Refresh
  const handleRefresh = async () => {
    showToastInfo("Refreshing property details...");
    await loadPropertyData(true);
    showToastSuccess("Property details updated");
  };

  // Toggle Property Status
  const handleToggleStatus = async () => {
    if (!property) return;
    const newStatus: PropertyStatus =
      property.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const confirmed = await showConfirmDialog({
      title: `Set Property to ${newStatus}?`,
      text: `Are you sure you want to mark "${property.name}" as ${newStatus}?`,
      confirmButtonText: `Yes, Set ${newStatus}`,
      isDestructive: newStatus === "INACTIVE",
    });

    if (!confirmed) return;

    setIsStatusChanging(true);
    try {
      const res = await updatePropertyStatusAPI(property._id, newStatus);
      if (res.success && res.data) {
        setProperty((prev) => (prev ? { ...prev, status: newStatus } : null));
        showToastSuccess(`Property status changed to ${newStatus}`);
      } else {
        showToastError(res.message || "Failed to update property status");
      }
    } catch (err: any) {
      showToastError(
        err?.response?.data?.message || "Failed to update property status",
      );
    } finally {
      setIsStatusChanging(false);
    }
  };


  // Photo gallery controls
  const photos = property?.photos || [];
  const currentPhoto = photos.length > 0 ? photos[activePhotoIdx] : null;

  const nextPhoto = () => {
    if (photos.length > 0) {
      setActivePhotoIdx((prev) => (prev + 1) % photos.length);
    }
  };

  const prevPhoto = () => {
    if (photos.length > 0) {
      setActivePhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
    }
  };

  // Sanitized amenities & rules
  const cleanAmenities = property ? sanitizeStringList(property.amenities) : [];
  const cleanRules = property ? sanitizeStringList(property.rules) : [];
  const formattedAddress = property ? formatPropertyAddress(property.address) : "";
  const propertyCode = getPropertyCode(property);

  // Occupancy metrics
  const totalBeds = property?.totalBeds ?? beds.length;
  const occupiedBeds =
    property?.occupiedBeds ?? beds.filter((b) => b.status === "OCCUPIED").length;
  const availableBeds =
    property?.availableBeds ?? beds.filter((b) => b.status === "AVAILABLE").length;
  const occupancyRate =
    totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="p-6 bg-white rounded-3xl border border-[#D9DED7] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100" />
            <div className="space-y-2">
              <div className="h-5 bg-slate-100 rounded w-48" />
              <div className="h-3 bg-slate-100 rounded w-32" />
            </div>
          </div>
          <div className="h-10 w-28 bg-slate-100 rounded-xl" />
        </div>

        {/* KPI Ribbons Skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-4 rounded-2xl bg-white border border-[#D9DED7] space-y-2">
              <div className="h-3 bg-slate-100 rounded w-16" />
              <div className="h-6 bg-slate-100 rounded w-12" />
            </div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-80 bg-slate-100 rounded-3xl" />
            <div className="h-44 bg-slate-100 rounded-3xl" />
          </div>
          <div className="space-y-6">
            <div className="h-64 bg-slate-100 rounded-3xl" />
            <div className="h-48 bg-slate-100 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error State
  if (errorMessage || !property) {
    return (
      <div className="max-w-3xl mx-auto my-12 p-10 text-center bg-white rounded-3xl border border-rose-200 shadow-2xs space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
          <AlertCircle size={32} />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-[#17251D]">Property Not Found</h2>
          <p className="text-xs text-rose-700 max-w-md mx-auto">
            {errorMessage || "The requested property could not be loaded from the backend."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate("/properties")}
            className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back to Properties</span>
          </button>
          <button
            onClick={() => loadPropertyData(false)}
            className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw size={15} />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const isActive = property.status === "ACTIVE";

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Header Banner & Action Bar */}
      <header className="p-5 sm:p-6 bg-white rounded-3xl border border-[#D9DED7] shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Back button & Title Info */}
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            onClick={() => navigate("/properties")}
            className="w-10 h-10 rounded-2xl border border-[#D9DED7] bg-[#F5F1E8] hover:bg-[#F5F1E8] text-[#28513D] flex items-center justify-center transition cursor-pointer shrink-0 shadow-2xs"
            title="Back to Property Directory"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-md shadow-[#28513D]/20 shrink-0">
            <Building2 size={24} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none truncate">
                {property.name}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  property.pgType === "BOYS"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : property.pgType === "GIRLS"
                    ? "bg-pink-50 text-pink-700 border-pink-200"
                    : "bg-purple-50 text-purple-700 border-purple-200"
                }`}
              >
                {property.pgType === "CO_ED" ? "Co-Ed / Unisex" : `${property.pgType} Hostel`}
              </span>

              <button
                onClick={handleToggleStatus}
                disabled={isStatusChanging}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1.5 cursor-pointer transition ${
                  isActive
                    ? "bg-[#EEF4F1] text-[#28513D] border-[#C5DCCE] hover:bg-[#E2EDE8]"
                    : "bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200"
                }`}
                title="Click to toggle status"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? "bg-[#28513D]" : "bg-slate-400"
                  }`}
                />
                <span>{property.status}</span>
                <Power size={11} className={isStatusChanging ? "animate-spin" : ""} />
              </button>

              {propertyCode && (
                <button
                  type="button"
                  onClick={() => handleCopyPropertyCode(propertyCode)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F1E8] hover:bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] transition cursor-pointer shadow-2xs"
                  title="Click to copy Property Code"
                >
                  <span className="text-slate-400 font-sans font-normal">Code:</span>
                  <span>{propertyCode}</span>
                  {hasCopiedCode ? (
                    <Check size={11} className="text-[#28513D]" />
                  ) : (
                    <Copy size={11} className="text-slate-400" />
                  )}
                </button>
              )}
            </div>

            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 truncate">
              <MapPin size={13} className="text-[#28513D] shrink-0" />
              <span className="truncate">
                {formattedAddress || "No physical address specified"}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-[10px] font-mono text-slate-400">
                ID: {property._id}
              </span>
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-10 px-3 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh details from backend"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={() => setIsDashboardModalOpen(true)}
            className="h-10 px-3.5 rounded-xl bg-[#F5F1E8] hover:bg-[#EFE2D4] text-[#28513D] border border-[#D9DED7] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="View Live Analytics & Dues"
          >
            <BarChart3 size={15} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => navigate(`/properties/${property._id}/edit`)}
            className="h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Edit size={15} />
            <span>Edit Property</span>
          </button>
        </div>
      </header>

      {/* 2. Top Metric Statistics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Buildings */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Buildings
          </span>
          <span className="text-xl font-black text-[#17251D] mt-1 block">
            {property.totalBuildings ?? buildings.length}
          </span>
        </div>

        {/* Floors */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Floors
          </span>
          <span className="text-xl font-black text-[#17251D] mt-1 block">
            {property.totalFloors ?? floors.length}
          </span>
        </div>

        {/* Rooms */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Rooms
          </span>
          <span className="text-xl font-black text-[#17251D] mt-1 block">
            {property.totalRooms ?? rooms.length}
          </span>
        </div>

        {/* Total Beds */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-[#28513D] uppercase tracking-wider block">
            Total Beds
          </span>
          <span className="text-xl font-black text-[#28513D] mt-1 block">
            {totalBeds}
          </span>
        </div>

        {/* Occupied Beds */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">
            Occupied Beds
          </span>
          <span className="text-xl font-black text-amber-700 mt-1 block">
            {occupiedBeds}
          </span>
        </div>

        {/* Available Beds */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
            Available Beds
          </span>
          <span className="text-xl font-black text-emerald-700 mt-1 block">
            {availableBeds}
          </span>
        </div>
      </div>

      {/* 3. Main 2-Column Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (Photos, Amenities, Rules, Buildings List) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Photo Gallery Card */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon size={18} className="text-[#28513D]" />
                <h2 className="text-sm font-bold text-[#17251D] uppercase tracking-wider">
                  Photo Showcase
                </h2>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {photos.length} {photos.length === 1 ? "Photo" : "Photos"} Uploaded
              </span>
            </div>

            {photos.length > 0 ? (
              <div className="space-y-3">
                {/* Featured Photo Viewer */}
                <div className="relative h-72 sm:h-96 w-full rounded-2xl bg-slate-900 overflow-hidden shadow-inner flex items-center justify-center">
                  <img
                    src={currentPhoto!}
                    alt={`Property photo ${activePhotoIdx + 1}`}
                    className="w-full h-full object-contain"
                  />

                  {photos.length > 1 && (
                    <>
                      <button
                        onClick={prevPhoto}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
                        title="Previous Photo"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        onClick={nextPhoto}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
                        title="Next Photo"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}

                  <div className="absolute bottom-3 left-3 bg-slate-900/75 backdrop-blur-xs text-white text-xs px-3 py-1 rounded-full font-semibold">
                    Photo {activePhotoIdx + 1} of {photos.length}
                  </div>
                </div>

                {/* Thumbnails Strip */}
                {photos.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                    {photos.map((photo, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`relative w-24 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                          activePhotoIdx === idx
                            ? "border-[#28513D] scale-105 shadow-sm"
                            : "border-transparent opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={photo}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="h-56 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-col items-center justify-center text-slate-400 space-y-2">
                <ImageIcon size={40} className="text-[#28513D]/40" />
                <span className="text-xs font-medium text-slate-500">
                  No photos uploaded for this property yet.
                </span>
                <button
                  onClick={() => navigate(`/properties/${property._id}/edit`)}
                  className="px-3.5 py-1.5 rounded-xl bg-white border border-[#D9DED7] text-xs font-bold text-[#28513D] hover:bg-[#F5F1E8] transition cursor-pointer"
                >
                  Upload Photos
                </button>
              </div>
            )}
          </div>

          {/* Amenities & Rules Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Provided Amenities */}
            <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-3.5">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-[#28513D]" />
                <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                  Provided Amenities
                </h3>
              </div>

              {cleanAmenities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {cleanAmenities.map((amenity, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-xl text-xs font-medium bg-[#F5F1E8] text-[#17251D] border border-[#D9DED7] shadow-2xs"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No amenities specified.</p>
              )}
            </div>

            {/* Hostel Rules */}
            <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-3.5">
              <div className="flex items-center gap-2">
                <ShieldAlert size={18} className="text-[#28513D]" />
                <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                  Hostel & PG Rules
                </h3>
              </div>

              {cleanRules.length > 0 ? (
                <ul className="space-y-2 text-xs text-slate-700">
                  {cleanRules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#28513D] mt-1.5 shrink-0" />
                      <span className="leading-relaxed">{rule}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-400 italic">No specific house rules recorded.</p>
              )}
            </div>
          </div>

          {/* Buildings & Facility Breakdown Directory */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers size={18} className="text-[#28513D]" />
                <h3 className="text-sm font-bold text-[#17251D] uppercase tracking-wider">
                  Buildings & Infrastructure ({buildings.length})
                </h3>
              </div>
              <Link
                to={`/buildings-floors?propertyId=${property._id}`}
                className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1"
              >
                <span>Manage Buildings</span>
                <ExternalLink size={13} />
              </Link>
            </div>

            {buildings.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {buildings.map((bld) => (
                  <div
                    key={bld._id}
                    className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2 hover:border-[#28513D]/40 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-[#28513D] shrink-0" />
                        <span className="font-bold text-xs text-[#17251D]">{bld.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4F1] text-[#28513D] border border-[#C5DCCE]">
                        {bld.status}
                      </span>
                    </div>

                    {bld.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {bld.description}
                      </p>
                    )}

                    <div className="pt-1 flex items-center justify-between text-[11px] text-slate-600 border-t border-[#D9DED7]">
                      <span>
                        Floors: <b>{bld.totalFloors ?? bld.floorsCount ?? "—"}</b>
                      </span>
                      <span>
                        Rooms: <b>{bld.totalRooms ?? bld.roomsCount ?? "—"}</b>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center bg-[#F5F1E8] rounded-2xl border border-dashed border-[#D9DED7] space-y-2">
                <Building2 size={28} className="mx-auto text-slate-400" />
                <p className="text-xs text-slate-500">No buildings added to this property yet.</p>
                <Link
                  to={`/buildings-floors?propertyId=${property._id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#28513D] text-white text-xs font-bold hover:bg-[#19382A] transition"
                >
                  <span>Add First Building</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Occupancy Card, Address, Contact, Metadata) */}
        <div className="space-y-6">
          {/* Occupancy Distribution Card */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} className="text-[#28513D]" />
                <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                  Bed Occupancy Status
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-[#28513D] bg-[#F0D8C0]/50 border border-[#D9DED7] px-2 py-0.5 rounded-lg">
                {occupancyRate}% Full
              </span>
            </div>

            {/* Visual Multi-Segment Progress Bar */}
            <div className="h-3 w-full bg-[#D9DED7] rounded-full overflow-hidden flex">
              <div
                style={{ width: `${occupancyRate}%` }}
                className="bg-[#28513D] transition-all duration-500"
                title={`Occupied: ${occupiedBeds} beds`}
              />
              <div
                style={{ width: `${100 - occupancyRate}%` }}
                className="bg-[#F0D8C0] transition-all duration-500"
                title={`Available: ${availableBeds} beds`}
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-[#F5F1E8]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#28513D]" />
                  <span className="text-slate-600">Occupied Beds</span>
                </div>
                <span className="font-bold text-[#17251D]">{occupiedBeds}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-[#F5F1E8]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F0D8C0]" />
                  <span className="text-slate-600">Available Beds</span>
                </div>
                <span className="font-bold text-[#28513D]">{availableBeds}</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-[#F5F1E8]">
                <div className="flex items-center gap-2">
                  <BedDouble size={14} className="text-slate-400" />
                  <span className="text-slate-600">Total Capacity</span>
                </div>
                <span className="font-bold text-[#17251D]">{totalBeds} Beds</span>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <Link
                to={`/rooms-beds?propertyId=${property._id}`}
                className="flex-1 py-2 px-3 rounded-xl bg-[#F5F1E8] hover:bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] text-xs font-bold flex items-center justify-center gap-1.5 transition text-center"
              >
                <DoorOpen size={14} />
                <span>Manage Rooms</span>
              </Link>
              <button
                onClick={() => setIsDashboardModalOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
              >
                <BarChart3 size={14} />
                <span>Analytics</span>
              </button>
            </div>
          </div>

          {/* Resident Onboarding & Property Code Card */}
          {propertyCode && (
            <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-[#28513D]" />
                  <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                    Resident Registration Code
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Immutable
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F5F1E8] to-[#F5F1E8]/60 border border-[#D9DED7] text-center space-y-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  Property Code
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-2xl font-black text-[#28513D] tracking-widest bg-white px-4 py-1.5 rounded-xl border border-[#D9DED7] shadow-2xs select-all">
                    {propertyCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyPropertyCode(propertyCode)}
                    className="p-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white transition cursor-pointer shadow-2xs"
                    title="Copy Property Code"
                  >
                    {hasCopiedCode ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Incoming residents enter this code during registration to link directly to {property.name}.
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <a
                  href={buildWhatsAppShareUrl(property.name, propertyCode)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition"
                >
                  <Share2 size={14} />
                  <span>Share Invite via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyInviteMessage(property.name, propertyCode)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F5F1E8] hover:bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {hasCopiedInvite ? <Check size={14} /> : <Copy size={14} />}
                  <span>{hasCopiedInvite ? "Invite Copied!" : "Copy Full Invite Message"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Physical Address Card */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-[#28513D]" />
              <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
                Location & Address
              </h3>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1.5 text-xs text-slate-700">
              <p className="font-semibold text-[#17251D]">
                {property.address?.street || "No street address provided"}
              </p>
              <p className="text-slate-600">
                {[property.address?.city, property.address?.state, property.address?.zipCode]
                  .filter(Boolean)
                  .join(", ") || "City / State not specified"}
              </p>
            </div>
          </div>

          {/* Contact Directory Card */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-3">
            <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
              Hostel Contact Information
            </h3>

            <div className="space-y-2 text-xs">
              {property.contact?.phone ? (
                <a
                  href={`tel:${property.contact.phone}`}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-slate-700 hover:text-[#28513D] hover:border-[#28513D]/40 transition"
                  title={`Call ${property.contact.phone}`}
                >
                  <Phone size={15} className="text-[#28513D] shrink-0" />
                  <span className="font-semibold">{property.contact.phone}</span>
                </a>
              ) : (
                <div className="p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-slate-400 italic">
                  No phone contact provided
                </div>
              )}

              {property.contact?.email ? (
                <a
                  href={`mailto:${property.contact.email}`}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-slate-700 hover:text-[#28513D] hover:border-[#28513D]/40 transition truncate"
                  title={`Email ${property.contact.email}`}
                >
                  <Mail size={15} className="text-[#28513D] shrink-0" />
                  <span className="font-semibold truncate">{property.contact.email}</span>
                </a>
              ) : (
                <div className="p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-slate-400 italic">
                  No email address provided
                </div>
              )}
            </div>
          </div>

          {/* Property System Metadata */}
          <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs p-5 sm:p-6 space-y-3 text-xs text-slate-600">
            <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
              System Metadata
            </h3>

            <div className="space-y-2 pt-1 border-t border-[#D9DED7]">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Created On</span>
                <span className="font-semibold text-slate-800">
                  {property.createdAt
                    ? new Date(property.createdAt).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </span>
              </div>

              <div className="flex justify-between py-1 border-t border-slate-100">
                <span className="text-slate-400">Last Updated</span>
                <span className="font-semibold text-slate-800">
                  {property.updatedAt
                    ? new Date(property.updatedAt).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "—"}
                </span>
              </div>

              <div className="flex justify-between py-1 border-t border-slate-100">
                <span className="text-slate-400">Tenant Context</span>
                <span className="font-semibold text-[#28513D]">Isolated PG_ADMIN</span>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* Live Operational Dashboard Modal */}
      <PropertyDashboardModal
        isOpen={isDashboardModalOpen}
        property={property}
        onClose={() => setIsDashboardModalOpen(false)}
      />
    </div>
  );
};

export default PropertyDetailPage;

import React, { useState } from "react";
import {
  X,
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
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import { sanitizeStringList } from "../propertyUtils";

interface PropertyDetailModalProps {
  isOpen: boolean;
  property: Property | null;
  onClose: () => void;
  onEdit: (property: Property) => void;
  onOpenDashboard: (property: Property) => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  isOpen,
  property,
  onClose,
  onEdit,
  onOpenDashboard,
}) => {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  if (!isOpen || !property) return null;

  const photos = property.photos || [];
  const currentPhoto = photos.length > 0 ? photos[activePhotoIdx] : null;

  const cleanAmenities = sanitizeStringList(property.amenities);
  const cleanRules = sanitizeStringList(property.rules);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl border border-[#E8E0D8] shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#F7EEE5]/70 via-white to-[#F7EEE5]/30 border-b border-[#E8E0D8] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F0D8C0]/50 border border-[#E8E0D8] text-[#285F49] flex items-center justify-center">
              <Building2 size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">{property.name}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0D8C0]/60 text-[#285F49] border border-[#E8E0D8]">
                  {property.pgType}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF4F1] text-[#285F49] border border-[#C5DCCE]">
                  {property.status}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Complete facility overview, room details, and contact directory
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onEdit(property);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#E8E0D8] text-slate-600 hover:text-[#111827] hover:bg-[#FAF7F2] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Edit size={13} /> Edit
            </button>
            <button
              onClick={() => {
                onClose();
                onOpenDashboard(property);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs shadow-[#285F49]/20"
            >
              <BarChart3 size={13} /> Dashboard
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#FAF7F2] transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Photo Gallery & Lightbox */}
          {photos.length > 0 ? (
            <div className="space-y-3">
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
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      onClick={nextPhoto}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs transition cursor-pointer"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </>
                )}

                <div className="absolute bottom-3 left-3 bg-slate-900/75 backdrop-blur-xs text-white text-xs px-3 py-1 rounded-full font-semibold">
                  Photo {activePhotoIdx + 1} of {photos.length}
                </div>
              </div>

              {/* Thumbnails strip */}
              {photos.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                  {photos.map((photo, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                        activePhotoIdx === idx
                          ? "border-[#285F49] scale-105 shadow-sm"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={photo}
                        alt={`Thumb ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="h-44 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] flex flex-col items-center justify-center text-slate-400">
              <ImageIcon size={36} className="mb-1 text-slate-300" />
              <span className="text-xs">No photos attached to this property.</span>
            </div>
          )}

          {/* Details 2-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Address & Contact */}
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#111827] uppercase tracking-wider">
                  <MapPin size={15} className="text-[#285F49]" />
                  <span>Physical Address</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  {property.address?.street || "No street specified"}
                </p>
                <p className="text-xs text-slate-600">
                  {[property.address?.city, property.address?.state, property.address?.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2.5">
                <div className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                  Contact Information
                </div>

                <div className="space-y-2 text-xs">
                  {property.contact?.phone && (
                    <a
                      href={`tel:${property.contact.phone}`}
                      className="flex items-center gap-2 text-slate-700 hover:text-[#285F49] transition"
                    >
                      <Phone size={14} className="text-[#285F49]" />
                      <span>{property.contact.phone}</span>
                    </a>
                  )}

                  {property.contact?.email && (
                    <a
                      href={`mailto:${property.contact.email}`}
                      className="flex items-center gap-2 text-slate-700 hover:text-[#285F49] transition"
                    >
                      <Mail size={14} className="text-[#285F49]" />
                      <span>{property.contact.email}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Amenities & House Rules */}
            <div className="space-y-4">
              {/* Amenities */}
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#111827] uppercase tracking-wider">
                  <CheckCircle size={15} className="text-[#285F49]" />
                  <span>Provided Amenities</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {cleanAmenities.length > 0 ? (
                    cleanAmenities.map((item, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white text-[#111827] border border-[#E8E0D8] shadow-2xs"
                      >
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">No amenities specified</span>
                  )}
                </div>
              </div>

              {/* Rules */}
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#111827] uppercase tracking-wider">
                  <ShieldAlert size={15} className="text-[#285F49]" />
                  <span>Hostel / PG Rules</span>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-700">
                  {cleanRules.length > 0 ? (
                    cleanRules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>{rule}</span>
                      </li>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">No specific rules set</span>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Created: {property.createdAt ? new Date(property.createdAt).toLocaleDateString() : "Active"}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetailModal;

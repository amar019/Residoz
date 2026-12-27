import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Check,
  ChevronDown,
  Layers,
  Plus,
  Search,
} from "lucide-react";
import { useActiveProperty } from "../../utils/useActiveProperty";
import { getPropertyCode } from "../../modules/properties/propertyUtils";

export const PropertySwitcher: React.FC = () => {
  const navigate = useNavigate();
  const {
    activePropertyId,
    activeProperty,
    properties,
    isPropertiesLoading,
    setActivePropertyId,
  } = useActiveProperty();

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside or Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const filteredProperties = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter((p) => {
      const code = getPropertyCode(p).toLowerCase();
      return p.name.toLowerCase().includes(q) || code.includes(q);
    });
  }, [properties, searchTerm]);

  // If still loading initial properties and none cached yet, render subtle skeleton pill
  if (isPropertiesLoading && properties.length === 0) {
    return (
      <div className="h-9 w-36 rounded-xl bg-[#F2F6F3] border border-[#DCE4DE] animate-pulse shrink-0" />
    );
  }

  // No properties created yet
  if (properties.length === 0) {
    return (
      <button
        type="button"
        onClick={() => navigate("/properties")}
        className="h-9 px-3 rounded-xl border border-dashed border-[#C3D3C9] bg-[#F8FBF9] hover:bg-[#EAF4EF] text-[#28513D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
      >
        <Plus size={14} />
        <span className="hidden sm:inline">Add Property</span>
      </button>
    );
  }

  // Single-PG admin: clean static badge without unnecessary dropdown clutter
  if (properties.length === 1) {
    const single = properties[0];
    const code = getPropertyCode(single);
    return (
      <div
        className="h-9 px-3 rounded-xl bg-[#F2F6F3] border border-[#DCE4DE] text-[#17251D] text-xs font-semibold flex items-center gap-1.5 shrink-0 select-none"
        title={single.name}
      >
        <Building2 size={14} className="text-[#28513D] shrink-0" />
        <span className="truncate max-w-[140px] sm:max-w-[180px]">
          {single.name}
        </span>
        {code && (
          <span className="hidden sm:inline-block font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white text-[#28513D] border border-[#D9DED7] font-bold shrink-0">
            {code}
          </span>
        )}
      </div>
    );
  }

  const activeCode = activeProperty ? getPropertyCode(activeProperty) : "";

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setSearchTerm("");
        }}
        title="Switch active PG property"
        className={`group h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 cursor-pointer select-none whitespace-nowrap border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]/30 ${
          isOpen
            ? "bg-[#E2ECE6] text-[#17251D] border-[#28513D]/40 shadow-2xs"
            : activeProperty
              ? "bg-[#EAF4EF] text-[#17251D] border-[#C3DCCD] hover:bg-[#DCECE3]"
              : "bg-[#F2F6F3] text-[#17251D] border-[#DCE4DE] hover:bg-[#E7EFEA]"
        }`}
      >
        {activeProperty ? (
          <Building2 size={14} className="text-[#28513D] shrink-0" />
        ) : (
          <Layers size={14} className="text-[#28513D] shrink-0" />
        )}
        <span className="truncate max-w-[115px] sm:max-w-[165px]">
          {activeProperty ? activeProperty.name : "All PGs"}
        </span>
        {activeCode && (
          <span className="hidden md:inline-block font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white text-[#28513D] border border-[#D9DED7] font-bold shrink-0">
            {activeCode}
          </span>
        )}
        <ChevronDown
          size={13}
          className={`text-slate-400 group-hover:text-[#28513D] transition-transform duration-150 shrink-0 ${
            isOpen ? "rotate-180 text-[#28513D]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Switch Property"
          className="fixed left-4 right-4 top-[68px] sm:absolute sm:left-0 sm:right-auto sm:top-full sm:mt-2 sm:w-72 bg-white border border-[#D9DED7] rounded-2xl shadow-xl shadow-slate-900/10 z-[60] py-1.5 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
            <span>Switch Property</span>
            <span className="text-[10px] font-semibold text-[#28513D]">
              {properties.length} PGs
            </span>
          </div>

          {properties.length > 5 && (
            <div className="px-2.5 pb-1.5">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Find PG by name or code..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-[#D9DED7] bg-[#FBF9F3] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#28513D]"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto custom-scrollbar">
            {/* All PGs option */}
            {!searchTerm.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!activePropertyId}
                onClick={() => {
                  setActivePropertyId("");
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition cursor-pointer border-b border-[#F0F2EE] ${
                  !activePropertyId
                    ? "bg-[#EAF4EF] text-[#28513D] font-bold"
                    : "text-slate-700 hover:bg-[#F5F1E8]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Layers size={14} className="text-[#28513D] shrink-0" />
                  <span className="truncate">All Properties</span>
                </div>
                {!activePropertyId && (
                  <Check size={13} className="text-[#28513D] shrink-0" />
                )}
              </button>
            )}

            {filteredProperties.length === 0 ? (
              <div className="px-3 py-3 text-xs text-slate-400 text-center">
                No matching properties found
              </div>
            ) : (
              filteredProperties.map((p) => {
                const isSelected = String(p._id) === String(activePropertyId);
                const code = getPropertyCode(p);
                const isInactive = p.status === "INACTIVE";
                return (
                  <button
                    key={p._id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActivePropertyId(p._id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-left transition cursor-pointer ${
                      isSelected
                        ? "bg-[#EAF4EF] text-[#28513D] font-bold"
                        : "text-slate-700 hover:bg-[#F5F1E8]"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isInactive ? "bg-slate-300" : "bg-emerald-500"
                        }`}
                        title={p.status || "ACTIVE"}
                      />
                      <span className="truncate">{p.name}</span>
                      {code && (
                        <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white text-[#28513D] border border-[#D9DED7] shrink-0 font-bold">
                          {code}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check size={13} className="text-[#28513D] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-[#F0F2EE] mt-1 pt-1 px-1.5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate("/properties");
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#28513D] hover:bg-[#EAF4EF] transition cursor-pointer"
            >
              <Plus size={13} />
              <span>Manage / Add Property</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

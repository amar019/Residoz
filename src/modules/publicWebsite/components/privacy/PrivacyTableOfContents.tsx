import React, { useState } from "react";
import { ChevronDown, List } from "lucide-react";
import type { TocItem } from "../../data/privacyPolicyData";

interface PrivacyTableOfContentsProps {
  items: TocItem[];
  activeId: string;
  onSelect: (id: string) => void;
  progress: number;
  ariaLabel?: string;
  mobileLabel?: string;
}

export const PrivacyTableOfContents: React.FC<PrivacyTableOfContentsProps> = ({
  items,
  activeId,
  onSelect,
  progress,
  ariaLabel = "Privacy policy table of contents",
  mobileLabel = "Privacy policy sections",
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  const handleItemClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string,
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    onSelect(id);
  };

  return (
    <>
      {/* Mobile / Tablet Collapsible TOC */}
      <div className="lg:hidden mb-6 print:hidden">
        <div className="rounded-2xl border border-[#D9DED7] bg-white shadow-[0_1px_6px_rgba(37,52,73,0.04)] overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="privacy-mobile-toc-list"
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F5F1E8]/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#28513D]"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-[#E8EEE7] text-[#28513D] flex items-center justify-center shrink-0">
                <List className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C6960]">
                  Contents
                </span>
                <span className="block text-sm font-semibold text-[#17251D] truncate">
                  {activeItem?.number}. {activeItem?.title}
                </span>
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#4F5D54] shrink-0 transition-transform duration-200 ${
                mobileOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {mobileOpen && (
            <nav
              id="privacy-mobile-toc-list"
              aria-label={mobileLabel}
              className="border-t border-[#E5EBE7] px-2 py-2 max-h-[60vh] overflow-y-auto custom-scrollbar"
            >
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive = item.id === activeId;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={(e) => handleItemClick(e, item.id)}
                        aria-current={isActive ? "location" : undefined}
                        className={`flex items-baseline gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] ${
                          isActive
                            ? "bg-[#E8EEE7] text-[#19382A] font-semibold"
                            : "text-[#4F5D54] hover:bg-[#F5F1E8]/70 hover:text-[#17251D] font-medium"
                        }`}
                      >
                        <span
                          className={`font-mono text-[11px] shrink-0 ${
                            isActive ? "text-[#28513D]" : "text-[#5C6960]"
                          }`}
                        >
                          {item.number}
                        </span>
                        <span className="leading-snug">{item.title}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
        </div>
      </div>

      {/* Desktop Sticky Sidebar TOC */}
      <aside className="hidden lg:block print:hidden">
        <div className="sticky top-28 rounded-2xl border border-[#D9DED7] bg-white shadow-[0_2px_12px_rgba(37,52,73,0.04)] overflow-hidden">
          <div className="px-5 pt-5 pb-3.5 border-b border-[#E5EBE7]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#253449]">
                On this page
              </p>
              <span className="text-[11px] font-mono text-[#5C6960]">
                {Math.round(progress)}%
              </span>
            </div>
            {/* Reading progress bar */}
            <div
              className="mt-2.5 h-1 w-full rounded-full bg-[#E8EEE7] overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-[#28513D] transition-all duration-150 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          </div>

          <nav
            aria-label={ariaLabel}
            className="px-2.5 py-3 max-h-[calc(100vh-14rem)] overflow-y-auto custom-scrollbar"
          >
            <ul className="space-y-0.5">
              {items.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => handleItemClick(e, item.id)}
                      aria-current={isActive ? "location" : undefined}
                      className={`group relative flex items-baseline gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] ${
                        isActive
                          ? "bg-[#E8EEE7] text-[#19382A] font-semibold"
                          : "text-[#4F5D54] hover:bg-[#F5F1E8]/80 hover:text-[#17251D] font-medium"
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#28513D]"
                        />
                      )}
                      <span
                        className={`font-mono text-[11px] shrink-0 ${
                          isActive
                            ? "text-[#28513D] font-semibold"
                            : "text-[#5C6960] group-hover:text-[#28513D]"
                        }`}
                      >
                        {item.number}
                      </span>
                      <span className="leading-snug">{item.title}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="px-5 py-3.5 bg-[#FBF9F3] border-t border-[#E5EBE7]">
            <p className="text-[11px] text-[#4F5D54] leading-relaxed">
              Questions about this policy? Email{" "}
              <a
                href="mailto:support@residoz.com"
                className="font-semibold text-[#28513D] hover:text-[#19382A] underline decoration-[#28513D]/30 underline-offset-2"
              >
                support@residoz.com
              </a>
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default PrivacyTableOfContents;

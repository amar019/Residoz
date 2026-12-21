import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  Info,
  Mail,
  MapPin,
  Printer,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  LEGAL_MILESTONES,
  POLICY_HIGHLIGHTS,
  POLICY_SECTIONS,
  POLICY_TOC_ITEMS,
  PRIVACY_POLICY_META,
  ROLE_DATA_COLLECTION,
  STORAGE_ENTRIES,
  THIRD_PARTY_SERVICES,
  UNVERIFIED_LEGAL_DETAILS,
  USER_RIGHTS,
  type PolicySectionBlock,
  type PrivacyPolicySection,
} from "../data/privacyPolicyData";
import { PrivacyTableOfContents } from "../components/privacy/PrivacyTableOfContents";

const getSectionById = (id: string): PrivacyPolicySection | undefined =>
  POLICY_SECTIONS.find((section) => section.id === id);

const SectionHeader: React.FC<{
  number: string;
  title: string;
  summary?: string;
  headingId: string;
}> = ({ number, title, summary, headingId }) => (
  <div className="mb-5">
    <div className="flex items-center gap-2.5 mb-2">
      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E8EEE7] text-[#28513D] font-mono text-[11px] font-semibold">
        {number}
      </span>
      <span className="h-px flex-1 bg-[#E5EBE7]" aria-hidden="true" />
    </div>
    <h2
      id={headingId}
      className="text-xl sm:text-2xl font-bold text-[#17251D] tracking-tight font-display"
    >
      {title}
    </h2>
    {summary && (
      <p className="mt-2 text-sm sm:text-[15px] text-[#4F5D54] leading-relaxed">
        {summary}
      </p>
    )}
  </div>
);

const CalloutBlock: React.FC<{
  tone?: "info" | "warning" | "neutral";
  title?: string;
  text: string;
}> = ({ tone = "neutral", title, text }) => {
  const styles =
    tone === "warning"
      ? {
          wrap: "bg-[#FDF3E2]/80 border-[#E9D1A1] text-[#5C4115]",
          title: "text-[#6D4D14]",
          icon: <AlertTriangle className="w-4 h-4 text-[#9A6B27] shrink-0 mt-0.5" aria-hidden="true" />,
        }
      : tone === "info"
        ? {
            wrap: "bg-[#EAF2FA]/80 border-[#C8DCEB] text-[#1F3F5B]",
            title: "text-[#1D3B57]",
            icon: <Info className="w-4 h-4 text-[#2B5B84] shrink-0 mt-0.5" aria-hidden="true" />,
          }
        : {
            wrap: "bg-[#F5F1E8]/80 border-[#D9DED7] text-[#2F3D34]",
            title: "text-[#17251D]",
            icon: <ShieldCheck className="w-4 h-4 text-[#28513D] shrink-0 mt-0.5" aria-hidden="true" />,
          };

  return (
    <div className={`rounded-xl border p-4 sm:p-5 flex items-start gap-3 ${styles.wrap}`}>
      {styles.icon}
      <div className="min-w-0 space-y-1">
        {title && (
          <p className={`text-sm font-semibold leading-snug ${styles.title}`}>
            {title}
          </p>
        )}
        <p className="text-[13.5px] sm:text-sm leading-relaxed">{text}</p>
      </div>
    </div>
  );
};

const renderInlineCode = (text: string): React.ReactNode => {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#F0F2EE] text-[#253449] font-mono text-[12.5px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const PolicyBlocks: React.FC<{ blocks: PolicySectionBlock[] }> = ({ blocks }) => (
  <div className="space-y-4">
    {blocks.map((block, index) => {
      if (block.type === "subheading" && block.text) {
        return (
          <h3
            key={index}
            className="text-base font-semibold text-[#253449] pt-2"
          >
            {block.text}
          </h3>
        );
      }

      if (block.type === "paragraph" && block.text) {
        return (
          <p
            key={index}
            className="text-[14.5px] sm:text-[15px] text-[#2F3D34] leading-[1.75]"
          >
            {renderInlineCode(block.text)}
          </p>
        );
      }

      if (block.type === "list" && block.items) {
        return (
          <ul
            key={index}
            className="space-y-2.5 pl-5 list-disc marker:text-[#28513D] text-[14.5px] sm:text-[15px] text-[#2F3D34] leading-[1.7]"
          >
            {block.items.map((item, itemIdx) => (
              <li key={itemIdx}>{renderInlineCode(item)}</li>
            ))}
          </ul>
        );
      }

      if (block.type === "callout" && block.text) {
        return (
          <div key={index} className="pt-1">
            <CalloutBlock
              tone={block.tone}
              title={block.title}
              text={block.text}
            />
          </div>
        );
      }

      return null;
    })}
  </div>
);

const GenericSection: React.FC<{ section: PrivacyPolicySection }> = ({
  section,
}) => (
  <section
    id={section.id}
    aria-labelledby={`${section.id}-heading`}
    className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7] last:border-b-0"
  >
    <SectionHeader
      number={section.number}
      title={section.title}
      summary={section.summary}
      headingId={`${section.id}-heading`}
    />
    <PolicyBlocks blocks={section.blocks} />
  </section>
);

export const PrivacyPolicyPage: React.FC = () => {
  const location = useLocation();
  const [activeId, setActiveId] = useState<string>(POLICY_TOC_ITEMS[0].id);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  // SEO document title & meta description (restored on unmount)
  useEffect(() => {
    const prevTitle = document.title;
    const metaEl = document.querySelector('meta[name="description"]');
    const prevDesc = metaEl?.getAttribute("content") ?? "";

    document.title = "Privacy Policy | Residoz — PG & Property Management Platform";
    if (metaEl) {
      metaEl.setAttribute(
        "content",
        "Learn how Residoz collects, uses, stores, shares, and protects personal data for PG owners, residents, administrators, and website visitors in India under the DPDP Act, 2023 and IT Act, 2000.",
      );
    }

    return () => {
      document.title = prevTitle;
      if (metaEl && prevDesc) {
        metaEl.setAttribute("content", prevDesc);
      }
    };
  }, []);

  // Scroll inside PublicLayout's #public-scroll-container
  const scrollToSection = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;

    const container = document.getElementById("public-scroll-container");
    setActiveId(id);

    if (container) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const headerOffset = 96;
      const top =
        container.scrollTop + (targetRect.top - containerRect.top) - headerOffset;

      container.scrollTo({
        top: Math.max(0, top),
        behavior: "smooth",
      });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (window.location.hash !== `#${id}`) {
      window.history.replaceState(null, "", `#${id}`);
    }
  }, []);

  // Handle initial hash navigation (e.g., /privacy-policy#grievance-redressal)
  useEffect(() => {
    const hash = location.hash.replace("#", "").trim();
    if (!hash) return;
    if (!POLICY_TOC_ITEMS.some((item) => item.id === hash)) return;

    const timer = window.setTimeout(() => {
      scrollToSection(hash);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [location.hash, scrollToSection]);

  // Track active section and reading progress inside #public-scroll-container
  useEffect(() => {
    const container = document.getElementById("public-scroll-container");
    if (!container) return;

    let rafId: number | null = null;

    const updateScrollState = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      const pct = (scrollTop / maxScroll) * 100;
      setScrollProgress(Math.min(100, Math.max(0, pct)));

      // Determine active section based on scroll position
      const containerRect = container.getBoundingClientRect();
      const threshold = containerRect.top + 140;
      let currentId = POLICY_TOC_ITEMS[0].id;

      for (const item of POLICY_TOC_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          currentId = item.id;
        }
      }

      if (scrollTop + clientHeight >= scrollHeight - 24) {
        currentId = POLICY_TOC_ITEMS[POLICY_TOC_ITEMS.length - 1].id;
      }

      setActiveId(currentId);
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        updateScrollState();
        rafId = null;
      });
    };

    updateScrollState();
    container.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const overviewSection = getSectionById("overview");
  const howWeUseSection = getSectionById("how-we-use-data");
  const documentsSection = getSectionById("documents-uploads");
  const securitySection = getSectionById("security");
  const retentionSection = getSectionById("retention-deletion");
  const childrenSection = getSectionById("children-data");
  const breachSection = getSectionById("breach-transfers");
  const updatesSection = getSectionById("policy-updates");

  return (
    <div className="w-full bg-[#FDFCF8] text-[#17251D]">
      {/* Hero Banner */}
      <section className="relative bg-gradient-to-b from-[#19382A] to-[#204534] text-white border-b border-[#19382A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-emerald-100/80 mb-6 print:hidden"
          >
            <Link
              to="/"
              className="hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded"
            >
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            <span className="text-white font-medium" aria-current="page">
              Privacy Policy
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-medium mb-4">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                <span>Transparency &amp; Data Protection</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight font-display text-white">
                Privacy Policy
              </h1>

              <p className="mt-4 text-sm sm:text-base lg:text-[17px] text-emerald-50/90 leading-relaxed max-w-2xl">
                An accurate, plain-language explanation of how Residoz collects,
                processes, stores, and protects personal data across our PG
                discovery website and property management platform.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0 print:hidden">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
              <a
                href="#grievance-redressal"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("grievance-redressal");
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#19382A] hover:bg-[#F5F1E8] text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>Privacy Contact</span>
              </a>
            </div>
          </div>

          {/* Metadata Strip */}
          <dl className="mt-10 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-5 text-xs sm:text-[13px]">
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Last Updated
              </dt>
              <dd className="mt-1 text-white font-semibold">
                {PRIVACY_POLICY_META.lastUpdatedDate}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Effective Date
              </dt>
              <dd className="mt-1 text-white font-semibold">
                {PRIVACY_POLICY_META.effectiveDate}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Version
              </dt>
              <dd className="mt-1 text-white font-mono font-semibold">
                v{PRIVACY_POLICY_META.version}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Primary Jurisdiction
              </dt>
              <dd className="mt-1 text-white font-semibold">
                {PRIVACY_POLICY_META.jurisdiction}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        {/* At a Glance Summary Cards */}
        <section
          aria-label="Privacy policy summary at a glance"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 sm:mb-10"
        >
          {POLICY_HIGHLIGHTS.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#D9DED7] bg-white p-4 sm:p-5 shadow-[0_1px_6px_rgba(37,52,73,0.03)]"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#253449]">
                {item.label}
              </p>
              <p className="mt-1.5 text-base font-bold text-[#19382A] font-display break-words">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#5C6960] leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </section>

        {/* Two-Column Editorial Layout */}
        <div className="lg:grid lg:grid-cols-[270px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)] lg:gap-10 items-start">
          {/* Sticky / Collapsible Table of Contents */}
          <PrivacyTableOfContents
            items={POLICY_TOC_ITEMS}
            activeId={activeId}
            onSelect={scrollToSection}
            progress={scrollProgress}
          />

          {/* Policy Document Card */}
          <article className="rounded-2xl sm:rounded-3xl border border-[#D9DED7] bg-white shadow-[0_2px_16px_rgba(37,52,73,0.04)] px-5 sm:px-8 lg:px-11 py-6 sm:py-8">
            {/* Review Status Disclaimer */}
            <div className="mb-4">
              <CalloutBlock
                tone="info"
                title="Transparency & Draft Confirmation Notice"
                text={PRIVACY_POLICY_META.confirmationNote}
              />
            </div>

            {/* 01. Overview */}
            {overviewSection && <GenericSection section={overviewSection} />}

            {/* 02. Personal Data We Collect by Role */}
            <section
              id="roles-and-data"
              aria-labelledby="roles-and-data-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="02"
                title="Personal Data We Collect"
                summary="Data categories observed across the four user groups interacting with Residoz. Only data relevant to your role and actions is collected."
                headingId="roles-and-data-heading"
              />

              <div className="space-y-4">
                {ROLE_DATA_COLLECTION.map((group) => (
                  <div
                    key={group.role}
                    className="rounded-2xl border border-[#D9DED7] bg-[#FBF9F3]/60 overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 py-3.5 bg-[#F5F1E8]/80 border-b border-[#E5EBE7] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                      <h3 className="text-[15px] font-bold text-[#253449]">
                        {group.roleLabel}
                      </h3>
                      <span className="text-[11.5px] font-medium text-[#4F5D54]">
                        {group.accessScope}
                      </span>
                    </div>
                    <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#28513D] mb-2">
                          Categories of Data
                        </p>
                        <ul className="space-y-1.5 pl-4 list-disc marker:text-[#28513D]/70 text-[13.5px] text-[#2F3D34] leading-relaxed">
                          {group.dataCollected.map((entry, idx) => (
                            <li key={idx}>{entry}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#28513D] mb-2">
                            Primary Purposes
                          </p>
                          <ul className="space-y-1.5 pl-4 list-disc marker:text-[#253449]/60 text-[13.5px] text-[#2F3D34] leading-relaxed">
                            {group.primaryPurposes.map((purpose, idx) => (
                              <li key={idx}>{purpose}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#E5EBE7]">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6960]">
                            How It Is Collected
                          </p>
                          <p className="mt-1 text-[13px] text-[#4F5D54] leading-relaxed">
                            {group.collectionChannel}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 03. Purposes & Legal Basis */}
            {howWeUseSection && <GenericSection section={howWeUseSection} />}

            {/* 04. Sharing & Third-Party Services */}
            <section
              id="data-sharing"
              aria-labelledby="data-sharing-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="04"
                title="Data Sharing & Third-Party Services"
                summary="We do not sell personal data. Below are external services verifiable in the Residoz web application, plus infrastructure components pending backend verification."
                headingId="data-sharing-heading"
              />

              <p className="text-[14.5px] sm:text-[15px] text-[#2F3D34] leading-[1.75] mb-5">
                Information may also be shared: (a) between a PG operator and
                Residoz platform administrators as necessary to verify listings,
                subscriptions, or support issues; (b) publicly on the Residoz
                discovery website solely for approved PG listing details
                (property name, photos, rent range, amenities, and host contact
                details); and (c) with government authorities, law enforcement,
                or courts where required by applicable Indian law.
              </p>

              <div className="rounded-2xl border border-[#D9DED7] overflow-hidden">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[640px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                        <th scope="col" className="px-4 py-3">
                          Service / Component
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Data Involved
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Purpose &amp; Notes
                        </th>
                        <th scope="col" className="px-4 py-3 whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EBE7] text-[13.5px]">
                      {THIRD_PARTY_SERVICES.map((svc) => {
                        const badgeClass =
                          svc.status === "Unverified / Backend"
                            ? "bg-[#FDF3E2] text-[#846431] border-[#E9D1A1]"
                            : svc.status === "User-Initiated External Link"
                              ? "bg-[#EAF2FA] text-[#2B5B84] border-[#C8DCEB]"
                              : "bg-[#E8EEE7] text-[#19382A] border-[#C5D3C7]";
                        return (
                          <tr key={svc.name} className="align-top bg-white">
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-[#17251D]">
                                {svc.name}
                              </p>
                              <p className="text-xs text-[#5C6960] mt-0.5">
                                {svc.category}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                              {svc.dataInvolved}
                            </td>
                            <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                              <p>{svc.purpose}</p>
                              <p className="text-xs text-[#5C6960] mt-1">
                                {svc.privacyNote}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${badgeClass}`}
                              >
                                {svc.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* 05. Cookies & Browser Storage */}
            <section
              id="cookies-storage"
              aria-labelledby="cookies-storage-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="05"
                title="Cookies & Browser Storage"
                summary="Residoz does not include third-party advertising pixels, marketing cookies, or behavioral analytics SDKs in the current web frontend."
                headingId="cookies-storage-heading"
              />

              <div className="rounded-2xl border border-[#D9DED7] overflow-hidden mb-5">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[580px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                        <th scope="col" className="px-4 py-3">
                          Storage Type
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Mechanism
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Purpose
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Duration
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EBE7] text-[13.5px]">
                      {STORAGE_ENTRIES.map((entry) => (
                        <tr key={entry.category} className="align-top bg-white">
                          <td className="px-4 py-3.5 font-semibold text-[#17251D]">
                            {entry.category}
                          </td>
                          <td className="px-4 py-3.5 text-[#4F5D54]">
                            {entry.mechanism}
                          </td>
                          <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                            {entry.purpose}
                          </td>
                          <td className="px-4 py-3.5 text-[#4F5D54] leading-relaxed">
                            {entry.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="text-[13.5px] sm:text-sm text-[#4F5D54] leading-relaxed">
                You may clear browser storage and cookies at any time through
                your browser settings. Doing so will sign you out of the PG
                Admin or Super Admin portal and reset saved interface
                preferences. Because no non-essential tracking cookies are
                loaded by this frontend, a cookie consent banner is not
                currently displayed; if analytics or marketing cookies are added
                in the future, consent controls will be implemented prior to
                activation.
              </p>
            </section>

            {/* 06. Documents, Photos & Payments */}
            {documentsSection && <GenericSection section={documentsSection} />}

            {/* 07. Data Storage & Security */}
            {securitySection && <GenericSection section={securitySection} />}

            {/* 08. Data Retention & Deletion */}
            {retentionSection && <GenericSection section={retentionSection} />}

            {/* 09. Your Privacy Rights */}
            <section
              id="your-rights"
              aria-labelledby="your-rights-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="09"
                title="Your Privacy Rights"
                summary="Rights available to individuals (Data Principals) under India's Digital Personal Data Protection Act, 2023 and applicable transition rules."
                headingId="your-rights-heading"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                {USER_RIGHTS.map((right) => (
                  <div
                    key={right.title}
                    className="rounded-2xl border border-[#D9DED7] bg-[#FBF9F3]/70 p-4 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-[11px] font-mono font-medium text-[#28513D]">
                        {right.legalRef}
                      </p>
                      <h3 className="mt-1 text-[15px] font-bold text-[#17251D]">
                        {right.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] text-[#2F3D34] leading-relaxed">
                        {right.description}
                      </p>
                    </div>
                    <p className="pt-2.5 border-t border-[#E5EBE7] text-xs text-[#4F5D54] leading-relaxed">
                      <span className="font-semibold text-[#253449]">
                        How to request:
                      </span>{" "}
                      {right.howToExercise}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mb-5 rounded-2xl border border-[#28513D]/25 bg-[#E8EEE7]/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#17251D]">
                    Need to delete your Residoz account?
                  </p>
                  <p className="text-xs text-[#4F5D54] leading-relaxed">
                    Submit a DPDP account deletion request online without signing in and receive a tracking Reference ID.
                  </p>
                </div>
                <Link
                  to="/delete-account"
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Request Account Deletion
                </Link>
              </div>

              <CalloutBlock
                tone="neutral"
                title="Residents Whose Records Are Managed by a PG Operator"
                text="If you live in a PG that uses Residoz to manage room allocations, ID verification, rent, or deposits, your PG owner/operator is primarily responsible for the accuracy and day-to-day handling of your resident record. Please contact your PG operator first for routine updates; if you need assistance or believe your request was not resolved, contact Residoz at support@residoz.com."
              />
            </section>

            {/* 10. Children's Data */}
            {childrenSection && <GenericSection section={childrenSection} />}

            {/* 11. Data Breaches & International Transfers */}
            {breachSection && <GenericSection section={breachSection} />}

            {/* 12. Grievance Redressal & Contact */}
            <section
              id="grievance-redressal"
              aria-labelledby="grievance-redressal-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="12"
                title="Grievance Redressal & Contact"
                summary="How to reach Residoz for privacy inquiries, correction or deletion requests, or formal grievances."
                headingId="grievance-redressal-heading"
              />

              <div className="rounded-2xl border border-[#28513D]/25 bg-gradient-to-br from-[#F5F1E8] via-white to-[#E8EEE7]/60 p-5 sm:p-7">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#28513D]">
                        Grievance Officer / Privacy Contact
                      </p>
                      <p className="mt-1 text-base font-bold text-[#17251D]">
                        Designated Grievance Officer — Residoz
                      </p>
                      <p className="mt-1 text-xs text-[#5C6960]">
                        Official officer name, direct grievance email (if separate
                        from support), and legal entity name are pending
                        confirmation by the Residoz team.
                      </p>
                    </div>

                    <div className="space-y-2.5 text-sm">
                      <a
                        href={`mailto:${PRIVACY_POLICY_META.supportEmail}?subject=${encodeURIComponent("Privacy / Data Request — Residoz")}`}
                        className="inline-flex items-center gap-2.5 font-semibold text-[#28513D] hover:text-[#19382A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] rounded"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#E8EEE7] flex items-center justify-center shrink-0">
                          <Mail className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                        </span>
                        <span>{PRIVACY_POLICY_META.supportEmail}</span>
                      </a>

                      <div className="flex items-center gap-2.5 text-[#2F3D34]">
                        <span className="w-8 h-8 rounded-lg bg-[#E8EEE7] flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                        </span>
                        <span>{PRIVACY_POLICY_META.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#D9DED7] bg-white p-4 sm:p-5 space-y-2.5 text-[13.5px] text-[#2F3D34] leading-relaxed">
                    <p className="font-semibold text-[#253449]">
                      When submitting a privacy request, please include:
                    </p>
                    <ul className="pl-4 list-disc marker:text-[#28513D] space-y-1">
                      <li>Your full name and registered mobile number</li>
                      <li>
                        Your role (PG Owner/Admin, Resident, Listing Submitter,
                        or Visitor) and PG name if applicable
                      </li>
                      <li>
                        The specific right or concern (access, correction,
                        erasure, consent withdrawal, or security complaint)
                      </li>
                    </ul>
                    <p className="text-xs text-[#5C6960] pt-1">
                      Do not email unmasked Aadhaar/PAN numbers or passwords in
                      initial requests. If a grievance remains unresolved under
                      the DPDP Act framework once operational, you may escalate
                      to the Data Protection Board of India.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 13. Indian Legal Framework & Phased Commencement */}
            <section
              id="regulatory-status"
              aria-labelledby="regulatory-status-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="13"
                title="Indian Legal Framework & DPDP Commencement Status"
                summary="This policy is prepared with reference to India's evolving privacy framework as of December 20, 2026."
                headingId="regulatory-status-heading"
              />

              <p className="text-[14.5px] sm:text-[15px] text-[#2F3D34] leading-[1.75] mb-5">
                The Ministry of Electronics and Information Technology (MeitY)
                notified the Digital Personal Data Protection Rules, 2025 on
                November 13, 2025 (G.S.R. 846(E)) with a staggered commencement
                timeline. Alongside the DPDP framework, the Information
                Technology Act, 2000 (including Section 43A and the SPDI Rules,
                2011 until their scheduled omission on May 13, 2027), applicable
                CERT-In cyber incident directions, and general Indian consumer
                protection obligations under the Consumer Protection Act, 2019
                remain relevant considerations.
              </p>

              <div className="rounded-2xl border border-[#D9DED7] overflow-hidden">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[580px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                        <th scope="col" className="px-4 py-3">
                          Phase
                        </th>
                        <th scope="col" className="px-4 py-3 whitespace-nowrap">
                          Effective Date
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Key Scope
                        </th>
                        <th scope="col" className="px-4 py-3 whitespace-nowrap">
                          Status (Dec 2026)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EBE7] text-[13.5px]">
                      {LEGAL_MILESTONES.map((row) => (
                        <tr key={row.phase} className="align-top bg-white">
                          <td className="px-4 py-3.5 font-semibold text-[#17251D]">
                            {row.phase}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12.5px] text-[#253449] whitespace-nowrap">
                            {row.effectiveDate}
                          </td>
                          <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                            {row.scope}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                                row.status === "In Force"
                                  ? "bg-[#E8EEE7] text-[#19382A] border-[#C5D3C7]"
                                  : "bg-[#FDF3E2] text-[#846431] border-[#E9D1A1]"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* 14. Policy Updates & Items Requiring Confirmation */}
            {updatesSection && (
              <section
                id={updatesSection.id}
                aria-labelledby={`${updatesSection.id}-heading`}
                className="scroll-mt-28 pt-8 sm:pt-10"
              >
                <SectionHeader
                  number={updatesSection.number}
                  title={updatesSection.title}
                  summary={updatesSection.summary}
                  headingId={`${updatesSection.id}-heading`}
                />
                <PolicyBlocks blocks={updatesSection.blocks} />

                <div className="mt-6 rounded-2xl border border-[#D9DED7] bg-[#FBF9F3] p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#253449] mb-3">
                    Confirmation Checklist (Residoz Team)
                  </p>
                  <ul className="space-y-2 pl-5 list-disc marker:text-[#846431] text-[13.5px] text-[#2F3D34] leading-relaxed">
                    {UNVERIFIED_LEGAL_DETAILS.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                {/* Back to Home */}
                <div className="mt-8 pt-6 border-t border-[#E5EBE7] flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#28513D] hover:text-[#19382A] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D] rounded"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back to Residoz Home</span>
                  </Link>
                  <p className="text-xs text-[#5C6960]">
                    Version {PRIVACY_POLICY_META.version} • Last Updated{" "}
                    {PRIVACY_POLICY_META.lastUpdatedDate}
                  </p>
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;

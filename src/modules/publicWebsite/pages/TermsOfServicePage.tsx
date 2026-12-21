import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  FileText,
  Info,
  Mail,
  MapPin,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { SeoHead } from "../../../components/common/SeoHead";
import { PrivacyTableOfContents } from "../components/privacy/PrivacyTableOfContents";
import {
  TERMS_HIGHLIGHTS,
  TERMS_META,
  TERMS_ROLE_ROWS,
  TERMS_SECTIONS,
  TERMS_SUBSCRIPTION_ROWS,
  TERMS_TOC_ITEMS,
  type TermsContentBlock,
  type TermsSection,
} from "../data/termsOfServiceData";

const getSectionById = (id: string): TermsSection | undefined =>
  TERMS_SECTIONS.find((section) => section.id === id);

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
          icon: (
            <AlertTriangle
              className="w-4 h-4 text-[#9A6B27] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ),
        }
      : tone === "info"
        ? {
            wrap: "bg-[#EAF2FA]/80 border-[#C8DCEB] text-[#1F3F5B]",
            title: "text-[#1D3B57]",
            icon: (
              <Info
                className="w-4 h-4 text-[#2B5B84] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ),
          }
        : {
            wrap: "bg-[#F5F1E8]/80 border-[#D9DED7] text-[#2F3D34]",
            title: "text-[#17251D]",
            icon: (
              <ShieldCheck
                className="w-4 h-4 text-[#28513D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
            ),
          };

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 flex items-start gap-3 ${styles.wrap}`}
    >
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

const TermsBlocks: React.FC<{ blocks: TermsContentBlock[] }> = ({ blocks }) => (
  <div className="space-y-4">
    {blocks.map((block, index) => {
      if (block.type === "subheading" && block.text) {
        return (
          <h3 key={index} className="text-base font-semibold text-[#253449] pt-2">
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

const GenericSection: React.FC<{ section: TermsSection }> = ({ section }) => (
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
    <TermsBlocks blocks={section.blocks} />
  </section>
);

export const TermsOfServicePage: React.FC = () => {
  const location = useLocation();
  const [activeId, setActiveId] = useState<string>(TERMS_TOC_ITEMS[0].id);
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  // Smooth scroll inside PublicLayout's #public-scroll-container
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

  // Support direct hash links (e.g. /terms-of-service#subscriptions-billing)
  useEffect(() => {
    const hash = location.hash.replace("#", "").trim();
    if (!hash) return;
    if (!TERMS_TOC_ITEMS.some((item) => item.id === hash)) return;

    const timer = window.setTimeout(() => {
      scrollToSection(hash);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [location.hash, scrollToSection]);

  // Track active section & progress inside #public-scroll-container
  useEffect(() => {
    const container = document.getElementById("public-scroll-container");
    if (!container) return;

    let rafId: number | null = null;

    const updateScrollState = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const maxScroll = Math.max(1, scrollHeight - clientHeight);
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)));

      const containerRect = container.getBoundingClientRect();
      const threshold = containerRect.top + 140;
      let currentId = TERMS_TOC_ITEMS[0].id;

      for (const item of TERMS_TOC_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= threshold) {
          currentId = item.id;
        }
      }

      if (scrollTop + clientHeight >= scrollHeight - 24) {
        currentId = TERMS_TOC_ITEMS[TERMS_TOC_ITEMS.length - 1].id;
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

  const renderSection = (id: string) => {
    const section = getSectionById(id);
    return section ? <GenericSection section={section} /> : null;
  };

  return (
    <div className="w-full bg-[#FDFCF8] text-[#17251D]">
      <SeoHead
        title="Terms of Service | Residoz — PG & Property Management Platform"
        description="Read the Terms & Conditions governing Residoz's PG discovery directory, management web portal, and mobile apps, including subscriptions, listings, KYC rules, and account deletion."
        canonicalPath={TERMS_META.canonicalPath}
      />

      {/* Hero Banner */}
      <section className="relative bg-gradient-to-b from-[#19382A] to-[#204534] text-white border-b border-[#19382A]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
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
              Terms of Service
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-medium mb-4">
                <FileText className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                <span>Platform Terms &amp; Rules</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight font-display text-white">
                Terms of Service
              </h1>

              <p className="mt-4 text-sm sm:text-base lg:text-[17px] text-emerald-50/90 leading-relaxed max-w-2xl">
                Clear, plain-language terms covering the Residoz website, mobile
                apps, PG discovery listings, subscriptions, rent and deposit
                records, user responsibilities, and account deletion.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
              <Link
                to="/privacy-policy"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#19382A] hover:bg-[#F5F1E8] text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Privacy Policy</span>
              </Link>
            </div>
          </div>

          <dl className="mt-10 pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-5 text-xs sm:text-[13px]">
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Last Updated
              </dt>
              <dd className="mt-1 text-white font-semibold">
                {TERMS_META.lastUpdated}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Version
              </dt>
              <dd className="mt-1 text-white font-mono font-semibold">
                v{TERMS_META.version}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Governing Law
              </dt>
              <dd className="mt-1 text-white font-semibold">
                {TERMS_META.jurisdiction}
              </dd>
            </div>
            <div>
              <dt className="text-emerald-200/75 uppercase tracking-wider text-[10.5px] font-semibold">
                Effective Date
              </dt>
              <dd className="mt-1 text-white/90 font-medium">
                {TERMS_META.effectiveDate}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
        {/* At a Glance Cards */}
        <section
          aria-label="Terms summary at a glance"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 sm:mb-10"
        >
          {TERMS_HIGHLIGHTS.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#D9DED7] bg-white p-4 sm:p-5 shadow-[0_1px_6px_rgba(37,52,73,0.03)]"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#253449]">
                {item.label}
              </p>
              <p className="mt-1.5 text-base font-bold text-[#19382A] font-display">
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
          <PrivacyTableOfContents
            items={TERMS_TOC_ITEMS}
            activeId={activeId}
            onSelect={scrollToSection}
            progress={scrollProgress}
            ariaLabel="Terms of service table of contents"
            mobileLabel="Terms of service sections"
          />

          <article className="rounded-2xl sm:rounded-3xl border border-[#D9DED7] bg-white shadow-[0_2px_16px_rgba(37,52,73,0.04)] px-5 sm:px-8 lg:px-11 py-6 sm:py-8">
            <div className="mb-4">
              <CalloutBlock
                tone="info"
                title="Draft & Operator Confirmation Notice"
                text={TERMS_META.operatorNote}
              />
            </div>

            {renderSection("introduction")}
            {renderSection("definitions")}
            {renderSection("platform-scope")}
            {renderSection("eligibility-accounts")}

            {/* 05. User Roles & Access Table */}
            <section
              id="user-roles"
              aria-labelledby="user-roles-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="05"
                title="User Roles & Access Boundaries"
                summary="Each role operates inside strict access permissions and tenant isolation boundaries."
                headingId="user-roles-heading"
              />

              <div className="rounded-2xl border border-[#D9DED7] overflow-hidden">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[600px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                        <th scope="col" className="px-4 py-3">
                          Role
                        </th>
                        <th scope="col" className="px-4 py-3 whitespace-nowrap">
                          Primary Channel
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Key Scope &amp; Responsibilities
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EBE7] text-[13.5px]">
                      {TERMS_ROLE_ROWS.map((row) => (
                        <tr key={row.role} className="align-top bg-white">
                          <td className="px-4 py-3.5 font-semibold text-[#17251D] whitespace-nowrap">
                            {row.role}
                          </td>
                          <td className="px-4 py-3.5 text-[#4F5D54]">
                            {row.channel}
                          </td>
                          <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                            {row.responsibilities}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {renderSection("pg-admin-duties")}
            {renderSection("resident-duties")}
            {renderSection("property-listings")}
            {renderSection("rent-deposits")}

            {/* 10. Subscriptions, Trials & Renewals */}
            <section
              id="subscriptions-billing"
              aria-labelledby="subscriptions-billing-heading"
              className="scroll-mt-28 py-8 sm:py-10 border-b border-[#E5EBE7]"
            >
              <SectionHeader
                number="10"
                title="PG Owner Subscriptions, Trials & Renewals"
                summary="Paid plans govern active properties and configured rentable beds (counting AVAILABLE, OCCUPIED, RESERVED, and MAINTENANCE)."
                headingId="subscriptions-billing-heading"
              />

              <div className="space-y-4 mb-6 text-[14.5px] sm:text-[15px] text-[#2F3D34] leading-[1.75]">
                <ul className="space-y-2.5 pl-5 list-disc marker:text-[#28513D]">
                  <li>
                    <strong>45-Day Free Trial:</strong> New Tenant organizations receive a 45-day free trial limited by default to 50 configured rentable beds and 2 active properties.
                  </li>
                  <li>
                    <strong>Manual UPI Payment &amp; Verification:</strong> Fees are paid in INR via Residoz&apos;s designated UPI ID/QR. PG Admins submit the 12-digit UTR reference (and optional screenshot). Subscriptions activate only after Super Admin approval; duplicate or unverifiable UTRs are rejected. No automated card/AutoPay renewal is implemented.
                  </li>
                  <li>
                    <strong>Renewals, Upgrades &amp; Proration:</strong> Renewing the same plan early extends validity from the current period end (or trial end). Upgrading/switching to a different plan applies prorated credit for unused days of an active paid plan. Downgrading below existing active properties or configured beds is blocked.
                  </li>
                  <li>
                    <strong>Plan Capacity Limits:</strong> Adding properties or beds beyond plan limits is blocked without deleting any existing records.
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[#D9DED7] overflow-hidden">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[580px] text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                        <th scope="col" className="px-4 py-3 whitespace-nowrap">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Meaning
                        </th>
                        <th scope="col" className="px-4 py-3">
                          Access Level
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EBE7] text-[13.5px]">
                      {TERMS_SUBSCRIPTION_ROWS.map((row) => (
                        <tr key={row.state} className="align-top bg-white">
                          <td className="px-4 py-3.5">
                            <code className="px-2 py-0.5 rounded bg-[#E8EEE7] text-[#19382A] font-mono text-[11.5px] font-semibold">
                              {row.state}
                            </code>
                          </td>
                          <td className="px-4 py-3.5 text-[#2F3D34] leading-relaxed">
                            {row.meaning}
                          </td>
                          <td className="px-4 py-3.5 text-[#4F5D54] leading-relaxed">
                            {row.access}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {renderSection("fees-refunds")}
            {renderSection("data-privacy")}
            {renderSection("user-content-kyc")}
            {renderSection("third-party-services")}
            {renderSection("availability-updates")}
            {renderSection("intellectual-property")}
            {renderSection("prohibited-conduct")}
            {renderSection("suspension-deletion")}
            {renderSection("limitation-liability")}
            {renderSection("indemnification")}
            {renderSection("dispute-resolution")}
            {renderSection("changes-to-terms")}

            {/* 23. Contact Information */}
            <section
              id="contact"
              aria-labelledby="contact-heading"
              className="scroll-mt-28 pt-8 sm:pt-10"
            >
              <SectionHeader
                number="23"
                title="Contact Information"
                summary="Reach out to the Residoz team for legal notices, subscription enquiries, or privacy/deletion requests."
                headingId="contact-heading"
              />

              <div className="rounded-2xl border border-[#28513D]/25 bg-gradient-to-br from-[#F5F1E8] via-white to-[#E8EEE7]/60 p-5 sm:p-7">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#28513D]">
                        Platform Operator
                      </p>
                      <p className="mt-1 text-base font-bold text-[#17251D]">
                        Residoz (Website &amp; Mobile Apps)
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C6960]">
                        Legal operator name, registered address, and canonical
                        phone number pending final confirmation.
                      </p>
                    </div>

                    <div className="space-y-2.5 text-sm">
                      <a
                        href={`mailto:${TERMS_META.supportEmail}?subject=${encodeURIComponent(
                          "Terms & Legal Enquiry — Residoz",
                        )}`}
                        className="inline-flex items-center gap-2.5 font-semibold text-[#28513D] hover:text-[#19382A] transition-colors rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]"
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#E8EEE7] flex items-center justify-center shrink-0">
                          <Mail className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                        </span>
                        <span>{TERMS_META.supportEmail}</span>
                      </a>

                      <div className="flex items-center gap-2.5 text-[#2F3D34]">
                        <span className="w-8 h-8 rounded-lg bg-[#E8EEE7] flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4 text-[#28513D]" aria-hidden="true" />
                        </span>
                        <span>{TERMS_META.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#D9DED7] bg-white p-4 sm:p-5 space-y-3 print:hidden">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#253449]">
                      Related Legal Pages
                    </p>
                    <div className="flex flex-col gap-2 text-sm">
                      <Link
                        to="/privacy-policy"
                        className="font-semibold text-[#28513D] hover:text-[#19382A] hover:underline"
                      >
                        Privacy Policy →
                      </Link>
                      <Link
                        to="/delete-account"
                        className="font-semibold text-[#28513D] hover:text-[#19382A] hover:underline"
                      >
                        Request Account Deletion (DPDP) →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E5EBE7] flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#28513D] hover:text-[#19382A] transition-colors rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Back to Residoz Home</span>
                </Link>
                <p className="text-xs text-[#5C6960]">
                  Version {TERMS_META.version} • Last Updated{" "}
                  {TERMS_META.lastUpdated}
                </p>
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
};

export default TermsOfServicePage;

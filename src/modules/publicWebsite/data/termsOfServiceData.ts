export interface TermsTocItem {
  id: string;
  number: string;
  title: string;
}

export interface TermsHighlight {
  label: string;
  value: string;
  detail: string;
}

export interface TermsRoleRow {
  role: string;
  channel: string;
  responsibilities: string;
}

export interface TermsSubscriptionRuleRow {
  state: string;
  meaning: string;
  access: string;
}

export interface TermsContentBlock {
  type: "paragraph" | "list" | "callout" | "subheading";
  text?: string;
  items?: string[];
  tone?: "info" | "warning" | "neutral";
  title?: string;
}

export interface TermsSection {
  id: string;
  number: string;
  title: string;
  summary?: string;
  blocks: TermsContentBlock[];
}

export const TERMS_META = {
  platformName: "Residoz",
  version: "1.1",
  lastUpdated: "December 21, 2026",
  effectiveDate: "Pending final operator confirmation",
  jurisdiction: "India",
  supportEmail: "support@residoz.com",
  location: "Pune, Maharashtra, India",
  canonicalPath: "/terms-of-service",
  operatorNote:
    "These Terms reflect the verified Residoz web and mobile platform workflows as of December 21, 2026. Legal operator name, GST/refund policies, and registered street address are marked for confirmation prior to final statutory publication.",
};

export const TERMS_HIGHLIGHTS: TermsHighlight[] = [
  {
    label: "Platform Role",
    value: "SaaS & Discovery",
    detail: "Residoz does not own, operate, or lease any listed PG property",
  },
  {
    label: "Free Trial",
    value: "45 Days Free",
    detail: "Up to 50 configured beds & 2 active properties; 3-day grace period",
  },
  {
    label: "Rent Payments",
    value: "Direct to Host",
    detail: "Residoz logs rent & deposits as records — never holds resident funds",
  },
  {
    label: "Governing Law",
    value: "Laws of India",
    detail: "Aligned with IT Act, 2000 & DPDP Act, 2023 framework",
  },
];

export const TERMS_TOC_ITEMS: TermsTocItem[] = [
  { id: "introduction", number: "01", title: "Introduction & Acceptance" },
  { id: "definitions", number: "02", title: "Definitions" },
  { id: "platform-scope", number: "03", title: "Platform Role & Scope" },
  { id: "eligibility-accounts", number: "04", title: "Eligibility & Accounts" },
  { id: "user-roles", number: "05", title: "User Roles & Access" },
  { id: "pg-admin-duties", number: "06", title: "PG Owner Responsibilities" },
  { id: "resident-duties", number: "07", title: "Resident Responsibilities" },
  { id: "property-listings", number: "08", title: "Property Listings & Accuracy" },
  { id: "rent-deposits", number: "09", title: "Rent, Deposits & Billing" },
  { id: "subscriptions-billing", number: "10", title: "Subscriptions, Trials & Renewals" },
  { id: "fees-refunds", number: "11", title: "Fees & Refund Policy" },
  { id: "data-privacy", number: "12", title: "Data Privacy & DPDP" },
  { id: "user-content-kyc", number: "13", title: "User Content & KYC Uploads" },
  { id: "third-party-services", number: "14", title: "Third-Party Services & Alerts" },
  { id: "availability-updates", number: "15", title: "Availability & App Updates" },
  { id: "intellectual-property", number: "16", title: "Intellectual Property" },
  { id: "prohibited-conduct", number: "17", title: "Prohibited Activities" },
  { id: "suspension-deletion", number: "18", title: "Suspension & Deletion" },
  { id: "limitation-liability", number: "19", title: "Limitation of Liability" },
  { id: "indemnification", number: "20", title: "Indemnification" },
  { id: "dispute-resolution", number: "21", title: "Disputes & Governing Law" },
  { id: "changes-to-terms", number: "22", title: "Changes to Terms" },
  { id: "contact", number: "23", title: "Contact Information" },
];

export const TERMS_ROLE_ROWS: TermsRoleRow[] = [
  {
    role: "Super Admin (SUPER_ADMIN)",
    channel: "Web Console (/admin)",
    responsibilities:
      "Onboards/manages Tenant organizations and PG Admins; approves, edits, rejects, or claims Free Listings; verifies manual UPI subscription payments; reviews DPDP account deletion requests.",
  },
  {
    role: "PG Owner / Admin (PG_ADMIN)",
    channel: "Web Portal & Mobile App",
    responsibilities:
      "Operates strictly inside an isolated Tenant workspace; manages properties, rooms, beds, residents, KYC review, automated rent billing, deposits, enquiries, announcements, and subscriptions.",
  },
  {
    role: "Resident (PG_USER / RESIDENT)",
    channel: "Mobile App / Resident Flows & /delete-account",
    responsibilities:
      "Blocked from the web admin dashboard. Provides truthful profile and KYC info, follows the One Active Bed Rule, settles rent/deposits directly with the PG Owner, and uses enquiries lawfully.",
  },
  {
    role: "Public Visitor",
    channel: "Public Website",
    responsibilities:
      "Browses PG listings, looks up properties by code, contacts hosts directly, submits authorized Free Listings, reads legal policies, and submits DPDP deletion requests.",
  },
];

export const TERMS_SUBSCRIPTION_ROWS: TermsSubscriptionRuleRow[] = [
  {
    state: "TRIAL",
    meaning: "45-day free trial for newly onboarded Tenant organizations",
    access: "Full management access up to 50 configured beds and 2 active properties (default).",
  },
  {
    state: "ACTIVE",
    meaning: "Paid plan manually verified and approved by Super Admin",
    access: "Full access within plan limits on activeProperties and configured rentable beds.",
  },
  {
    state: "PENDING_VERIFICATION",
    meaning: "UPI payment UTR/screenshot submitted, awaiting bank reconciliation",
    access: "Zero-downtime protection: existing operations remain active during review.",
  },
  {
    state: "GRACE_PERIOD",
    meaning: "3-day window after trial or paid plan expiry",
    access: "Short buffer to renew before transitioning to read-only EXPIRED status.",
  },
  {
    state: "EXPIRED",
    meaning: "Validity ended without active renewal",
    access: "Mutating actions blocked; read-only records, PDF receipts, CSV exports, and renewal remain open.",
  },
];

export const TERMS_SECTIONS: TermsSection[] = [
  {
    id: "introduction",
    number: "01",
    title: "Introduction & Acceptance of Terms",
    summary: "How these Terms form a binding agreement when you use Residoz.",
    blocks: [
      {
        type: "paragraph",
        text: "These Terms & Conditions ('Terms') are an electronic record under India's Information Technology Act, 2000 and govern your access to and use of the Residoz website (https://residoz.in), public PG discovery directory, web management portal, and Android/iOS mobile applications (collectively, the 'Platform').",
      },
      {
        type: "paragraph",
        text: "By browsing the Platform, registering an account, submitting a free PG listing, using the PG management portal or mobile app, or submitting an account deletion request, you agree to these Terms and our Privacy Policy (/privacy-policy). If you act for a PG business or organization ('Tenant'), you confirm you have authority to bind that business. If you do not agree, please do not use the Platform.",
      },
    ],
  },
  {
    id: "definitions",
    number: "02",
    title: "Definitions & Interpretation",
    blocks: [
      {
        type: "list",
        items: [
          "Account: A login identity tied to a verified +91 mobile number under SUPER_ADMIN, PG_ADMIN, or PG_USER / RESIDENT.",
          "Free Listing: An unauthenticated public PG submission created via /list-your-pg that starts in PENDING_APPROVAL and goes live only after Super Admin review.",
          "PG Admin / PG Owner (PG_ADMIN): An authorized operator managing properties, beds, residents, billing, deposits, enquiries, and subscriptions under a Tenant organization.",
          "Resident (PG_USER / RESIDENT): An individual accommodated at or registered to a PG Admin's Property whose stay records are managed on Residoz.",
          "Subscription Plan: A trial or paid SaaS tier defining activeProperties limits, configured rentable bed limits, billing cycle, duration, and price.",
          "Tenant / Tenant Organization: An isolated multi-tenant workspace separated by tenantId and identified by a unique tenant code.",
          "Verified Partner: An active onboarded Tenant property managed on Residoz, distinguished from an unlinked public Free Listing.",
        ],
      },
    ],
  },
  {
    id: "platform-scope",
    number: "03",
    title: "Platform Role & Scope of Service",
    summary: "Residoz is strictly a software and discovery platform — not a landlord, broker, or escrow provider.",
    blocks: [
      {
        type: "paragraph",
        text: "Residoz provides a multi-tenant Paying Guest (PG) management SaaS platform (website and mobile apps) alongside a public PG discovery directory. Residoz does not own, lease, manage, physically inspect, or operate any listed PG property.",
      },
      {
        type: "callout",
        tone: "info",
        title: "No Party to Rental Agreements",
        text: "All accommodation arrangements, house rules, check-in/check-out policies, notice periods, rent amounts, maintenance charges, and security deposits are strictly between the independent PG Owner/Operator (Tenant) and the Resident (PG_USER). Residoz is not a party to any rental, hostel, or deposit agreement.",
      },
      {
        type: "paragraph",
        text: "On the current web portal, dashboard login is restricted strictly to PG_ADMIN and SUPER_ADMIN roles. Residents use supported mobile app / resident flows and the public discovery and account deletion pages.",
      },
    ],
  },
  {
    id: "eligibility-accounts",
    number: "04",
    title: "Eligibility, Registration & One Active Bed Rule",
    blocks: [
      {
        type: "list",
        items: [
          "Age & Capacity: You must be at least 18 years old and legally competent to contract under the Indian Contract Act, 1872 to manage a PG Admin account, subscribe to a paid plan, or submit a Free Listing. For minor residents (under 18), PG Admins must obtain verifiable parental or guardian consent consistent with Section 9 of the DPDP Act, 2023.",
          "Account Types & Onboarding: PG Admins are onboarded under a Tenant organization code. Residents (PG_USER) may self-register using a Property Code (or Tenant Code) and verified +91 mobile number, or be onboarded by a PG Admin.",
          "One Active Bed Rule & Transfers: A Resident may hold only one active OCCUPIED bed at a time. Re-registering or transferring to a new PG requires the current PG Admin to release/vacate the existing bed first, and automatically revokes prior active login sessions.",
          "Credentials, OTPs & Sessions: Accounts are tied to verified +91 mobile numbers. You are solely responsible for safeguarding passwords, OTP codes, and active sessions, and for using Logout or Logout All Devices if a device is lost or compromised.",
        ],
      },
    ],
  },
  {
    id: "pg-admin-duties",
    number: "06",
    title: "PG Owner / Administrator Responsibilities",
    summary: "Independent operators are fully responsible for legal compliance, accuracy, KYC, and resident relationships.",
    blocks: [
      {
        type: "list",
        items: [
          "Accommodation Compliance: Comply with applicable central, state, and local laws covering PGs, hostels, safety/fire standards, municipal licenses, police tenant verification, GST/taxes, and consumer protection.",
          "Accuracy of Data: Maintain truthful property details, rent ranges, sharing types, bed availability, house rules, contact info, and photographs.",
          "Lawful KYC & Privacy Handling: Obtain required notices/consents before storing Resident personal data or ID proofs, practise data minimization (e.g., masked Aadhaar where permissible), verify ID proofs responsibly, and protect Resident privacy.",
          "Bed Releases & Financial Reconciliation: Promptly vacate/release departed residents' beds so transfers are unblocked under the One Active Bed Rule; reconcile actual funds received directly from Residents; and handle deposit refunds/deductions fairly and lawfully.",
          "Authentic Billing Proofs: Submit only genuine 12-digit UPI UTR references and authentic screenshots for Residoz subscription verification.",
        ],
      },
    ],
  },
  {
    id: "resident-duties",
    number: "07",
    title: "Resident Responsibilities",
    blocks: [
      {
        type: "list",
        items: [
          "Provide accurate +91 mobile, profile, and KYC information during onboarding or self-registration.",
          "Independently verify property conditions, safety, hygiene, amenities, pricing, availability, and deposit/refund terms directly with the PG Owner before transferring funds or moving in.",
          "Ensure your previous PG Admin releases your active bed before attempting to transfer or re-register at another PG.",
          "Pay rent, maintenance charges, and security deposits directly to your PG Owner/Operator under your mutual agreement.",
          "Use enquiries and complaints respectfully for legitimate property issues. Note that requesting account deletion does not cancel unpaid rent dues or active bed occupancy.",
        ],
      },
    ],
  },
  {
    id: "property-listings",
    number: "08",
    title: "Property Listings & Information Accuracy",
    summary: "How Verified Partners and publicly submitted Free Listings are moderated and displayed.",
    blocks: [
      {
        type: "list",
        items: [
          "Verified Partners vs. Free Listings: Public discovery distinguishes between onboarded Verified Partners (active Tenant properties) and Free Listings (publicly submitted listings).",
          "No Property Guarantee: Listing approval checks basic submission completeness only. Residoz does not guarantee property safety, hygiene, amenities, pricing accuracy, host conduct, or real-time room availability.",
          "Submission Requirements: Unauthenticated Free Listing submitters must provide accurate property details, contact number, valid rent range (`startingRent <= maxRent`), and at least one genuine photo — and confirm authority to advertise the property.",
          "Moderation & Editing Rights: Free Listings start in PENDING_APPROVAL and go live only after Super Admin review. Residoz may edit formatting/typos, reject submissions, resolve duplicates, or unpublish any listing without prior notice.",
          "Display License & Outreach Consent: By submitting a Free Listing, you grant Residoz a non-exclusive license to publicly display submitted details and photos, and consent to being contacted (including via WhatsApp or phone) regarding approval and onboarding.",
          "Listing Claiming: Approved public listings may be linked/claimed by an onboarded Tenant organization upon Super Admin verification.",
        ],
      },
    ],
  },
  {
    id: "rent-deposits",
    number: "09",
    title: "Rent, Security Deposits & Financial Records",
    summary: "Residoz is an accounting ledger for rent and deposits — not a payment gateway or escrow.",
    blocks: [
      {
        type: "paragraph",
        text: "Residoz does not process, collect, hold, or escrow Resident rent or security deposit payments. Rent bills, payment entries (Cash, UPI, Card, Bank Transfer, Cheque, Net Banking), reversals, deposit records, deductions, refunds, and downloadable PDF receipts are management records logged by the PG Admin for payments settled directly between the PG Owner and Resident.",
      },
      {
        type: "list",
        items: [
          "Automated Monthly Billing & Overdue Tracking: Once a bed is allocated, the Platform automatically generates monthly rent bills on or after the bed's configured `dueDayOfMonth` (default: 5th) and flags unpaid bills past `dueDate` as OVERDUE, triggering reminders to both PG Admins and Residents.",
          "Ledger Integrity Safeguards: Duplicate bill generation per Resident per billing period is prevented, overpayments above the outstanding balance are restricted, lump-sum payments settle oldest unpaid bills in FIFO order, and reversed payments remain recorded in an immutable reversal audit trail (`PAYMENT_REVERSED`) rather than being silently deleted.",
          "No Liability for Financial Disputes: Residoz is not responsible for the accuracy of PG Admin-entered amounts, late fees, payment reversals, offline transfers, or disputes over security deposit deductions and refunds. PG Admins remain responsible for reconciling actual funds received.",
        ],
      },
    ],
  },
  {
    id: "fees-refunds",
    number: "11",
    title: "Platform Fees & Refund Policy",
    blocks: [
      {
        type: "paragraph",
        text: "Paid Subscription Plan fees are billed in Indian Rupees (INR / ₹) via Residoz's designated UPI ID or QR code. Live plans and prices inside the authenticated Subscription & Billing portal (/subscription) govern actual purchases.",
      },
      {
        type: "callout",
        tone: "warning",
        title: "GST & Subscription Refund Terms — To Be Confirmed",
        text: "No automated subscription refund workflow exists in the current platform. Before final publication, the Residoz operator must confirm and publish: (1) whether Starter/Growth/Pro prices include or exclude GST (and SAC/invoicing details), (2) refund/cancellation eligibility for verified subscriptions, (3) handling and timeline for duplicate, overpaid, or rejected UPI transfers where funds were debited, and (4) non-cashability of unused prorated credits upon closure.",
      },
      {
        type: "paragraph",
        text: "Resident rent, booking token, and security deposit refunds are strictly between the PG Owner and Resident; Residoz holds no Resident funds and issues no Resident rent refunds.",
      },
    ],
  },
  {
    id: "data-privacy",
    number: "12",
    title: "Data Privacy & Personal Information",
    blocks: [
      {
        type: "paragraph",
        text: "Our collection, use, storage, sharing, and protection of personal data are governed by our Privacy Policy (/privacy-policy), incorporated into these Terms by reference. Residoz operates with reference to India's Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 (DPDP Act) alongside the staggered DPDP Rules, 2025 (Phase 1: Nov 13, 2025; Phase 2: Nov 13, 2026; Phase 3: May 13, 2027).",
      },
      {
        type: "paragraph",
        text: "Residoz acts as a Data Fiduciary for platform accounts, Free Listings, billing, and site operations, and as a Data Processor supporting PG Admins with Resident records inside isolated Tenant workspaces. Users may submit account deletion requests without signing in at /delete-account.",
      },
    ],
  },
  {
    id: "user-content-kyc",
    number: "13",
    title: "User Content, KYC / ID Proofs & Upload Rules",
    blocks: [
      {
        type: "list",
        items: [
          "ID Proof Uploads & Verification: Residents may upload ID proofs (AADHAAR, PAN, PASSPORT, DRIVING_LICENSE, COLLEGE_ID, OTHER). Verification (VERIFIED / REJECTED) is performed solely by the Resident's PG_ADMIN. Residoz does not authenticate government IDs or conduct background checks.",
          "File Format & Size Rules: Uploaded files (property photos, profile photos, ID proofs, enquiry attachments, and payment screenshots) must be valid images (JPEG, PNG, WebP, or GIF) up to 5 MB per file under backend upload rules.",
          "Acceptable Content: Uploads must not contain illegal, defamatory, infringing, fraudulent, forged, or malicious content. You retain ownership of content you submit and grant Residoz a non-exclusive license to store, process, and (for public listings) display it to operate the Platform.",
          "Enquiries & Announcements: Residents and PG Admins must use the enquiry/complaint system and announcements strictly for legitimate property communication.",
        ],
      },
    ],
  },
  {
    id: "third-party-services",
    number: "14",
    title: "Communications, Notifications & Third-Party Services",
    blocks: [
      {
        type: "paragraph",
        text: "By registering or submitting a listing, you consent to receive operational alerts via Firebase push notifications, in-app notifications, and WhatsApp/SMS (such as onboarding credentials, OTPs, rent due/overdue alerts, enquiry responses, announcements, listing status updates, and subscription expiry warnings).",
      },
      {
        type: "paragraph",
        text: "Residoz uses best-effort delivery for scheduled alerts and notifications and is not liable for delays caused by third-party networks, telecom filters, device settings, or revoked push tokens.",
      },
      {
        type: "paragraph",
        text: "The Platform uses third-party infrastructure and integrations including MongoDB (database), Cloudinary (media storage), Firebase (push notifications), Google Fonts (web typography), `api.qrserver.com` (dynamic UPI QR image rendering in web checkout when no static QR is provided), Unsplash (fallback enquiry placeholder), and user-initiated WhatsApp (`wa.me`) links. Third-party services are governed by their own terms and privacy policies.",
      },
    ],
  },
  {
    id: "availability-updates",
    number: "15",
    title: "Platform Availability, Maintenance & App Updates",
    blocks: [
      {
        type: "paragraph",
        text: "The Platform, automated billing/subscription schedulers, and third-party integrations (MongoDB, Cloudinary, Firebase) are provided on an 'as-is' and 'as-available' basis without warranty of uninterrupted uptime.",
      },
      {
        type: "list",
        items: [
          "Mandatory Mobile App Updates: Access via Android/iOS mobile apps may be blocked (`FORCE_UPDATE_REQUIRED`) if the installed app version or build falls below the minimum supported version.",
          "Maintenance & Exports: Temporary downtime may occur for security updates or maintenance. PG Admins are encouraged to periodically export CSV data and PDF receipts for independent record-keeping.",
        ],
      },
    ],
  },
  {
    id: "intellectual-property",
    number: "16",
    title: "Intellectual Property Rights",
    blocks: [
      {
        type: "paragraph",
        text: "All rights in the Residoz name, logo, brand assets, UI design system, website, mobile apps, software code, APIs, and documentation belong exclusively to the Residoz operator or its licensors. Subject to compliance with these Terms, you are granted a limited, non-exclusive, non-transferable, revocable license to use the Platform strictly for legitimate PG discovery or property management.",
      },
    ],
  },
  {
    id: "prohibited-conduct",
    number: "17",
    title: "Prohibited Activities & Platform Security",
    blocks: [
      {
        type: "list",
        items: [
          "Bypassing authentication, role restrictions, or multi-tenant data isolation (`tenantId` boundaries).",
          "Bypassing rate limits (on login, OTP, public listing, or deletion endpoints) or anti-spam checks (honeypot traps).",
          "Scraping listings, harvesting contact numbers, or reverse-engineering the Platform.",
          "Creating fake or duplicate accounts, unauthorized Free Listings, forged ID proofs, or fake/duplicate UPI UTR references or screenshots.",
          "Submitting malicious or unauthorized account deletion requests for another person's account.",
          "Uploading malware or abusing Residents, PG Owners, visitors, or support personnel.",
        ],
      },
    ],
  },
  {
    id: "suspension-deletion",
    number: "18",
    title: "Account Suspension, Termination & Deletion",
    blocks: [
      {
        type: "list",
        items: [
          "Account & Tenant Suspension: A PG_ADMIN may deactivate or suspend a Resident's account within their Tenant workspace. Residoz (SUPER_ADMIN) may suspend or deactivate any user or Tenant organization for policy violations, fraud, or non-compliance — immediately blocking access for all users under that Tenant.",
          "Account Deletion Requests: Users may submit deletion requests at /delete-account. Requests are manually verified (PENDING -> VERIFIED -> COMPLETED / REJECTED). Residents with an active occupied bed may be required to vacate/release their bed and settle dues with their PG Admin before completion. PG Admins may request ACCOUNT_ONLY removal or ENTIRE_ORGANIZATION deactivation.",
          "Retention of Legal & Financial Records: Financial ledgers, rent/deposit records, payment reversals, receipts, and subscription payment records may be retained after deletion as required for accounting, audit integrity, dispute resolution, or Indian legal compliance.",
        ],
      },
    ],
  },
  {
    id: "limitation-liability",
    number: "19",
    title: "Limitation of Liability",
    blocks: [
      {
        type: "paragraph",
        text: "To the maximum extent permitted by applicable Indian law, Residoz is not liable for indirect, incidental, special, consequential, or punitive damages, property disputes, personal injury or loss at any PG, unverified ID documents, offline rent/deposit losses, or delays/outages caused by third-party services or networks.",
      },
      {
        type: "paragraph",
        text: "Total cumulative platform liability for paid PG_ADMIN subscriptions is capped at the subscription fees actually paid to Residoz during the preceding billing period. Liability cap terms for unpaid/free users should be finalized with Indian legal counsel.",
      },
    ],
  },
  {
    id: "indemnification",
    number: "20",
    title: "Indemnification",
    blocks: [
      {
        type: "paragraph",
        text: "You agree to indemnify and hold harmless the Residoz operator, team members, contractors, and affiliates from third-party claims, fines, penalties, damages, and reasonable legal costs arising from your breach of these Terms, inaccurate or unauthorized listings/content, fraudulent payment proofs, or (for PG Admins) any property, safety, deposit, tax, or resident KYC/privacy claim.",
      },
    ],
  },
  {
    id: "dispute-resolution",
    number: "21",
    title: "Dispute Resolution & Governing Law",
    blocks: [
      {
        type: "paragraph",
        text: "These Terms are governed by the laws of India (consistent with INR/UPI billing, +91 mobile verification, and Indian KYC document formats). Subject to applicable consumer protection law, disputes shall fall under the exclusive jurisdiction of the courts of the operator's registered business city/state (currently noted as Pune, Maharashtra — to be confirmed by operator and legal counsel).",
      },
    ],
  },
  {
    id: "changes-to-terms",
    number: "22",
    title: "Changes to Terms & Conditions",
    blocks: [
      {
        type: "paragraph",
        text: "We may update these Terms from time to time to reflect platform enhancements, mobile app updates, or evolving Indian legal requirements. The 'Last Updated' date and version at the top of this page indicate the latest revision. Continued use of the Platform after updates take effect constitutes acceptance.",
      },
    ],
  },
];

export type PolicyRoleKey =
  | "PG_ADMIN"
  | "RESIDENT"
  | "SUPER_ADMIN"
  | "VISITOR";

export interface PolicyMeta {
  productName: string;
  version: string;
  effectiveDate: string;
  lastUpdatedDate: string;
  jurisdiction: string;
  supportEmail: string;
  location: string;
  confirmationNote: string;
}

export interface PolicyHighlight {
  label: string;
  value: string;
  detail: string;
}

export interface TocItem {
  id: string;
  number: string;
  title: string;
}

export interface RoleDataCollectionItem {
  role: PolicyRoleKey;
  roleLabel: string;
  accessScope: string;
  dataCollected: string[];
  primaryPurposes: string[];
  collectionChannel: string;
}

export interface ThirdPartyServiceItem {
  name: string;
  category: string;
  dataInvolved: string;
  purpose: string;
  status: "Active in Web App" | "User-Initiated External Link" | "Unverified / Backend";
  privacyNote: string;
}

export interface StorageEntryItem {
  category: string;
  mechanism: string;
  purpose: string;
  duration: string;
}

export interface LegalMilestoneItem {
  phase: string;
  effectiveDate: string;
  scope: string;
  status: "In Force" | "Upcoming";
}

export interface UserRightItem {
  title: string;
  legalRef: string;
  description: string;
  howToExercise: string;
}

export interface PolicySectionBlock {
  type: "paragraph" | "list" | "callout" | "subheading";
  text?: string;
  items?: string[];
  tone?: "info" | "warning" | "neutral";
  title?: string;
}

export interface PrivacyPolicySection {
  id: string;
  number: string;
  title: string;
  summary?: string;
  blocks: PolicySectionBlock[];
}

export const PRIVACY_POLICY_META: PolicyMeta = {
  productName: "Residoz",
  version: "1.0",
  effectiveDate: "December 20, 2026",
  lastUpdatedDate: "December 20, 2026",
  jurisdiction: "India",
  supportEmail: "support@residoz.com",
  location: "Pune, Maharashtra, India",
  confirmationNote:
    "This policy reflects the currently observable web platform behavior of Residoz as of December 20, 2026. Legal entity registration details, registered street address, named Grievance Officer details, server hosting region, and automated backend retention schedules are marked for confirmation by the Residoz team and legal counsel prior to final statutory sign-off.",
};

export const POLICY_HIGHLIGHTS: PolicyHighlight[] = [
  {
    label: "Platform Scope",
    value: "4 User Groups",
    detail: "PG Owners/Admins, Residents, Super Admins, and Public Visitors",
  },
  {
    label: "Ad & Tracking Cookies",
    value: "None Detected",
    detail: "No third-party ad pixels, session replay, or analytics SDKs",
  },
  {
    label: "Legal Framework",
    value: "India (DPDP & IT Act)",
    detail: "Structured for DPDP Act 2023, DPDP Rules 2025, and IT Act 2000",
  },
  {
    label: "Grievance Channel",
    value: "support@residoz.com",
    detail: "Pune, Maharashtra — named officer details pending confirmation",
  },
];

export const POLICY_TOC_ITEMS: TocItem[] = [
  { id: "overview", number: "01", title: "Overview & Scope" },
  { id: "roles-and-data", number: "02", title: "Personal Data We Collect" },
  { id: "how-we-use-data", number: "03", title: "Purposes & Legal Basis" },
  { id: "data-sharing", number: "04", title: "Sharing & Third-Party Services" },
  { id: "cookies-storage", number: "05", title: "Cookies & Browser Storage" },
  { id: "documents-uploads", number: "06", title: "Documents, Photos & Payments" },
  { id: "security", number: "07", title: "Data Storage & Security" },
  { id: "retention-deletion", number: "08", title: "Retention & Deletion" },
  { id: "your-rights", number: "09", title: "Your Privacy Rights" },
  { id: "children-data", number: "10", title: "Children's Data & Age Rules" },
  { id: "breach-transfers", number: "11", title: "Data Breaches & Transfers" },
  { id: "grievance-redressal", number: "12", title: "Grievance Redressal & Contact" },
  { id: "regulatory-status", number: "13", title: "Indian Legal Framework Status" },
  { id: "policy-updates", number: "14", title: "Updates & Pending Confirmations" },
];

export const ROLE_DATA_COLLECTION: RoleDataCollectionItem[] = [
  {
    role: "PG_ADMIN",
    roleLabel: "PG Owners / PG Admins",
    accessScope: "Authenticated PG Admin Portal",
    dataCollected: [
      "Name, mobile number, gender, date of birth, postal address, and optional profile photo URL",
      "Emergency contact details (name, phone number, relationship)",
      "Organization / PG tenant name, unique tenant code, contact mobile, and subscription status",
      "Property details, building/floor/room/bed layouts, amenities, rules, property phone/email, and uploaded property photos",
      "Subscription billing records: selected plan, payment date, amount, UTR/reference number, payment notes, and uploaded UPI payment screenshot",
      "Account status, login timestamps, and session authentication tokens",
    ],
    primaryPurposes: [
      "Provisioning and managing the PG organization workspace",
      "Operating rooms, beds, resident allocations, rent invoicing, deposits, enquiries, and announcements",
      "Processing and manually verifying subscription plan payments",
      "Account authentication, access control, and security monitoring",
    ],
    collectionChannel: "Account onboarding, profile/settings forms, property forms, and subscription checkout",
  },
  {
    role: "RESIDENT",
    roleLabel: "Residents / Tenants",
    accessScope: "Records managed by their PG Admin (no resident web portal access in current web app)",
    dataCollected: [
      "First and last name, mobile number, optional email (where returned on billing/enquiry records), gender, date of birth, joining date, postal address, and optional profile photo",
      "Emergency contact details (name, phone number, relationship)",
      "ID proof metadata & documents: document type (Aadhaar, PAN, Passport, Voter ID, Driving License, or Other), document number, front/back document files, verification status, verification/rejection timestamps, and rejection remarks",
      "Allocation history: property, building, floor, room, bed number, rent, maintenance, deposit amount, due day, and check-in/check-out remarks",
      "Financial records: monthly rent bills, adjustments, late fees, discounts, payment transactions, payment method, transaction references, receipts (including downloadable PDFs), security deposit payments, deductions, and refunds",
      "Complaints/enquiries (category, priority, description, attachments, response history) and property announcements",
    ],
    primaryPurposes: [
      "Resident onboarding, identity verification by the PG operator, and stay management",
      "Rent billing, receipt generation, deposit tracking, and checkout settlement",
      "Handling maintenance requests, complaints, and property notices",
    ],
    collectionChannel: "Entered or verified by the PG Admin (or submitted via Residoz-connected backend services)",
  },
  {
    role: "SUPER_ADMIN",
    roleLabel: "Super Admins (Platform Operators)",
    accessScope: "Restricted Platform Administration Console",
    dataCollected: [
      "Name, mobile number, role, account status, and authentication session tokens",
      "Verification actions performed on PG tenant accounts, free public listings, and subscription payment proofs",
      "Administrative notes and approval/rejection reasons recorded during reviews",
    ],
    primaryPurposes: [
      "Managing PG tenant organizations and PG Admin accounts",
      "Moderating public free PG listings and detecting duplicate submissions",
      "Verifying UPI subscription payments and managing subscription plans",
    ],
    collectionChannel: "Platform administration setup and operational review actions",
  },
  {
    role: "VISITOR",
    roleLabel: "Public Website Visitors & Free-Listing Submitters",
    accessScope: "Unauthenticated Public Discovery Website",
    dataCollected: [
      "Search queries, city/location filters, budget/room filters, and property lookup codes",
      "For 'List Your PG for Free' submissions: PG name, type, address/locality/city/state/PIN code, landmark, rent range, room types, amenities, rules, description, uploaded photos, owner name, and mobile number",
      "Note: The 'Request a Callback' form on the Manage Your PG page currently operates as a client-side confirmation UI only and does not transmit data to a backend API in this web build",
    ],
    primaryPurposes: [
      "Displaying matching public PG listings and property details",
      "Reviewing and publishing free community PG listings (and checking for existing owner accounts)",
      "Facilitating direct phone, email, or WhatsApp contact between visitors and PG operators",
    ],
    collectionChannel: "Public search filters, lookup form, and free listing submission form",
  },
];

export const THIRD_PARTY_SERVICES: ThirdPartyServiceItem[] = [
  {
    name: "Google Fonts",
    category: "Typography / CDN",
    dataInvolved: "Browser request metadata (such as IP address and browser user agent)",
    purpose: "Loading web fonts (Plus Jakarta Sans, Outfit, JetBrains Mono, Caveat) used in the interface",
    status: "Active in Web App",
    privacyNote: "Loaded directly from Google font servers when the site renders in your browser.",
  },
  {
    name: "QRServer API (api.qrserver.com)",
    category: "QR Code Rendering",
    dataInvolved: "UPI payment URI (payee UPI ID, payee name, payable amount, and transaction note)",
    purpose: "Dynamically generating a scannable UPI QR image during PG Admin subscription checkout",
    status: "Active in Web App",
    privacyNote: "Only triggered when a PG Admin opens a subscription payment modal without a static QR image.",
  },
  {
    name: "WhatsApp (wa.me links)",
    category: "External Messaging",
    dataInvolved: "Recipient phone number and pre-filled message text (e.g., property enquiries, listing updates, or onboarding invites)",
    purpose: "Allowing visitors, PG Admins, and Super Admins to initiate external WhatsApp chats",
    status: "User-Initiated External Link",
    privacyNote: "Residoz does not run an automated WhatsApp Business API in this frontend; data is sent to WhatsApp only when a user chooses to open the link.",
  },
  {
    name: "Unsplash (Fallback Image)",
    category: "Image Asset",
    dataInvolved: "Standard browser image request metadata when a fallback enquiry attachment preview loads",
    purpose: "Displaying a placeholder image if an enquiry attachment fails to load",
    status: "Active in Web App",
    privacyNote: "No personal user data is sent in the image URL.",
  },
  {
    name: "Backend API, Database & File Storage",
    category: "Core Infrastructure",
    dataInvolved: "All account, resident, property, financial, document, and photo records submitted via the platform",
    purpose: "Storing, processing, authenticating, and serving Residoz platform data",
    status: "Unverified / Backend",
    privacyNote:
      "Frontend UI references sample cloud media URLs (such as Cloudinary), but actual hosting provider, database engine, server location, backup provider, and sub-processors cannot be verified from the frontend repository alone and require confirmation by the Residoz team.",
  },
];

export const STORAGE_ENTRIES: StorageEntryItem[] = [
  {
    category: "Authentication & Session Storage",
    mechanism: "Browser localStorage & Credentialed Requests",
    purpose: "Maintaining signed-in PG Admin and Super Admin sessions, storing access/refresh tokens, basic account profile, and organization summary",
    duration: "Until logout, session expiration, account suspension, or manual browser storage clearing",
  },
  {
    category: "Optional Login Convenience Preference",
    mechanism: "Browser localStorage",
    purpose: "Remembering login form preferences when a user selects the 'Remember me' option on the sign-in screen",
    duration: "Until unchecked, overwritten, or cleared via browser settings",
  },
  {
    category: "Interface Display Preferences",
    mechanism: "Browser sessionStorage",
    purpose: "Remembering non-sensitive UI view choices such as the card vs. list layout in the enquiry management screen",
    duration: "Cleared when the browser tab/session ends",
  },
  {
    category: "HTTP Cookies (Backend-Controlled)",
    mechanism: "Credentialed cross-origin API requests",
    purpose: "If set by the Residoz backend server, cookies may be used strictly for session authentication or security",
    duration: "Server-defined expiry — exact cookie attributes (HttpOnly, Secure, SameSite) require backend confirmation",
  },
];

export const LEGAL_MILESTONES: LegalMilestoneItem[] = [
  {
    phase: "Phase 1 — Board & Definitions",
    effectiveDate: "November 13, 2025",
    scope: "Foundational definitions and establishment of the Data Protection Board of India (DPDP Rules 1, 2, 17–21).",
    status: "In Force",
  },
  {
    phase: "Phase 2 — Consent Managers",
    effectiveDate: "November 13, 2026",
    scope: "Registration and framework for Consent Managers (Rule 4; Section 6(9) and Section 27(1)(d) of DPDP Act).",
    status: "In Force",
  },
  {
    phase: "Phase 3 — Core Fiduciary Duties & Repeal of IT Act Sec. 43A",
    effectiveDate: "May 13, 2027",
    scope: "Comprehensive notice, consent, security safeguards, breach notification, children's data, Data Principal rights (Rules 3, 5–16, 22, 23), and omission of Section 43A / SPDI Rules, 2011.",
    status: "Upcoming",
  },
];

export const USER_RIGHTS: UserRightItem[] = [
  {
    title: "Right to Access Information",
    legalRef: "DPDP Act, 2023 — Section 11",
    description: "Request a summary of personal data processed about you, the processing activities, and relevant third-party sharing.",
    howToExercise: "Email support@residoz.com (or contact your PG operator for resident-level stay records).",
  },
  {
    title: "Right to Correction & Updating",
    legalRef: "DPDP Act, 2023 — Section 12",
    description: "Request correction of inaccurate, incomplete, or outdated personal information, including profile, address, and emergency contact details.",
    howToExercise: "PG Admins may update their profile in Settings; Residents may contact their PG Admin or email support@residoz.com.",
  },
  {
    title: "Right to Erasure / Deletion",
    legalRef: "DPDP Act, 2023 — Section 12",
    description: "Request deletion of personal data that is no longer necessary for the purpose collected, subject to legal retention obligations (e.g., accounting or dispute resolution).",
    howToExercise: "Submit a request through our Account Deletion Request form (/delete-account) or email support@residoz.com. Requests are manually verified and reviewed before processing.",
  },
  {
    title: "Right to Withdraw Consent",
    legalRef: "DPDP Act, 2023 — Section 6(4)",
    description: "Where processing relies on your consent, you may withdraw consent at any time. Withdrawal does not affect processing already lawfully completed.",
    howToExercise: "Email support@residoz.com with your registered mobile number and specific consent withdrawal request.",
  },
  {
    title: "Right to Grievance Redressal",
    legalRef: "DPDP Act, 2023 — Section 13",
    description: "Receive a timely response to privacy concerns, complaints, or suspected unauthorized processing before escalating to the Data Protection Board of India.",
    howToExercise: "Contact our Grievance Redressal channel listed in Section 12 below.",
  },
  {
    title: "Right to Nominate",
    legalRef: "DPDP Act, 2023 — Section 14",
    description: "Nominate another individual to exercise your data rights in the event of death or incapacity, in accordance with applicable rules once operational.",
    howToExercise: "Submit a nomination enquiry to support@residoz.com (formal workflow pending Phase 3 commencement).",
  },
];

export const POLICY_SECTIONS: PrivacyPolicySection[] = [
  {
    id: "overview",
    number: "01",
    title: "Overview & Scope",
    summary: "Who this policy applies to, what Residoz does, and how the platform separates public discovery from tenant-managed operations.",
    blocks: [
      {
        type: "paragraph",
        text: "Residoz is a Paying Guest (PG), hostel, and co-living discovery and property operations platform built in Pune, Maharashtra, India. This Privacy Policy explains how personal data is collected, used, stored, shared, and protected when you visit the Residoz public website, submit a free PG listing, use the PG Admin management portal, or have your stay records managed by a PG operator using Residoz.",
      },
      {
        type: "paragraph",
        text: "Depending on the context, Residoz acts in two distinct capacities: (a) as a platform operator (Data Fiduciary) for PG Admin accounts, Super Admin operations, public website visitors, subscription billing, and community listings submitted directly to Residoz; and (b) as a technology service provider (Data Processor) supporting PG owners and operators who collect, manage, and verify resident personal data, identity proofs, rent records, and stay history within their isolated tenant workspaces.",
      },
      {
        type: "callout",
        tone: "info",
        title: "Implemented vs. Planned Features",
        text: "The current web platform provides public PG discovery, free listing submission, a PG Admin management portal, and a Super Admin console. A dedicated Residoz Android mobile app is promoted on the homepage as coming soon (not yet published to Google Play in this build). Dedicated self-service login for Residents is blocked on this web portal and intended for separate resident-facing channels. Self-service password reset via SMS OTP is currently a UI placeholder in this web build and does not transmit OTPs to an external SMS gateway from the frontend.",
      },
    ],
  },
  {
    id: "how-we-use-data",
    number: "03",
    title: "Purposes & Legal Basis of Processing",
    summary: "We process personal information only for specific, operational purposes connected to PG discovery and property management.",
    blocks: [
      {
        type: "paragraph",
        text: "Under India's Digital Personal Data Protection Act, 2023 (DPDP Act) and existing Information Technology Act, 2000 principles, personal data is processed based on informed consent, voluntary provision for a specified purpose, performance of accommodation or SaaS service arrangements, and compliance with applicable legal obligations.",
      },
      {
        type: "list",
        items: [
          "Public PG Discovery & Listings: Displaying verified partner properties and approved community listings, filtering by city/type/budget, looking up properties by property code, and routing visitor enquiries directly to PG operators.",
          "Workspace & Access Management: Authenticating PG Admins and Super Admins, enforcing role-based and tenant-isolated access, revoking sessions, and preventing abuse via rate limiting.",
          "Resident Stay & Identity Administration: Enabling PG operators to onboard residents, record joining dates, manage room and bed allocations, maintain emergency contacts, and manually verify or reject uploaded government ID proofs.",
          "Rent, Deposits & Financial Operations: Generating monthly rent invoices, applying charges or discounts, recording payments across supported modes (Cash, UPI, Card, Bank Transfer, Cheque, Net Banking), issuing structured and PDF receipts, tracking security deposits, and recording payment reversals in an audit trail.",
          "Communication & Service Desk: Managing resident complaints/enquiries with status tracking and attachments, publishing property announcements, and generating optional external WhatsApp share links for reminders or onboarding.",
          "Platform Subscriptions & Governance: Tracking plan limits (beds and properties), preserving read-only access if a subscription expires, reviewing UPI payment proofs submitted for subscription renewals, and preventing duplicate free listings.",
        ],
      },
      {
        type: "callout",
        tone: "neutral",
        title: "No Automated Profiling or Ad Targeting",
        text: "Based on the web application codebase, Residoz does not use personal data for behavioral advertising, third-party ad targeting, data brokerage, or automated credit/eligibility decisioning. The platform's internal analytics dashboard calculates operational metrics solely for PG Admins (occupancy, rent realization, deposit summaries, and complaint resolution).",
      },
    ],
  },
  {
    id: "documents-uploads",
    number: "06",
    title: "Uploaded Documents, Photos & Payment Records",
    summary: "Special care applies to government identity proofs, UPI screenshots, enquiry photos, and financial receipts.",
    blocks: [
      {
        type: "paragraph",
        text: "Residoz supports uploading or referencing specific files and sensitive documents as part of PG operations:",
      },
      {
        type: "list",
        items: [
          "Resident Identity Proofs: The platform supports metadata and front/back document images or PDFs for Aadhaar, PAN, Passport, Voter ID, Driving License, or other government-issued IDs, along with verification status, verifier details, timestamps, and rejection reasons. Because Aadhaar and other identity records carry heightened privacy sensitivity under Indian law, PG operators should collect only what is lawfully required (such as masked Aadhaar copies where permissible) and avoid storing unnecessary identity numbers.",
          "Subscription Payment Screenshots: When PG Admins submit a UPI subscription payment, they may upload an image screenshot (JPEG, PNG, or WebP) along with UTR/reference number, payment date, and optional notes for manual Super Admin verification.",
          "Property & Listing Photos: PG Admins and public free-listing submitters may upload property photographs (JPEG, PNG, WebP) to showcase rooms, buildings, and amenities publicly.",
          "Enquiry & Complaint Attachments: Resident enquiry records may include photo or document attachments submitted to document maintenance, cleaning, or other property issues.",
          "Payment Receipts & Audit Logs: Rent payments, deposit collections, refunds, deductions, and payment reversals generate persistent receipt records (including downloadable A4 PDF receipts) and financial transaction audit entries. Reversed payments are marked reversed rather than silently deleted, preserving accounting integrity.",
        ],
      },
      {
        type: "callout",
        tone: "warning",
        title: "External Payment Processing Note",
        text: "Residoz does not directly process card numbers, bank login credentials, or CVVs inside the web frontend. Subscription billing uses manual UPI payment intent instructions and screenshot/UTR verification by Super Admins. Resident rent and deposit records track payment method and reference numbers recorded by the PG operator.",
      },
    ],
  },
  {
    id: "security",
    number: "07",
    title: "Data Storage & Security Practices",
    summary: "What safeguards are observable in the web application, and what backend safeguards require confirmation.",
    blocks: [
      {
        type: "paragraph",
        text: "We design our frontend application to respect strict role and workspace boundaries. The following security practices are directly observable in the Residoz web application codebase:",
      },
      {
        type: "list",
        items: [
          "Strict Role-Based Access Control: Only authorized PG Admin and Super Admin roles are permitted into the web management portal. Resident accounts are explicitly denied dashboard login on this web app, and PG Admins are isolated from the Super Admin console.",
          "Tenant Isolation Architecture: API contracts scope PG Admin requests to the authenticated user's assigned tenant organization, separating data across independent PG businesses.",
          "Session Management & Revocation: Authenticated sessions support explicit logout and 'logout all devices' session revocation, plus automatic local session clearing upon token expiration or account suspension events.",
          "Rate-Limiting Support: Login workflows handle HTTP 429 rate-limit responses to reduce repeated brute-force login attempts.",
          "Read-Only Expiration Handling: When a tenant subscription expires, operational write actions are restricted while preserving read-only access and data visibility.",
          "Safe External Link Handling: WhatsApp share links opened from the platform are validated for permitted protocols and opened with `noopener,noreferrer` attributes.",
        ],
      },
      {
        type: "callout",
        tone: "warning",
        title: "Transparency on Unverified Backend Controls",
        text: "Because server-side source code and cloud infrastructure configurations are maintained outside this frontend repository, we do not claim unverified certifications (such as ISO 27001 or SOC 2) or specific encryption algorithms (such as AES-256 at rest) in this policy. Password hashing, transport TLS configuration, database encryption, cloud access controls, backup procedures, and automated vulnerability testing must be independently verified and documented by the Residoz engineering team.",
      },
    ],
  },
  {
    id: "retention-deletion",
    number: "08",
    title: "Data Retention & Deletion",
    summary: "How long information is kept and current limitations around automated deletion.",
    blocks: [
      {
        type: "paragraph",
        text: "Residoz retains personal data only for as long as it is needed to deliver property management services, maintain accurate room/bed allocation and financial ledgers, respond to enquiries, verify subscriptions, prevent fraud, or satisfy applicable legal, tax, and accounting obligations under Indian law.",
      },
      {
        type: "list",
        items: [
          "Active Accounts & Stays: Account profiles, property data, room/bed allocations, and resident profiles remain active while the tenant organization or resident stay is active.",
          "Financial & Audit Records: Rent invoices, payment receipts, reversals, deposit refunds, and subscription payment verification logs are preserved as audit history to support reconciliation, dispute resolution, and statutory accounting duties.",
          "Public Free Listings: Submitted free listings remain in review or published status until approved, rejected, claimed by a registered PG owner, or removed upon request.",
          "Identity Proofs & Attachments: Retention timelines for uploaded ID proof copies, enquiry photos, and UPI screenshots should follow the principle of data minimization once verification or issue resolution is complete.",
        ],
      },
      {
        type: "paragraph",
        text: "Note on Exact Schedules & Deletion Requests: You can submit an account deletion request without logging in via our Account Deletion Request form (/delete-account). Every request is manually verified by our Super Admin team (including checking for active bed allocations or statutory financial retention duties) before completion. Automated retention countdowns and instant self-service purging are not enabled in this web build. Specific archival durations must be confirmed by the Residoz team.",
      },
    ],
  },
  {
    id: "children-data",
    number: "10",
    title: "Children's Personal Data & Age Restrictions",
    summary: "Special rules apply under Indian law to individuals under 18 years of age.",
    blocks: [
      {
        type: "paragraph",
        text: "The Residoz PG Admin portal, Super Admin console, and public free-listing submission tool are intended solely for adults (18 years of age or older) who are legally competent to enter into agreements and operate or list accommodation properties.",
      },
      {
        type: "paragraph",
        text: "Where a resident accommodated at a PG or student hostel using Residoz is a minor (under 18 years of age), PG operators must obtain verifiable consent from a parent or lawful guardian before onboarding the minor or recording their personal data, identity proof, or emergency contact details, in alignment with Section 9 of the Digital Personal Data Protection Act, 2023 and applicable DPDP Rules (including MeitY's October 2026 Removal of Difficulties Order). Residoz does not engage in behavioral monitoring, tracking, or targeted advertising directed at children.",
      },
      {
        type: "paragraph",
        text: "If you believe a minor's personal data has been submitted without required parental or guardian authorization, please contact support@residoz.com so we can review and coordinate removal with the relevant PG operator.",
      },
    ],
  },
  {
    id: "breach-transfers",
    number: "11",
    title: "Data Breaches & International Data Transfers",
    summary: "How security incidents are handled and what cross-border flows exist in the web application.",
    blocks: [
      {
        type: "subheading",
        text: "Personal Data Breach & Incident Handling",
      },
      {
        type: "paragraph",
        text: "If Residoz becomes aware of a personal data breach or unauthorized access affecting personal data under our control, we will assess the scope and impact promptly, take containment and remediation steps, and notify affected users, PG Admin organizations, and applicable authorities (including CERT-In where required under Indian cyber incident directions, and the Data Protection Board of India once Phase 3 breach-reporting obligations commence on May 13, 2027) in accordance with applicable law. Formal incident-response SLAs and 24x7 reporting contacts should be confirmed by the Residoz security team.",
      },
      {
        type: "subheading",
        text: "International Data Transfers",
      },
      {
        type: "paragraph",
        text: "Residoz is built and operated for users in India. However, certain third-party services referenced by the web frontend — such as Google Fonts, the external QR code rendering service (`api.qrserver.com`), Unsplash (fallback asset), and WhatsApp (`wa.me`) if opened by a user — may process request metadata or message content on servers located outside India under their own privacy terms. Whether the primary Residoz backend servers, database, and uploaded document storage are hosted solely inside India or outside India cannot be verified from this frontend repository and requires confirmation from the Residoz team.",
      },
      {
        type: "paragraph",
        text: "Any cross-border transfer of personal data will remain subject to applicable Indian government restrictions notified under Section 16 of the DPDP Act, 2023.",
      },
    ],
  },
  {
    id: "policy-updates",
    number: "14",
    title: "Policy Updates & Items Pending Confirmation",
    summary: "How we notify users of changes, plus transparent tracking of details awaiting confirmation from the Residoz team.",
    blocks: [
      {
        type: "paragraph",
        text: "We may update this Privacy Policy periodically to reflect platform improvements, newly launched products (such as a resident portal or mobile app), backend infrastructure changes, or updated Indian regulatory requirements ahead of the May 13, 2027 DPDP compliance milestone. The 'Last Updated' date and version number at the top of this page will always indicate the latest revision. Material changes affecting your rights or how we process personal data will be communicated through prominent notices on the website or portal where appropriate.",
      },
      {
        type: "callout",
        tone: "warning",
        title: "Details Requiring Confirmation Before Final Legal Publication",
        text: "The following items could not be verified from the frontend repository alone and must be confirmed and updated by the Residoz team and legal counsel: (1) Official registered legal entity name, CIN/GSTIN, and full street address in Pune; (2) Full name, designation, and official email/phone of the Grievance Officer (existing site pages list conflicting contact numbers); (3) Exact backend hosting provider, database/cloud storage vendor, server country/region, and sub-processor list; (4) Server-side encryption, password hashing, cookie security flags, and backup/incident-response practices; (5) Exact data retention durations and deletion SLA; (6) Final Terms of Service page URL; and (7) Explicit consent notices/checkboxes on public submission forms.",
      },
    ],
  },
];

export const UNVERIFIED_LEGAL_DETAILS = [
  "Registered legal entity name & full registered office address (Pune, Maharashtra)",
  "Named Grievance Officer (full name, designation, direct contact email, and response SLA)",
  "Single canonical official phone number (site currently displays inconsistent numbers across footer, login modal, and contact section)",
  "Backend hosting region, database provider, cloud media storage vendor (e.g., Cloudinary), and complete sub-processor list",
  "Exact retention durations, automated purge rules, and account/document deletion timelines",
  "Review and legal sign-off by qualified Indian privacy/technology counsel",
];

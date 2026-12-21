# Terms & Conditions (Terms of Service) — Residoz

> **Document Status:** Draft Aligned with Frontend & Backend Specs — Pending Legal Review & Operator Confirmation  
> **Platform / Brand:** Residoz (Website & Mobile Applications)  
> **Operator / Owner Legal Name:** `[OPERATOR / OWNER FULL LEGAL NAME]` *(Note: Residoz is not currently incorporated as "Residoz Technologies Private Limited" — insert exact individual/proprietorship/entity name before publishing)*  
> **Business Registration / GSTIN (if applicable):** `[TO BE CONFIRMED]`  
> **Principal Place of Business / Address:** `[STREET ADDRESS]`, Pune, Maharashtra `[PIN CODE]`, India *(confirm city/state)*  
> **Effective Date:** `[EFFECTIVE DATE]`  
> **Last Updated:** December 21, 2026  
> **Version:** 1.1 (Frontend + Backend Aligned Draft)  
> **Support Email:** `support@residoz.com` *(confirm dedicated legal/grievance email, if separate)*  
> **Official Website:** `https://residoz.in`  

> **Scope & Verification Note:** This document combines direct inspection of the **Residoz frontend repository (`C:\Residoz\Residoz`)** and the **backend summary & `AccountDeletionRequest` schema provided by the Residoz backend developer**. Commercial policies not implemented in code (such as subscription refund rules, GST inclusivity, and exact retention periods) are explicitly marked `[TO BE CONFIRMED]`.

---

## Table of Contents

1. [Introduction and Acceptance of Terms](#1-introduction-and-acceptance-of-terms)
2. [Definitions and Interpretation](#2-definitions-and-interpretation)
3. [Description of the Residoz Platform](#3-description-of-the-residoz-platform)
4. [Eligibility and Account Registration](#4-eligibility-and-account-registration)
5. [User Roles and Responsibilities](#5-user-roles-and-responsibilities)
6. [PG Owner / Administrator Responsibilities](#6-pg-owner--administrator-responsibilities)
7. [Resident Responsibilities](#7-resident-responsibilities)
8. [Property Listings and Information Accuracy](#8-property-listings-and-information-accuracy)
9. [Rent, Deposits, Invoices, and Payments](#9-rent-deposits-invoices-and-payments)
10. [Subscription Plans, Trials, and Renewals](#10-subscription-plans-trials-and-renewals)
11. [Platform Fees and Refund Policy](#11-platform-fees-and-refund-policy)
12. [Data Privacy and Personal Information](#12-data-privacy-and-personal-information)
13. [User Content and Uploaded Documents](#13-user-content-and-uploaded-documents)
14. [Third-Party Services, Communications & Integrations](#14-third-party-services-communications--integrations)
15. [Platform Availability, App Updates & Maintenance](#15-platform-availability-app-updates--maintenance)
16. [Intellectual Property Rights](#16-intellectual-property-rights)
17. [Prohibited Activities and Misuse](#17-prohibited-activities-and-misuse)
18. [Account Suspension, Termination & Deletion](#18-account-suspension-termination--deletion)
19. [Limitation of Liability](#19-limitation-of-liability)
20. [Indemnification](#20-indemnification)
21. [Dispute Resolution and Governing Law](#21-dispute-resolution-and-governing-law)
22. [Changes to Terms & Conditions](#22-changes-to-terms--conditions)
23. [Contact Information](#23-contact-information)
- [Appendix A — Codebase Mismatches & Legal Review Checklist](#appendix-a--codebase-mismatches--legal-review-checklist)

---

## 1. Introduction and Acceptance of Terms

1.1. These Terms & Conditions (**"Terms"**) constitute a legally binding electronic record under the **Information Technology Act, 2000** (and applicable rules thereunder) governing access to and use of the **Residoz** website (`https://residoz.in`), public PG discovery directory, web management portal, and **Android/iOS mobile applications** (collectively, the **"Platform"**), operated by **`[OPERATOR / OWNER FULL LEGAL NAME]`** (**"Residoz"**, **"we"**, **"us"**, or **"our"**).

1.2. By accessing, browsing, registering an account, downloading or using the mobile app, submitting a free PG listing, submitting an account deletion request, or using the PG Admin or Super Admin portal, you (**"User"** or **"you"**) agree to be bound by these Terms and our **Privacy Policy** (`/privacy-policy`).

1.3. If you use the Platform on behalf of a PG business, hostel, co-living operator, or organization (a **"Tenant"** or **"Tenant Organization"**), you confirm that you are authorized to bind that business or operator to these Terms.

1.4. If you do not agree to these Terms, you must not access or use the Platform.

---

## 2. Definitions and Interpretation

- **"Account"** means a user account tied to a verified `+91` mobile number for access under an assigned role (`SUPER_ADMIN`, `PG_ADMIN`, or `PG_USER` / `RESIDENT`).
- **"Free Listing"** means an unauthenticated public PG listing submitted via `/list-your-pg`, starting in `PENDING_APPROVAL` and displayed publicly only after Super Admin approval (`APPROVED` or `CLAIMED`).
- **"PG Admin"** / **"PG Owner / Operator"** (`PG_ADMIN`) means an authorized operator onboarded under a `Tenant` organization code to manage properties, buildings, floors, rooms, beds, residents, rent, deposits, enquiries, announcements, and subscriptions.
- **"Platform"** means the Residoz website, public discovery directory, PG Admin web portal, Super Admin console, backend APIs, and Android/iOS mobile applications.
- **"Property"** means a paying guest (PG), hostel, or co-living accommodation listed or managed on the Platform.
- **"Resident"** (`PG_USER` / `RESIDENT`) means an individual accommodated at or registered to a PG Admin's Property/Tenant Organization whose stay, KYC/ID proof, bed allocation, rent, deposit, announcement, and enquiry records are managed via Residoz.
- **"Subscription Plan"** means a trial or paid SaaS plan (`MONTHLY` / `ANNUAL`, or `QUARTERLY` where configured) setting limits on active properties (`activeProperties`) and configured rentable beds.
- **"Super Admin"** (`SUPER_ADMIN`) means an authorized Residoz platform administrator overseeing Tenants, PG Admins, Free Listings, subscription plans/payments, and DPDP account deletion requests.
- **"Tenant"** / **"Tenant Organization"** means an isolated multi-tenant workspace identified by a unique tenant code and `tenantId` boundary.
- **"User Content"** means all property details, rent/deposit entries, announcements, enquiries, complaints, photographs, profile photos, ID proof uploads, and payment screenshots submitted or uploaded by Users.
- **"Verified Partner"** means an onboarded, active `Tenant` property linked to a registered PG Admin account, as distinguished from a publicly submitted **Free Listing**.

Headings are for convenience only. Words in the singular include the plural and vice versa.

---

## 3. Description of the Residoz Platform

3.1. **Software & Discovery Platform Only.** Residoz provides a multi-tenant Paying Guest (PG) management **SaaS platform** (website and mobile apps) and a **public PG discovery directory**. Residoz does **not** own, lease, manage, physically inspect, or operate any listed PG property.

3.2. **Core Platform Capabilities:**
   - **Public Discovery & Free Listings:** Search and filter PG accommodations (`BOYS`, `GIRLS`, `CO_LIVING`), look up properties by code (`/lookup`), contact hosts directly, and submit Free Listings (`/list-your-pg`).
   - **PG Operations Management:** Manage Properties, Buildings, Floors, Rooms, Beds, Resident Directories, Bed Allocations & Transfers, Room/Bed History, Monthly Rent Billing & Overdue Tracking, PDF Payment Receipts, CSV Exports, Security Deposits & Refunds, Enquiries/Complaints, Announcements, and Subscriptions.
   - **Mobile & Web Access:** Access supported features via the Residoz website and mobile applications (note: **on the current web portal**, dashboard login is restricted strictly to `PG_ADMIN` and `SUPER_ADMIN` — Residents use the mobile app / Resident-facing channels).
   - **Platform Administration & Privacy Tools:** Tenant/listing/subscription moderation by Super Admins, Privacy Policy (`/privacy-policy`), and public DPDP Account Deletion Requests (`/delete-account`).

3.3. **No Party to Rental Agreements.** All accommodation arrangements, house rules, check-in/check-out policies, notice periods, rent amounts, maintenance charges, and security deposits are strictly between the independent **PG Owner/Operator (`Tenant`)** and the **Resident (`PG_USER`)**. Residoz is **not** a party to any rental, hostel, or deposit agreement.

---

## 4. Eligibility and Account Registration

4.1. **Age & Legal Capacity.** You must be at least **18 years of age** and legally competent to contract under the **Indian Contract Act, 1872** to operate a PG Admin account, purchase a Subscription Plan, or submit a Free Listing. Where a Resident is a minor (under 18), the PG Admin must obtain **verifiable parental or lawful guardian consent** before onboarding or uploading the minor's personal data or ID proofs, consistent with Section 9 of the **Digital Personal Data Protection Act, 2023 (DPDP Act)**.

4.2. **Account Registration & Onboarding:**
   - **`PG_ADMIN` (PG Owners/Operators):** Onboarded by Residoz (`SUPER_ADMIN`) under a unique `Tenant` organization code.
   - **`PG_USER` (Residents):** May **self-register** (via supported Resident registration/mobile app flows) using a unique Property Code (or Tenant Code) and verified `+91` mobile number, or be **onboarded directly** by a PG Admin.
   - **`SUPER_ADMIN`:** Provisioned internally by Residoz.

4.3. **One Active Bed Rule & PG Transfers.** A Resident (`PG_USER`) may hold **only one active `OCCUPIED` bed** at a time. Re-registering at or transferring to a new PG requires the current PG Admin to **release/vacate the existing bed first**, and revokes prior active login sessions to prevent unauthorized multi-property access.

4.4. **Mobile Numbers, Passwords, OTPs & Sessions.** Accounts are tied to verified `+91` mobile numbers. Users are solely responsible for safeguarding passwords, OTP codes, and active sessions, and for using **Logout** or **Logout All Devices** if a device is lost or compromised. You must notify `support@residoz.com` promptly if you suspect unauthorized access.

---

## 5. User Roles and Responsibilities

| Role | Primary Channel | Key Responsibilities & Limits |
| --- | --- | --- |
| **Super Admin** (`SUPER_ADMIN`) | Web `/admin/*` console | Manage Tenants and PG Admins; approve/edit/reject/claim Free Listings; manage Subscription Plans and verify UPI payments; review DPDP account deletion requests |
| **PG Admin** (`PG_ADMIN`) | Web portal & Mobile App | Manage isolated `Tenant` workspace; maintain accurate property, room, bed, rent, deposit, KYC, enquiry, and announcement records; maintain active subscription within plan limits |
| **Resident** (`PG_USER` / `RESIDENT`) | Mobile App / Resident flows & public `/delete-account` *(blocked from web admin dashboard)* | Provide truthful registration/KYC info; follow One Active Bed Rule; pay rent/deposits directly to PG Owner; use enquiries lawfully |
| **Public Visitor** | Public Website | Browse listings; contact hosts directly; submit authorized Free Listings; submit deletion requests |

5.1. Users must never attempt to access data, routes, or Tenant workspaces outside their assigned role and `tenantId` boundary.

---

## 6. PG Owner / Administrator Responsibilities

As a PG Owner or PG Admin, you agree that you are solely responsible for:

6.1. **Compliance with Accommodation Laws.** Complying with all applicable central, state, and local laws governing PGs, hostels, co-living premises, safety/fire rules, municipal licenses, police tenant verification requirements, GST/income tax obligations, and consumer protection rules.

6.2. **Accurate Property & Availability Data.** Keeping property details, rent ranges, sharing counts, bed statuses, amenities, house rules, contact details, and photos accurate and current.

6.3. **Resident KYC / ID Proof Verification & Privacy.**
   - Obtaining required notices and consents before collecting or storing Resident personal data, emergency contacts, or ID proofs (`AADHAAR`, `PAN`, `PASSPORT`, `DRIVING_LICENSE`, `COLLEGE_ID`, `OTHER`).
   - Performing manual ID proof verification (`VERIFIED` / `REJECTED`) responsibly. **Residoz does not authenticate government IDs or conduct background checks.**
   - Practising data minimization (e.g., accepting masked Aadhaar where legally permissible) and never disclosing Resident IDs or passwords improperly.

6.4. **Bed Releases, Billing & Deposit Reconciliation.**
   - Releasing/vacating a Resident's bed promptly upon move-out so the Resident is unblocked under the One Active Bed Rule.
   - Reconciling actual funds received directly from Residents against bills generated by the Platform.
   - Handling security deposit refunds, deductions (with valid reasons), and disputes fairly and lawfully.

6.5. **Communications & Deletion Cooperation.** Using announcements and enquiries solely for legitimate property communication, and cooperating with Residoz when a Resident submits a DPDP account deletion request (`/delete-account`).

6.6. **Authentic Subscription Payments.** Submitting only genuine, accurate 12-digit UPI UTR references and authentic screenshots for Subscription Plan verification.

---

## 7. Resident Responsibilities

7.1. **Truthful Details & One Active Bed Compliance.** Providing accurate `+91` mobile, profile, and KYC information, and ensuring your previous PG Admin releases your existing bed before transferring or re-registering at another PG.

7.2. **Independent Property Verification.** Independently verifying property conditions, safety, hygiene, amenities, pricing, room availability, house rules, and refund/deposit terms directly with the PG Owner before paying any money or moving in.

7.3. **Direct Rent & Deposit Obligations.** Paying rent, maintenance, and security deposits directly to your PG Owner/Operator under your mutual accommodation arrangement.

7.4. **Proper Use of Enquiries & Deletion Requests.** Using the complaint/enquiry system respectfully for legitimate stay issues, and understanding that submitting an account deletion request does **not** extinguish unpaid rent obligations or active bed occupancy.

---

## 8. Property Listings and Information Accuracy

8.1. **Verified Partners vs. Free Listings.** The public discovery directory distinguishes between:
   - **Verified Partners:** Active onboarded `Tenant` properties managed on Residoz.
   - **Free Listings:** Publicly submitted listings via `/list-your-pg`.

8.2. **What Approval Means (No Property Guarantee).** Listing approval checks **basic submission completeness only**. Residoz does **not** guarantee property safety, hygiene, structural compliance, amenities, pricing accuracy, food quality, host conduct, or real-time room availability.

8.3. **Submission Requirements & Authority.** Unauthenticated submitters of Free Listings must provide accurate property details, a valid contact number, a valid rent range (`startingRent <= maxRent`), and **at least one genuine photo**. By submitting, you confirm that you are legally authorized to advertise the Property.

8.4. **Moderation, Editing & Unpublishing.** All Free Listings begin in `PENDING_APPROVAL` and go live only after Super Admin review. Residoz reserves the right to edit formatting/typos, reject submissions, resolve duplicates, or unpublish any listing without prior notice.

8.5. **Display License & Onboarding Outreach.** By submitting a Free Listing, you grant Residoz a non-exclusive license to publicly display the submitted details and photos, and you consent to being contacted (including via **WhatsApp or phone**) regarding approval, verification, and platform onboarding.

8.6. **Listing Claiming.** An approved public Free Listing may be linked/claimed (`CLAIMED`) by an onboarded `Tenant` organization upon Super Admin verification.

---

## 9. Rent, Deposits, Invoices, and Payments

9.1. **Accounting Ledger Only — Not a Payment Gateway for Rent.** Residoz does **not** process, collect, hold, or escrow Resident rent or security deposit payments. Rent bills, payment entries (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `NET_BANKING`), reversals, deposit records, deductions, refunds, and PDF receipts are **management records** logged by the PG Admin for funds settled directly between the PG Owner and Resident.

9.2. **Automated Monthly Billing & Reminders.** Once a bed is allocated, the Platform automatically generates monthly rent bills on or after the bed's configured `dueDayOfMonth` (**default: 5th** of the month) and flags unpaid bills past `dueDate` as **`OVERDUE`**, triggering reminders to both PG Admins and Residents. PG Admins remain solely responsible for reconciling actual funds received and preventing duplicate offline entries.

9.3. **Billing Safeguards.** Duplicate bill generation per Resident per billing period is prevented, overpayments above the outstanding balance are restricted, lump-sum payments settle oldest unpaid bills in FIFO order, and cancelled/reversed payments are preserved in an immutable audit trail (`REVERSED` / `PAYMENT_REVERSED`) rather than deleted.

9.4. **No Liability for Financial Disputes.** Residoz is not responsible for the accuracy of PG Admin-entered amounts, late fees, payment reversals, offline cash/UPI transfers, or disputes regarding security deposit deductions and refunds.

---

## 10. Subscription Plans, Trials, and Renewals

10.1. **45-Day Free Trial.** New `Tenant` organizations receive a **45-day free trial (`TRIAL`)**, limited by default to **50 configured rentable beds** and **2 active properties**.

10.2. **Plan Limits & Bed Counting.** Paid plans (`MONTHLY` / `ANNUAL`, or `QUARTERLY` where offered) enforce maximum limits on:
   - **`activeProperties`**, and
   - **Configured rentable beds** (counting beds in `AVAILABLE`, `OCCUPIED`, `RESERVED`, and `MAINTENANCE` status).

   Adding properties or beds beyond your current plan limit (`PLAN_PROPERTY_LIMIT_EXCEEDED` / `PLAN_BED_LIMIT_EXCEEDED`) is blocked until you upgrade, without deleting existing records.

10.3. **Indicative Public Pricing.** The public pricing page (`/manage-your-pg`) advertises Starter (₹499/mo or ₹4,999/yr — up to 25 beds, 2 properties), Growth (₹1,199/mo or ₹11,999/yr — up to 60 beds, 4 properties), Pro (₹2,999/mo or ₹29,999/yr — up to 150 beds, 10 properties), and custom annual Enterprise (150+ beds). Live plans, durations, and prices returned in the Subscription & Billing portal (`/subscription`) govern actual purchases.

10.4. **Manual UPI Payment & Verification (No Auto-Debit).**
   - Subscription fees are paid in **INR (`₹`)** via Residoz's designated **UPI ID / QR code**.
   - After payment, the PG Admin must submit the **12-digit UTR reference** (and optional payment screenshot/notes).
   - Submissions enter **`PENDING_VERIFICATION`** (your existing operations remain active with zero downtime while under review) and activate **only upon Super Admin approval**.
   - Duplicate, invalid, mismatched, or unverifiable UTR submissions will be **rejected**.
   - No automated card/UPI AutoPay auto-renewal is implemented in the current codebase.

10.5. **Renewals, Upgrades, Proration & Downgrades:**
   - **Early Same-Plan Renewal:** Extends validity from the end of the current active paid period (or trial end).
   - **Plan Upgrade / Switch:** Takes effect upon verification with **prorated credit** for unused days of the active paid plan. Where credit equals or exceeds the target plan price, a zero-payable switch (`CREDIT_APPLIED`) may be submitted for Super Admin finalization.
   - **Downgrade Restriction:** Switching to a lower-limit plan is **blocked** if your existing active properties or configured rentable beds exceed the target plan's limits.

10.6. **3-Day Grace Period & Read-Only Mode on Expiry:**
   - Upon trial or paid plan expiry, a **3-day Grace Period (`GRACE_PERIOD`)** applies before transitioning to **`EXPIRED`**.
   - While **`EXPIRED`**, all mutating management actions (adding or updating properties, rooms, beds, residents, or bills) are restricted.
   - **Read-only access** to historical records, **PDF receipts**, **CSV exports**, and **subscription renewal** remains available — Users are **not** locked out of their existing data upon expiry.

---

## 11. Platform Fees and Refund Policy

11.1. **Currency & Taxes.** All subscription fees are billed in **Indian Rupees (INR / ₹)**. **`[TO BE CONFIRMED BY RESIDOZ]`** — Confirm whether displayed Starter/Growth/Pro prices are inclusive or exclusive of GST, applicable SAC code, and GST invoice issuance (Enterprise copy references custom annual GST invoicing).

11.2. **Subscription Refunds & Cancellations — `[TO BE CONFIRMED BY RESIDOZ]`.** No automated refund workflow exists in the current codebase. Before publishing final Terms, Residoz must specify:
   - Whether verified subscription fees are non-refundable or refundable within a set cancellation window;
   - Resolution and refund timeline for **duplicate, overpaid, or rejected UPI transfers** where funds were debited; and
   - Whether unused prorated credits (`unusedCredit`) are strictly non-refundable/non-cashable upon termination or account deletion.

11.3. **Resident Rent & Deposit Refunds.** Refunds of Resident rent, booking tokens, or security deposits are strictly between the PG Owner and Resident — Residoz holds no Resident funds and issues no Resident rent refunds.

11.4. **Changes to Fees.** Residoz may adjust future Subscription Plan pricing, trial limits, or features upon notice via the Platform. Active paid periods already verified will not be retroactively charged extra `[TO BE CONFIRMED]`.

---

## 12. Data Privacy and Personal Information

12.1. Personal data processing is governed by our **Privacy Policy** (`/privacy-policy`), incorporated into these Terms by reference.

12.2. Residoz operates with reference to India's **Information Technology Act, 2000** (and applicable rules) and the **Digital Personal Data Protection Act, 2023 (DPDP Act)** together with the **DPDP Rules, 2025** (staggered commencement: Phase 1 effective Nov 13, 2025; Phase 2 effective Nov 13, 2026; Phase 3 effective May 13, 2027).

12.3. **Roles:** Residoz acts as a **Data Fiduciary** for platform accounts, Free Listings, billing, and site operations, and as a **Data Processor** supporting PG Admins with Resident records inside isolated `Tenant` workspaces.

12.4. **Account Deletion Rights.** Users may submit deletion requests at **`/delete-account`**, reviewed manually by Super Admins (`PENDING` → `VERIFIED` → `COMPLETED` / `REJECTED`), subject to active-bed/dues checks and legally required financial/audit record retention (see Section 18).

---

## 13. User Content and Uploaded Documents

13.1. **ID Proof Uploads & Verification.** Residents may upload identity documents (`AADHAAR`, `PAN`, `PASSPORT`, `DRIVING_LICENSE`, `COLLEGE_ID`, `OTHER`). Verification (`VERIFIED` / `REJECTED`) is performed **solely by the Resident's `PG_ADMIN`**. Residoz does **not** authenticate government IDs, validate Aadhaar/PAN databases, or run background checks.

13.2. **File Format & Size Rules.** Uploaded files (property photos, profile photos, ID proofs, enquiry attachments, and subscription payment screenshots) must be **valid images (`JPEG`, `PNG`, `WebP`, or `GIF`) up to `5 MB` per file** (backend `upload.ts` policy; see Appendix A regarding minor frontend selector differences).

13.3. **Acceptable Content & License.** You retain ownership of content you upload, confirm you have lawful rights/consents to upload it, and grant Residoz a non-exclusive license to store, process, and (for public listings) display it to operate the Platform. Content must not be illegal, defamatory, obscene, infringing, fraudulent, forged, or malicious.

13.4. **Enquiries & Announcements.** Residents and PG Admins must use the enquiry/complaint system and notice board strictly for legitimate property communication.

---

## 14. Third-Party Services, Communications & Integrations

14.1. **Consent to Operational Communications.** By registering an Account or submitting a Free Listing, you consent to receive operational and transactional alerts via:
   - **Firebase push notifications**,
   - **In-app notifications**, and
   - **WhatsApp / SMS** (including onboarding credentials, OTPs, rent due/overdue alerts, enquiry responses, announcements, listing status updates, and subscription expiry warnings).

14.2. **Best-Effort Delivery.** Residoz uses best-effort delivery for scheduled alerts and notifications and is **not liable** for delays or failures caused by third-party networks, telecom/DND filters, WhatsApp outages, device settings, or revoked push tokens.

14.3. **Third-Party Infrastructure & External Links.** The Platform relies on third-party infrastructure and integrations including **MongoDB** (database), **Cloudinary** (media/file storage), **Firebase** (push notifications), **Google Fonts** (web typography), **`api.qrserver.com`** (dynamic UPI QR image rendering in the web subscription modal when no static QR is provided), **Unsplash** (fallback enquiry placeholder image), and user-initiated **WhatsApp (`wa.me`)** links. External services operate under their own terms and privacy policies.

---

## 15. Platform Availability, App Updates & Maintenance

15.1. **As-Is / As-Available Service.** The Platform, automated billing/subscription schedulers, and third-party integrations (MongoDB, Cloudinary, Firebase) are provided on an **"as is"** and **"as available"** basis, without warranty of uninterrupted, error-free uptime. `[ADD ENTERPRISE SLA ONLY IF CONTRACTUALLY AGREED.]`

15.2. **Mandatory Mobile App Updates.** Access via Android or iOS mobile apps may be blocked (`FORCE_UPDATE_REQUIRED`) if your installed app version or build falls below the minimum supported version required for security, compatibility, or compliance.

15.3. **Maintenance & Backups.** Residoz may suspend access temporarily for maintenance, patches, or security upgrades. PG Admins are encouraged to periodically export CSVs and PDF receipts for independent record-keeping.

---

## 16. Intellectual Property Rights

16.1. All rights in the **Residoz** brand, name, logo, UI/UX design, software code, mobile apps, APIs, workflows, and original documentation belong exclusively to **`[OPERATOR / OWNER FULL LEGAL NAME]`** or its licensors.

16.2. Users receive a limited, non-exclusive, non-transferable, revocable license to use the Platform strictly for legitimate PG discovery or property management. Copying, reverse-engineering, scraping, framing, or reselling the Platform without written consent is prohibited.

---

## 17. Prohibited Activities and Misuse

Users must **not**:
1. Attempt to bypass authentication, role permissions, or multi-tenant data isolation (`tenantId` boundaries).
2. Attempt to bypass **rate limits** (login, OTP, public listing, or account deletion endpoints) or **anti-spam checks** (honeypot traps).
3. Scrape, crawl, harvest, or mirror listings, contact numbers, or Platform data.
4. Create fake/duplicate accounts, submit unauthorized Free Listings, forge ID proofs, or submit fake/duplicate UPI UTR references or screenshots.
5. Submit malicious or unauthorized deletion requests on behalf of another individual.
6. Upload malware, illegal content, or unmasked unnecessary sensitive government ID numbers.
7. Harass, defraud, spam, or abuse Residents, PG Owners, visitors, or support staff.

---

## 18. Account Suspension, Termination & Deletion

18.1. **Account & Tenant Suspension.** A `PG_ADMIN` may deactivate or suspend a Resident's account within their Tenant workspace. Residoz (`SUPER_ADMIN`) may suspend or deactivate any User or entire `Tenant` organization for policy violations, suspected fraud, abuse, or legal non-compliance — immediately blocking access and invalidating active access for all Users under that Tenant.

18.2. **Expiry vs. Termination.** Subscription expiry triggers a 3-day Grace Period followed by **read-only mode** (`EXPIRED`), not immediate data deletion. `[CONFIRM LONG-TERM ARCHIVAL/PURGE PERIOD FOR EXPIRED TENANTS.]`

18.3. **DPDP Account Deletion Requests.** Users may submit deletion requests via `/delete-account`, reviewed manually (`PENDING` → `VERIFIED` → `COMPLETED` / `REJECTED`):
   - **Residents (`PG_USER`):** Always scoped to `ACCOUNT_ONLY`. Residents with an active `OCCUPIED` bed (`hasActiveBed`) may be required to vacate/release their bed and settle dues/deposits with their PG Admin before completion.
   - **PG Admins (`PG_ADMIN`):** May request `ACCOUNT_ONLY` removal or `ENTIRE_ORGANIZATION` deactivation.
   - **Retained Legal/Financial Records:** Financial ledgers, rent/deposit records, payment reversals, receipts, and subscription payment records may be retained after deletion as required for accounting, audit integrity, dispute resolution, or Indian legal compliance.

18.4. **Survival.** Provisions relating to Intellectual Property, Disclaimers, Limitation of Liability, Indemnification, Governing Law, and lawful record retention survive suspension, termination, or deletion.

---

## 19. Limitation of Liability

19.1. To the maximum extent permitted by Indian law, Residoz (including its owner/operator, team members, contractors, and affiliates) shall **not** be liable for any indirect, incidental, special, consequential, or punitive damages, including lost profits, occupancy, revenue, goodwill, or data.

19.2. Residoz is **not liable** for:
   - Property disputes, personal injury, theft, damage, hygiene, food, utilities, eviction, or safety incidents at any PG;
   - Unverified or fraudulent Resident ID documents or PG Owner representations;
   - Offline rent, maintenance, or security deposit payment losses or refund disputes;
   - Notification/scheduler delays or outages affecting MongoDB, Cloudinary, Firebase, WhatsApp, SMS, UPI/banking networks, or QR rendering.

19.3. **Liability Cap for Paid Subscriptions.** To the maximum extent permitted by law, total cumulative platform liability for paid `PG_ADMIN` subscriptions is capped at the **subscription fees actually paid to Residoz during the preceding billing period** (and **`[e.g., INR 0 / INR 1,000]`** for free/unpaid users — `[CONFIRM WITH INDIAN LEGAL COUNSEL]`).

---

## 20. Indemnification

You agree to indemnify and hold harmless **`[OPERATOR / OWNER FULL LEGAL NAME]`**, Residoz, and its team members and affiliates from any third-party claims, losses, fines, regulatory penalties, damages, and reasonable legal costs arising from:
1. Your breach of these Terms or applicable Indian law;
2. Your listings, photos, or User Content (including unauthorized advertising or copyright infringement);
3. For PG Admins: any claim by a Resident, visitor, or authority concerning your Property, agreements, deposits, taxes, safety, or unlawful handling of Resident personal data or KYC documents;
4. Fraudulent UTR/payment submissions, misuse of credentials, or unauthorized deletion requests.

---

## 21. Dispute Resolution and Governing Law

21.1. **Governing Law.** These Terms are governed by the laws of **India** (consistent with INR/UPI billing, `+91` mobile verification, and Indian KYC formats).

21.2. **Jurisdiction.** Subject to applicable consumer protection law, disputes shall be subject to the exclusive jurisdiction of the courts of **`[REGISTERED BUSINESS CITY, STATE — e.g., Pune, Maharashtra]`**. *(Confirm whether to add an optional pre-litigation negotiation period or arbitration clause under the Arbitration and Conciliation Act, 1996 after consulting an Indian lawyer.)*

---

## 22. Changes to Terms & Conditions

22.1. Residoz may update these Terms from time to time to reflect platform updates, mobile app releases, regulatory changes (including phased DPDP Rules commencement), or business policy updates.

22.2. Updated versions will revise the **"Last Updated"** date and **Version** at the top of this document. Material changes will be notified via the website, management portal, or push/in-app/registered channels where appropriate. Continued use after effective changes constitutes acceptance.

---

## 23. Contact Information

- **Platform:** Residoz (Website & Mobile Apps)
- **Operator / Owner Legal Name:** `[OPERATOR / OWNER FULL LEGAL NAME]`
- **Address:** `[STREET ADDRESS]`, `[CITY, STATE — e.g., Pune, Maharashtra]`, `[PIN CODE]`, India
- **Support Email:** `support@residoz.com`
- **Canonical Phone Number:** `[CONFIRM SINGLE OFFICIAL PHONE NUMBER]`
- **Grievance Officer (IT Act / DPDP Act):** `[FULL NAME & DESIGNATION]` — `[GRIEVANCE EMAIL]`
- **Privacy Policy:** `/privacy-policy`
- **Account Deletion Request Portal:** `/delete-account`

---

## Appendix A — Codebase Mismatches & Legal Review Checklist

### A.1. Frontend vs. Backend Discrepancies Discovered (Align These!)
| Area | Frontend Code (`C:\Residoz\Residoz`) | Backend Developer Summary | Action Needed |
| --- | --- | --- | --- |
| **Legal Entity Name** | Uses `"Residoz"` (no Pvt Ltd) | Mentions `"Residoz Technologies Private Limited"` | **Removed Pvt Ltd** per your confirmation — insert actual legal owner/proprietorship/entity name |
| **ID Proof Types** | `management.types.ts` lists `VOTER_ID` (no `COLLEGE_ID`) | `userProfile.model.ts` lists `COLLEGE_ID` (no `VOTER_ID`) | Align frontend & backend `IdDocumentType` enums |
| **Upload File Types** | `IdProofVerificationModal.tsx` checks `.pdf`; `CreatePropertyModal.tsx` allows up to 10 photos | `upload.ts` allows images only (`JPEG`, `PNG`, `WebP`, `GIF`) up to **5 MB** per file | Align frontend `accept` attributes & PDF support/wording |
| **UTR Validation** | `UpiPaymentIntentModal.tsx` allows 8–40 alphanumeric chars | Backend requires **12-digit UTR** reference | Tighten frontend UTR validation/helper text if backend enforces 12 digits |
| **Mobile App Promo** | `MobileAppPromoSection.tsx` has `PLAY_STORE_URL = ""` ("coming soon") | Mentions Android/iOS apps with `FORCE_UPDATE_REQUIRED` | Add live Play Store / App Store URLs once published |
| **Password Reset / Callback** | `LoginPage.tsx` OTP modal & `ContactSpecialistSection.tsx` callback form are local mocks | Backend implements OTP + WhatsApp/SMS notifications | Wire those two frontend forms to real backend APIs |
| **Footer Links & Phones** | `PublicFooter.tsx` links `"Terms of Service"` to `/explore`; conflicting phones (`9373031080`, `9021140033` with `tel:9876543210`, `7744949305`, `98765 43210`) | — | Create `/terms-of-service` web route & unify phone numbers |
| **Subscription Billing Cycle** | `subscription.types.ts` includes `QUARTERLY` | Backend summary mentions `MONTHLY` / `ANNUAL` | Confirm whether `QUARTERLY` is active |
| **Security Findings** | `LoginPage.tsx` caches `residoz_remember_password` in `localStorage`; `ResidentDirectoryPage.tsx` puts plaintext password in WhatsApp URL (hardcoded `"Sunrise PG"`); `UpiPaymentIntentModal.tsx` sends `upiUri` to `api.qrserver.com` | — | Remediate before production launch |
| **Privacy Policy Sync** | `privacyPolicyData.ts` notes backend storage/push vendors as "unverified" | Backend confirmed **MongoDB, Cloudinary, Firebase** | Update `PrivacyPolicyPage` to disclose MongoDB, Cloudinary & Firebase (and remove "unverified" note where confirmed) |

### A.2. Missing Business / Legal Details to Finalize
- Actual operator/owner legal name, business address, GST/registration details, and jurisdiction city/state.
- Subscription **refund & cancellation policy** (non-refundable vs. window, rejected/duplicate UPI transfers, unused credit treatment).
- **GST inclusivity/exclusivity** for Starter, Growth, and Pro plans + SAC code.
- **Post-expiry archival/purge timeline** (how long `EXPIRED` read-only Tenant workspaces are kept).
- Exact **Indian legal counsel review** of liability cap (Section 19.3), dispute resolution/arbitration (Section 21), DPDP retention carve-outs (Section 18.3), and IT Act intermediary positioning.

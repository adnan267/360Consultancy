import type { Country, Service } from "@/lib/types";

/**
 * Seed / fallback catalogue. The database is the source of truth for fees
 * (booking prices are ALWAYS read from the database, never from here).
 * These values are used only to render public pages when the database is not
 * yet configured, and are inserted by supabase/migrations/0002_seed.sql.
 *
 * ALL FEES BELOW ARE PROPOSED, NOT CONFIRMED by the business owner.
 */
const REFUND_PLACEHOLDER =
  "Full refund if cancelled before work begins or if we do not deliver the service. See our Refund & Cancellation Policy for details.";

export const SEED_SERVICES: Service[] = [
  {
    id: "seed-visa-consultancy",
    slug: "visa-consultancy",
    title: "Visa Consultancy (Complete Package)",
    summary: "We suggest the right country for you, review your documents and get your visa file ready, for one fixed fee.",
    description: "A complete guided service: country suggestion, document review and visa file preparation. The final decision is always made by the relevant authority.",
    scope: "Country suggestion, document review and visa file preparation.",
    inclusions: ["Country suggestion", "Document review against the official checklist", "Visa file prepared and organised"],
    exclusions: ["Government, embassy or biometric fees", "Any guarantee of a visa or immigration outcome"],
    duration_minutes: null,
    fee_pkr: 15000,
    fee_is_starting_price: false,
    fee_needs_review: false,
    is_active: true,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 1,
  },
  {
    id: "seed-visa-guidance-session",
    slug: "visa-guidance-session",
    title: "Visa Guidance Session",
    summary: "A 30-minute online consultation to understand your options and the general process.",
    description:
      "A focused conversation about your travel, study or work goal. We explain the general visa categories that may apply, the usual document requirements and sensible next steps, using official sources as the reference.",
    scope: "Initial guidance and orientation only.",
    inclusions: [
      "30-minute one-to-one online session",
      "Overview of general visa options for your goal",
      "Indicative document checklist based on official sources",
      "Suggested next steps and official links",
    ],
    exclusions: [
      "Submission of any application",
      "Legal advice",
      "Government, embassy or biometric fees",
      "Any guarantee of a visa or immigration outcome",
    ],
    duration_minutes: 30,
    fee_pkr: 1500,
    fee_is_starting_price: false,
    fee_needs_review: true,
    is_active: true,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 1,
  },
  {
    id: "seed-document-review",
    slug: "document-review",
    title: "Document Review",
    summary: "A careful check of the documents you have prepared against the official checklist.",
    description:
      "You prepare your documents; we review them against the published official requirements and tell you what looks complete, what may be missing and what to clarify before you apply.",
    scope: "Review and written feedback on documents prepared by you.",
    inclusions: [
      "Review against the official checklist for your visa category",
      "Written summary of gaps and suggestions",
      "One follow-up clarification message",
    ],
    exclusions: [
      "Preparing or translating documents on your behalf",
      "Submitting the application",
      "Government, embassy or biometric fees",
      "Any guarantee of a visa or immigration outcome",
    ],
    duration_minutes: null,
    fee_pkr: 3500,
    fee_is_starting_price: false,
    fee_needs_review: true,
    is_active: true,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 2,
  },
  {
    id: "seed-application-assistance",
    slug: "application-assistance",
    title: "Application Assistance",
    summary: "Step-by-step help organising and completing your application. Availability pending regulatory review.",
    description:
      "Practical help understanding the application form, organising supporting documents and preparing for submission. You remain the applicant and are responsible for the accuracy of everything you submit.",
    scope: "Guided assistance. Scope depends on destination and visa category.",
    inclusions: [
      "Walk-through of the official application steps",
      "Help organising supporting documents",
      "Pre-submission checklist",
    ],
    exclusions: [
      "Representing you before an embassy or authority",
      "Government, embassy or biometric fees",
      "Legal advice",
      "Any guarantee of a visa or immigration outcome",
    ],
    duration_minutes: null,
    fee_pkr: 7500,
    fee_is_starting_price: true,
    fee_needs_review: true,
    // Regulated activity: stays inactive until licensing requirements are confirmed.
    is_active: false,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 3,
  },
  {
    id: "seed-application-documents-review",
    slug: "application-documents-review",
    title: "CV, SOP & Application Review",
    summary: "Feedback on your CV, statement of purpose or personal statement before you apply.",
    description:
      "You write your own CV and statements; we read them closely and give clear written feedback on structure, clarity and what to strengthen, so your application reads well. We do not write them for you.",
    scope: "Review and written feedback on documents prepared by you. Fee to be confirmed before this service opens.",
    inclusions: [
      "Review of your CV and/or SOP or personal statement",
      "Written feedback on structure, clarity and gaps",
      "One round of follow-up questions",
    ],
    exclusions: [
      "Writing the documents on your behalf",
      "Submitting any application",
      "Any guarantee of admission, scholarship or visa outcome",
    ],
    duration_minutes: null,
    fee_pkr: 0,
    fee_is_starting_price: false,
    fee_needs_review: true,
    // Stays hidden until the owner sets and approves a fee in Admin → Services & pricing.
    is_active: false,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 4,
  },
  {
    id: "seed-business-setup-consultation",
    slug: "business-setup-consultation",
    title: "Business Setup Consultation",
    summary: "An introductory consultation on company-formation options and the documents involved.",
    description:
      "A paid, clearly scoped conversation about the general options and documents for setting up a business. This is general information only; legal, tax and regulated advice is given by the relevant authorised professionals.",
    scope: "General orientation only. Fee and partners to be confirmed before this service opens.",
    inclusions: [
      "Overview of common business-structure options",
      "Indicative list of documents usually required",
      "Suggested next steps and official links",
    ],
    exclusions: [
      "Legal, tax or accounting advice",
      "Company registration or filing on your behalf",
      "Government or regulator fees",
      "Any guarantee of approval or business outcome",
    ],
    duration_minutes: 30,
    fee_pkr: 0,
    fee_is_starting_price: false,
    fee_needs_review: true,
    // Stays hidden until qualified partners exist and a fee is approved.
    is_active: false,
    refund_terms: REFUND_PLACEHOLDER,
    sort_order: 5,
  },
];

export const SEED_COUNTRIES: Country[] = [
  { id: "seed-united-states", slug: "united-states", name: "United States", iso_code: "US", is_active: true, sort_order: 1 },
  { id: "seed-united-kingdom", slug: "united-kingdom", name: "United Kingdom", iso_code: "GB", is_active: true, sort_order: 2 },
  { id: "seed-australia", slug: "australia", name: "Australia", iso_code: "AU", is_active: true, sort_order: 3 },
  { id: "seed-canada", slug: "canada", name: "Canada", iso_code: "CA", is_active: true, sort_order: 4 },
  { id: "seed-serbia", slug: "serbia", name: "Serbia", iso_code: "RS", is_active: true, sort_order: 5 },
  { id: "seed-mexico", slug: "mexico", name: "Mexico", iso_code: "MX", is_active: true, sort_order: 6 },
  { id: "seed-china", slug: "china", name: "China", iso_code: "CN", is_active: true, sort_order: 7 },
  { id: "seed-turkey", slug: "turkey", name: "Türkiye", iso_code: "TR", is_active: true, sort_order: 20 },
  { id: "seed-united-arab-emirates", slug: "united-arab-emirates", name: "United Arab Emirates", iso_code: "AE", is_active: true, sort_order: 21 },
  { id: "seed-malaysia", slug: "malaysia", name: "Malaysia", iso_code: "MY", is_active: true, sort_order: 22 },
  { id: "seed-thailand", slug: "thailand", name: "Thailand", iso_code: "TH", is_active: true, sort_order: 23 },
  { id: "seed-azerbaijan", slug: "azerbaijan", name: "Azerbaijan", iso_code: "AZ", is_active: true, sort_order: 24 },
  { id: "seed-vietnam", slug: "vietnam", name: "Vietnam", iso_code: "VN", is_active: true, sort_order: 25 },
  { id: "seed-indonesia", slug: "indonesia", name: "Indonesia", iso_code: "ID", is_active: true, sort_order: 26 },
  { id: "seed-georgia", slug: "georgia", name: "Georgia", iso_code: "GE", is_active: true, sort_order: 27 },
  { id: "seed-oman", slug: "oman", name: "Oman", iso_code: "OM", is_active: true, sort_order: 28 },
  { id: "seed-maldives", slug: "maldives", name: "Maldives", iso_code: "MV", is_active: true, sort_order: 29 },
  { id: "seed-nepal", slug: "nepal", name: "Nepal", iso_code: "NP", is_active: true, sort_order: 30 },
  { id: "seed-sri-lanka", slug: "sri-lanka", name: "Sri Lanka", iso_code: "LK", is_active: true, sort_order: 31 },
  { id: "seed-kenya", slug: "kenya", name: "Kenya", iso_code: "KE", is_active: true, sort_order: 32 },
  { id: "seed-seychelles", slug: "seychelles", name: "Seychelles", iso_code: "SC", is_active: true, sort_order: 33 },
  { id: "seed-other", slug: "other", name: "Other / not sure yet", iso_code: "—", is_active: true, sort_order: 99 },
];

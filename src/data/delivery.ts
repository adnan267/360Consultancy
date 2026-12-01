/** Delivery timelines shown in the Service Delivery Policy. Business days = Monday–Saturday, excluding public holidays. */
export const DELIVERY_TIMELINES: Record<string, { how: string; when: string }> = {
  "visa-consultancy": { how: "Onboarding call, written country/route suggestion, document review notes and a prepared visa file checklist — by call, email/WhatsApp and client portal", when: "Onboarding call within 2 business days; country suggestion within 3 business days; document review within 5 business days of receiving all documents; visa file ready within 10 business days of receiving all documents" },
  "visa-guidance-session": { how: "Video or phone call with a consultant, followed by a written summary by email/WhatsApp", when: "Call scheduled within 2 business days of payment; summary sent within 1 business day after the call" },
  "document-review": { how: "Written review report with corrections and missing-document list, via email or client portal", when: "Within 5 business days of receiving all documents" },
  "application-documents-review": { how: "Marked-up documents and written feedback by email", when: "Within 3 business days of receiving your documents" },
  "resume-cv-writing": { how: "Edited CV in Word/PDF by email, with one round of revisions", when: "First draft within 3 business days; revision within 2 business days of your feedback" },
  "cover-letter-writing": { how: "Cover letter in Word/PDF by email, with one round of revisions", when: "First draft within 3 business days; revision within 2 business days of your feedback" },
  "sop-motivation-letter": { how: "SOP / motivation letter in Word/PDF by email, with one round of revisions", when: "First draft within 4 business days; revision within 2 business days of your feedback" },
  "portfolio-design": { how: "Portfolio delivered as PDF or link by email", when: "Within 5 business days of receiving your content" },
  "social-media-profiles": { how: "Profile copy and setup guidance by email/WhatsApp", when: "Within 3 business days" },
  "interview-preparation": { how: "Mock interview by video call plus written feedback", when: "Session scheduled within 3 business days of payment" },
  "student-visa-guidance": { how: "Consultation call and written study-route plan by email", when: "Call within 2 business days; written plan within 5 business days" },
  "visit-visa-guidance": { how: "Consultation call and written document checklist by email", when: "Call within 2 business days; checklist within 3 business days" },
  "university-admissions": { how: "University/programme shortlist and application timeline by email or client portal", when: "Shortlist within 7 business days of receiving your academic documents" },
  "scholarship-application-assistance": { how: "Scholarship shortlist and feedback on your application by email", when: "Within 7 business days of receiving your documents" },
  "spiritual-tour-guidance": { how: "Itinerary and planning guidance by email/WhatsApp", when: "Within 3 business days" },
};

export const DEFAULT_TIMELINE = { how: "Online — by call, email, WhatsApp or client portal", when: "First contact within 1 business day; delivery within 7 business days unless stated otherwise in your confirmation" };

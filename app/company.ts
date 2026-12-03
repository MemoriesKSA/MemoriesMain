/**
 * The registered business behind the MEMORIES brand.
 *
 * MEMORIES is the name customers know, and it stays the name everywhere a
 * customer reads about the product. Memoria Journeys is the establishment that
 * legally sells the plans, so its name and number belong wherever the site has
 * to say who the other party is: the footer, the terms, the privacy notice, and
 * the concierge when someone asks whether this is a real business.
 *
 * One place, because a registration number typed into eight strings is a
 * number that will be wrong in one of them.
 *
 * Two things to keep true when using this:
 *
 * - It is a Commercial Registration (activity 791223, organising tourist trips).
 *   It is NOT a Ministry of Tourism licence, and no copy should call it one.
 *
 * - The certificate also shows the owner's name, national ID and a personal
 *   mobile number. None of that is here, on purpose. A customer needs to know
 *   which business they are dealing with, not the person behind it, and an ID
 *   number on a public page is a risk with no benefit to anyone reading it.
 */
export const COMPANY = {
  legalNameEn: "Memoria Journeys Establishment",
  legalNameAr: "مؤسسة ميموريا جورنيس",
  unifiedNationalNumber: "7055186188",
} as const;

// The address customers write to and reply to (Microsoft 365 via GoDaddy, set up
// 3 Dec 2026; Habib: "can we get like an actual official support email?").
// Team notifications still go to JOURNEY_REVIEW_EMAIL, which the team reads.
export const SUPPORT_EMAIL = "support@memories.tours";

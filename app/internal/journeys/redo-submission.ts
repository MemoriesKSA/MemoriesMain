import type { DraftGuideSubmission } from "../../draft-guide";
import type { RequestAnswers } from "../../request-answers";
import { isPlannableCountry, travelCountries } from "../../components/planner-data";

// Rebuilds a request from the answers we kept, so a plan whose writing failed
// can be written again on its existing row. Sending the form again would open
// a second row with a new reference, new links and a second confirmation
// email, which is why this exists.

type Row = {
  reference: string;
  status: string | null;
  itinerary_en: string | null;
  itinerary_ar: string | null;
  notes: string | null;
  drafted_at: string | null;
  sent_at: string | null;
  review_state: string | null;
  created_at: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
};

// The first attempt may take up to the route's 800 second ceiling and leaves
// no mark on the row while it runs. Half an hour puts it safely in the past.
const FIRST_ATTEMPT_MS = 30 * 60_000;

/** True only for a request whose plan was never written and is not being written now. */
export function canRedoPlan(row: Row, now = Date.now()): boolean {
  return (
    row.status === "draft" &&
    !row.itinerary_en &&
    !row.itinerary_ar &&
    !row.notes &&
    !row.drafted_at &&
    !row.sent_at &&
    !row.review_state &&
    now - Date.parse(row.created_at) > FIRST_ATTEMPT_MS
  );
}

const str = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
const csv = (value: unknown) => str(value).split(",").filter(Boolean);

/**
 * The same object the journeys route hands to generateDraftGuide. Null when
 * the saved answers do not belong to this row, or we do not write that trip.
 */
export function submissionFromAnswers(row: Row, saved: RequestAnswers): DraftGuideSubmission | null {
  const a = saved.answers;
  const submissionId = str(a.submissionId);
  // The plan writer finds its row by this, so a mismatch would fill in another
  // customer's plan or open a new row.
  if (submissionId.slice(0, 8).toUpperCase() !== row.reference) return null;

  const countrySlug = str(a.country);
  if (str(a.journeyType) !== "study" && !isPlannableCountry(countrySlug)) return null;

  return {
    submissionId,
    city: str(a.city),
    countrySlug,
    countryName: travelCountries.find((c) => c.value === countrySlug)?.en ?? countrySlug,
    purpose: str(a.purpose),
    travellers: str(a.travellers),
    travellerCount: str(a.travellerCount),
    fromDate: str(a.fromDate),
    toDate: str(a.toDate),
    transport: list(a.transport),
    stays: list(a.stays),
    stayRating: str(a.stayRating),
    stops: csv(a.stops),
    stopPurposes: csv(a.stopPurposes),
    stopNights: csv(a.stopNights).map(Number).filter((n) => Number.isInteger(n) && n >= 1),
    stopNightsChosen: a.stopNightsChosen === "yes",
    departureCity: str(a.departureCity),
    flightTiming: str(a.flightTiming),
    planIncludes: list(a.planIncludes),
    packageNotes: str(a.packageNotes),
    planLanguages: str(a.planLanguages),
    notes: str(a.notes),
    currency: str(a.currency),
    budget: str(a.budget),
    budgetMode: str(a.budgetMode),
    journeyType: str(a.journeyType),
    studySupport: str(a.studySupport),
    hasSpecificField: str(a.hasSpecificField),
    specificField: str(a.specificField),
    hasSpecificUniversity: str(a.hasSpecificUniversity),
    specificUniversity: str(a.specificUniversity),
    otherDestination: str(a.otherDestination),
    saudiCitizen: str(a.saudiCitizen),
    name: row.customer_name ?? "",
    email: row.customer_email ?? "",
    phone: row.customer_phone ?? "",
  };
}

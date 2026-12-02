import { cityGuideBySlug, countryGuideBySlug } from "../destination-guide-data";
import { flagshipCityGuideBySlug } from "../flagship-city-data";
import { isPlannableCountry, plannerCityLimit } from "../components/planner-data";
import { cityHeroImage } from "../city-hero-image";

// The place the sample-plan cover shows when a visitor arrives with one in the
// link (a home-page "Start this journey", a city page, a video's short link).
// Habib, 2 Dec 2026: "the sample plan still says 3 Days in jeddah even tho i
// clicked discover paris". Built on the server so the big city data never
// reaches the browser.
//
// Only real words go on it: a city with a sample day on its own page shows the
// first two moments of that day; any other place shows its photo and name with
// the days left blank, because we have no plan written there to quote.
export type CoverBeat = { timeEn: string; timeAr: string; placeEn: string; placeAr: string; noteEn: string; noteAr: string };
export type CoverPlace = { nameEn: string; nameAr: string; image: string; days: string | null; beats: CoverBeat[] };

export function planCoverPlace(country?: string, city?: string): CoverPlace | null {
  // A place we do not plan yet (France, Japan...) keeps the standing sample:
  // a cover saying "your plan for Paris" would promise what the form cannot take.
  if (!country || !isPlannableCountry(country)) return null;
  const limit = plannerCityLimit(country);
  if (city && limit && !limit.includes(city)) city = undefined;
  // Jeddah is the standing sample, so it keeps the photographed cover.
  if (country === "saudi-arabia" && city === "jeddah") return null;
  const land = countryGuideBySlug(country);
  if (!land) return null;
  const town = city ? cityGuideBySlug(country, city) : undefined;
  const day = town && city ? flagshipCityGuideBySlug(country, city)?.sampleDay ?? [] : [];
  return {
    nameEn: town?.nameEn ?? land.nameEn,
    nameAr: town?.nameAr ?? land.nameAr,
    // The plain photo, as on a city banner: a picture with words in it fights the title.
    image: cityHeroImage(town?.image ?? land.image),
    days: town?.days ?? null,
    beats: day.length >= 2 ? day.slice(0, 2).map((beat) => ({ timeEn: beat.timeEn, timeAr: beat.timeAr, placeEn: beat.placeEn, placeAr: beat.placeAr, noteEn: beat.descriptionEn, noteAr: beat.descriptionAr })) : [],
  };
}

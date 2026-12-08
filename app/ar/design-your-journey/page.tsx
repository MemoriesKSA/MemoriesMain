import type { Metadata } from "next";
import { pageAlternates } from "../../page-alternates";
import { JourneyPlanner } from "../../components/journey-planner";
import { PlannerPageStory } from "../../components/planner-page-story";
import { ShortPlanner } from "../../components/short-planner";
import { planProof } from "../../journey/recent-plans";
import { planCoverPlace } from "../../journey/cover-place";

export const metadata: Metadata = { alternates: pageAlternates("/design-your-journey", "ar"), title: "صمّم رحلة أحلامك", description: "اختر الدولة والمدينة والتواريخ وميزانية الرحلة الكاملة، ثم شارك ميموريز تفاصيل حلمك." };

export default async function DesignJourneyPage({ searchParams }: { searchParams: Promise<{ country?: string | string[]; city?: string | string[]; source?: string | string[]; form?: string | string[] }> }) {
  const query = await searchParams;
  const country = Array.isArray(query.country) ? query.country[0] : query.country;
  const city = Array.isArray(query.city) ? query.city[0] : query.city;
  const source = Array.isArray(query.source) ? query.source[0] : query.source;
  // Everyone gets the full form again (Habib, 8 Dec 2026: "i dont like the
  // short form, can you disable it please? bring back the longer one").
  // The three-question form stays in the code, reachable only with ?form=short.
  // For the record: from 2 Dec it was the default because it converted 31%
  // (20 of 64) against the full form's 7% (9 of 132, 3 Nov to 2 Dec).
  const fromAd = (Array.isArray(query.form) ? query.form[0] : query.form) === "short";
  // Riyadh's date, so the month buttons are the same on the server and the phone.
  // The live "plans sent" line, read once an hour; only the short form shows it.
  const proof = fromAd ? await planProof() : null;
  const place = fromAd ? planCoverPlace(country, city) : null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
  return <main className="innerPage"><section className={`formHero editorialPlannerHero${fromAd ? " shortPlannerHero" : ""}`}><div className="container formHeroGrid"><PlannerPageStory variant="dream" locale="ar" short={fromAd} proof={proof} place={place} />{fromAd ? <ShortPlanner locale="ar" source={source ?? ""} today={today} initialCountry={country} initialCity={city} /> : <JourneyPlanner locale="ar" initialPath={country === "saudi-arabia" ? "saudi" : "journey"} initialCountry={country} initialCity={city} fromCityGuide={source === "city-guide"} source={source ?? ""} />}</div></section></main>;
}

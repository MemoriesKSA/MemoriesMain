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
  // Everyone gets the three-question form now. The full form converted about
  // 7% of the people who saw it (9 of 132, 3 Nov to 2 Dec) against the short
  // form's 31% (20 of 64, last 7 days), so the team switched it on the data
  // (Habib, 2 Dec 2026: those calls are the team's, "based on whats working").
  // ?form=full still opens the full form, and the short form hands over to it
  // by itself for Makkah and for cities not on its list.
  const fromAd = (Array.isArray(query.form) ? query.form[0] : query.form) !== "full";
  // Riyadh's date, so the month buttons are the same on the server and the phone.
  // The live "plans sent" line, read once an hour; only the short form shows it.
  const proof = fromAd ? await planProof() : null;
  const place = fromAd ? planCoverPlace(country, city) : null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(new Date());
  return <main className="innerPage"><section className={`formHero editorialPlannerHero${fromAd ? " shortPlannerHero" : ""}`}><div className="container formHeroGrid"><PlannerPageStory variant="dream" locale="ar" short={fromAd} proof={proof} place={place} />{fromAd ? <ShortPlanner locale="ar" source={source ?? ""} today={today} initialCountry={country} initialCity={city} /> : <JourneyPlanner locale="ar" initialPath={country === "saudi-arabia" ? "saudi" : "journey"} initialCountry={country} initialCity={city} fromCityGuide={source === "city-guide"} source={source ?? ""} />}</div></section></main>;
}

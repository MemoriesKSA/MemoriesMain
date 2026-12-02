import { existsSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import { cityHeroImage } from "../city-hero-image";
import Link from "next/link";
import { ArrowRight, BedDouble, Camera, HelpCircle, Lightbulb, Lock, MapPin, Sparkles, UtensilsCrossed } from "lucide-react";
import type { CityGuide, CountryGuide, Locale } from "../destination-guide-data";
import { countryGuideBySlug } from "../destination-guide-data";
import type { EditorialCityGuide, FlagshipDining, FlagshipPlace, FlagshipStay } from "../flagship-city-data";
import { publicPreview } from "./public-preview";
import { fetchLiveWeather } from "../weather-live";
import { activeSeasonFor, seasonEndsAt } from "../seasons-data";
import { SeasonLogo } from "./season-logo";
import { SeasonCountdown } from "./season-countdown";
import { Breadcrumb } from "./breadcrumb";
import { CitySeoBlock } from "./city-seo-block";
import { citySeoArFor } from "../city-seo-ar";
import { SectionJumpNav, type JumpNavItem } from "./section-jump-nav";
import { WeatherTransportTabs } from "./weather-transport-tabs";
import { FaqAccordion, type FaqItem } from "./faq-accordion";
import { KeepExploringCarousel } from "./keep-exploring-carousel";

/**
 * A place's photograph, or an honest placeholder where there is none.
 *
 * Both halves of this earn their place. Nothing read `place.image` before,
 * so the field existed in the data and could never reach a page: 442 places
 * across 47 cities rendered an empty slot, and sourcing pictures for them
 * would have changed nothing on screen until this was fixed.
 *
 * The existence check is the other half. A named file that is not there
 * renders as the browser's broken-image icon, which is what the Aseer card
 * on /destinations/saudi-arabia has been showing. A placeholder says "no
 * picture yet"; a broken icon says "this site is broken", and only one of
 * those is true.
 */
function ImageSlot({ label, src, index }: { label: string; src?: string; index: number }) {
  if (src && hasPublicImage(src)) {
    return (
      <div className="imageSlot hasImage">
        <Image src={src} alt={label} fill sizes="(max-width: 780px) 100vw, 380px" style={{ objectFit: "cover" }} />
      </div>
    );
  }
  // No photograph of this place, and every one of the 426 places on this site
  // is in that position today. A camera glyph on a pale block was honest and
  // looked like a page that had failed to load, repeated down a whole tab.
  //
  // The mood wash the locked cards use says the same thing more quietly. It
  // is not this place and is not offered as it: blurred this far it is colour
  // and nothing else, it carries no caption, and it is not announced to a
  // screen reader, which is told only that there is no picture yet.
  return (
    <div className="imageSlot moodSlot">
      <Image src={moodImage(index)} alt="" fill sizes="(max-width: 780px) 100vw, 380px" className="moodBlur" />
      <span className="srOnly">{ar_noPicture(label)}</span>
    </div>
  );
}

// Widths for the bar standing in for a name. A cycle, not the name's own
// length: a bar sized to what it hides is a bar that tells you what it hides,
// which is the mistake the journey page's blur pills made until the width was
// taken from position instead. Four values keep a grid from looking ruled.
const NAME_WIDTHS = [72, 54, 84, 63];

/**
 * A hotel or restaurant we recommend, shown as something to ask for.
 *
 * The name and the description are not rendered at all, rather than rendered
 * and blurred. A CSS blur over real text is a blur anyone removes in devtools,
 * and this is the same list a customer pays us to research; the journey page
 * settled that argument already and this follows it.
 *
 * What stays is what makes the card worth looking at without giving it away:
 * the category, the tier, and the count of them. "Six seafood places we would
 * send you to" is a reason to ask. Naming them is the thing being asked for.
 *
 * Attractions are deliberately NOT locked. Al-Balad is a public place, it is
 * why the page is worth reading at all, and nobody is paying us to be told it
 * exists.
 */
// Three images per kind, cycled by position. Licensed stock, blurred hard:
// they are mood, not evidence. None of them is the actual restaurant or
// hotel, and a sharp photo of somewhere else would be a quiet lie about the
// very thing the customer is paying to be told.
const MOOD_IMAGES = { dining: 3, stay: 3 } as const;

/**
 * The same six images serve a place with no photograph of its own.
 *
 * Interleaved rather than listed in order, so two cards next to each other in
 * a grid never land on the same wash. Which one a card gets is decided by its
 * position, so it does not move between renders.
 */
const PLACE_MOODS = ["dining-1", "stay-2", "dining-3", "stay-1", "dining-2", "stay-3"] as const;
const moodImage = (index: number) => `/images/locked/${PLACE_MOODS[index % PLACE_MOODS.length]}.webp`;
/** Said to a screen reader only: the wash behind the card is not the place. */
const ar_noPicture = (label: string) => `${label} — no photograph yet`;

function LockedPlaceCard({ category, badge, index, ar, href, kind }: { category?: string; badge?: string; index: number; ar: boolean; href: string; kind: "dining" | "stay" }) {
  const mood = `/images/locked/${kind}-${(index % MOOD_IMAGES[kind]) + 1}.webp`;
  return (
    <Link
      href={href}
      className="lockedPlaceCard"
      aria-label={ar ? "اطلب خطتك لتعرف هذا المكان" : "Request your plan to see this place"}
    >
      <div className="lockedPlaceMedia">
        <Image src={mood} alt="" fill sizes="(max-width: 780px) 50vw, 260px" className="lockedPlaceBlur" />
        <span className="lockedPlaceLock" aria-hidden="true"><Lock size={15} /></span>
        {badge && <span className="placeBadge">{badge}</span>}
      </div>
      {category && <span className="placeCategory">{category}</span>}
      <span className="lockedPlaceName" aria-hidden="true" style={{ width: `${NAME_WIDTHS[index % NAME_WIDTHS.length]}%` }} />
      <span className="lockedPlaceHint">
        {ar ? "يجيك مع خطتك" : "Named in your plan"}
      </span>
    </Link>
  );
}

function hasPublicImage(src: string) {
  return existsSync(join(process.cwd(), "public", src));
}

export async function FlagshipCityGuidePage({
  country,
  city,
  guide,
  locale = "en",
}: {
  country: CountryGuide;
  city: CityGuide;
  guide: EditorialCityGuide;
  locale?: Locale;
}) {
  const ar = locale === "ar";
  const seo = citySeoArFor(country.slug, city.slug);
  const prefix = ar ? "/ar" : "";
  const isWorship = guide.tone === "worship";
  const planHref = `${prefix}/design-your-journey?country=${country.slug}&city=${city.slug}&source=flagship-guide`;
  const story = ar ? guide.storyAr : guide.storyEn;
  const cityName = ar ? city.nameAr : city.nameEn;
  // Rendered with the page, which already refreshes every few minutes for
  // the weather, so the badge comes down within minutes of the season ending.
  const season = activeSeasonFor(country.slug, city.slug);

  // See publicPreview: the cap is display-only. The full lists stay in the
  // flagship data and still ground the AI draft, so a plan can still match a
  // hotel to a stated budget or offer a step up a tier.
  const shownAttractions = publicPreview(guide.attractions);
  const shownDining = publicPreview(guide.dining);
  const shownStay = publicPreview(guide.stay);

  const hasDining = shownDining.length > 0;
  const hasStay = shownStay.length > 0;
  const hasSampleDay = guide.sampleDay.length > 0;
  const hasFaq = (guide.faq?.length ?? 0) > 0;
  const hasTips = (guide.travelTips?.length ?? 0) > 0;

  // Built from what is actually shown, so the pills cannot advertise a
  // category whose only place sits below the cut.
  const tagPills = Array.from(new Set(shownAttractions.map((place) => (ar ? place.categoryAr : place.categoryEn))));

  const navItems: JumpNavItem[] = [
    { id: "about", labelEn: "About", labelAr: "نبذة" },
    { id: "weather", labelEn: "Weather", labelAr: "الطقس" },
    { id: "places", labelEn: isWorship ? "Sites" : "Places", labelAr: isWorship ? "المعالم" : "أماكن" },
    ...(hasDining ? [{ id: "dining", labelEn: "Eat", labelAr: "الطعام" }] : []),
    ...(hasStay ? [{ id: "stay", labelEn: "Stay", labelAr: "الإقامة" }] : []),
    ...(hasSampleDay ? [{ id: "day", labelEn: "Sample day", labelAr: "يوم نموذجي" }] : []),
    ...(hasFaq ? [{ id: "faq", labelEn: "FAQ", labelAr: "الأسئلة" }] : []),
    ...(hasTips ? [{ id: "tips", labelEn: "Travel tips", labelAr: "نصائح السفر" }] : []),
    { id: "explore", labelEn: "Keep exploring", labelAr: "استكشف المزيد" },
  ];

  const faqItems: FaqItem[] = [
    ...(guide.faq ?? []),
    {
      questionEn: "Having trouble planning your journey?",
      questionAr: "تواجه صعوبة في تخطيط رحلتك؟",
      answerEn: "That's exactly what we're here for. Tell us your dates, who's travelling and what you're hoping for, and we'll shape a plan around it.",
      answerAr: "هذا بالضبط ما نحن هنا من أجله. أخبرنا بتواريخك ومن سيرافقك وما تتطلع إليه، وسنصمم خطة حول ذلك.",
      href: planHref,
    },
  ];

  const otherCities = (countryGuideBySlug("saudi-arabia")?.cities ?? []).filter((candidate) => candidate.slug !== city.slug);

  // Today's reading, fetched here rather than in the browser so the number is
  // in the HTML: no spinner, no layout jump, and it still shows with
  // JavaScript off. Returns null on any failure, and the panel below renders
  // exactly as it did before - a city page is worth reading without it.
  const live = await fetchLiveWeather(city.slug);

  return (
    <main className="innerPage flagshipCityPage">
      <Breadcrumb
        locale={locale}
        items={[
          { label: ar ? "الرئيسية" : "Home", href: `${prefix}/` },
          { label: ar ? "اكتشف السعودية" : "Discover Saudi Arabia", href: `${prefix}/discover-saudi-arabia` },
          { label: cityName },
        ]}
      />

      <section className="flagshipHero">
        {hasPublicImage(city.image) ? (
          <Image src={cityHeroImage(city.image)} alt={cityName} fill priority sizes="100vw" />
        ) : (
          <div className="flagshipHeroImageSlot" role="img" aria-label={cityName}><Camera aria-hidden="true" /></div>
        )}
        <div className="flagshipHeroShade" />
        <div className="container flagshipHeroCopy">
          <p className="kicker light">
            {isWorship
              ? (ar ? `دليل العمرة والزيارة · ${country.nameAr}` : `Umrah & visit guide · ${country.nameEn}`)
              : (ar ? `دليل موسّع · ${country.nameAr}` : `Flagship guide · ${country.nameEn}`)}
          </p>
          <h1>{cityName}</h1>
          <div className="cityHeroMeta">
            <span><MapPin /> {ar ? country.regionAr : country.region}</span>
            {season && !season.logo && <span className="seasonMeta"><i aria-hidden="true" /> {ar ? season.labelAr : season.labelEn}</span>}
          </div>
          {season?.logo && <div className="seasonMark onHero">
            <SeasonLogo season={season} ar={ar} />
            <SeasonCountdown endsAt={seasonEndsAt(season)} ar={ar} />
          </div>}
          {season && <p className="seasonLine">{ar ? season.lineAr : season.lineEn}</p>}
        </div>
      </section>

      <SectionJumpNav items={navItems} locale={locale} />

      <section className="container flagshipStory" id="about">
        <h2>{ar ? `نبذة عن ${cityName}` : `About ${cityName}`}</h2>
        {story.map((paragraph, index) => (
          <p key={index} className={index === 0 ? "flagshipStoryLead" : undefined}>{paragraph}</p>
        ))}
        {tagPills.length > 0 && (
          <div className="tagPills">
            {tagPills.map((tag) => <span key={tag} className="tagPill">{tag}</span>)}
          </div>
        )}
        <Link className="flagshipSoftCta" href={planHref}>
          {isWorship
            ? (ar ? "جاهز نرتب لك رحلة؟" : "Ready to start arranging your visit?")
            : (ar ? `حبيت ${cityName}؟ ودك تروح لها؟ خلينا نخطط لك رحلة متكاملة تشبه أحلامك.` : "Already know this is your trip? Start your plan")}
          <ArrowRight className={ar ? "directionArrow" : ""} size={15} />
        </Link>
      </section>

      {ar && seo ? <CitySeoBlock seo={seo} /> : null}

      <section className="container flagshipWeather" id="weather">
        <p className="kicker">{ar ? "الطقس والتوقيت" : "Weather & timing"}</p>
        <WeatherTransportTabs guide={guide} citySlug={city.slug} locale={locale} live={live} />
      </section>

      <section className="container flagshipPullQuote">
        <p>{ar ? guide.pullQuoteAr : guide.pullQuoteEn}</p>
      </section>

      <section className="container flagshipSection" id="places">
        <div className="flagshipSectionHeading">
          <p className="kicker">
            <Sparkles size={14} />{" "}
            {isWorship
              ? (ar ? "محور رحلتك" : "Where your journey centres")
              : (ar ? "أماكن تستحق الزيارة" : "Places worth going")}
          </p>
          <h2>
            {isWorship
              ? (ar ? "المعالم والتفاصيل العملية التي تهم زيارتك." : "The sites and practical details that matter for your visit.")
              : (ar ? "الأماكن التي تمنح هذه الوجهة طابعها المميز." : "The places that give this destination its character.")}
          </h2>
        </div>
        <div className="flagshipGrid placesGrid">
          {shownAttractions.map((place: FlagshipPlace, index: number) => (
            <article key={place.nameEn} className="placeCard">
              <div className="placeCardMedia">
                <ImageSlot label={ar ? place.nameAr : place.nameEn} src={place.image} index={index} />
                {(ar ? place.badgeAr : place.badgeEn) && (
                  <span className="placeBadge">{ar ? place.badgeAr : place.badgeEn}</span>
                )}
              </div>
              <span className="placeCategory">{ar ? place.categoryAr : place.categoryEn}</span>
              <h3>{ar ? place.nameAr : place.nameEn}</h3>
              <p>{ar ? place.descriptionAr : place.descriptionEn}</p>
            </article>
          ))}
        </div>
      </section>

      {hasDining && (
        <section className="container flagshipSection" id="dining">
          <div className="flagshipSectionHeading">
            <p className="kicker"><UtensilsCrossed size={14} /> {ar ? "أين تأكل" : "Where to eat"}</p>
            <h2>{ar ? "مشهد طعام يستحق ليلة إضافية." : "A dining scene worth staying an extra night for."}</h2>
          </div>
          <div className="flagshipGrid diningGrid">
            {shownDining.map((place: FlagshipDining, i: number) => (
              <LockedPlaceCard
                kind="dining"
                key={place.nameEn}
                category={ar ? place.cuisineAr : place.cuisineEn}
                index={i}
                ar={ar}
                href={planHref}
              />
            ))}
          </div>
          <Link href={planHref} className="lockedNote">
            <Lock size={14} aria-hidden="true" />
            <span>
              {ar
                ? `أماكننا المختارة في ${cityName} تجيك مع خطتك. بس علّمنا برحلتك وتواريخها، وراح نرسلها لك بالأسماء والأسعار وأوقات الحجز.`
                : `The places we would actually send you to in ${cityName} come with your own plan. Tell us your dates and who is travelling, and they arrive named, priced and with when to book each one.`}
            </span>
            <ArrowRight size={15} aria-hidden="true" className="directionArrow" />
          </Link>
        </section>
      )}

      {hasStay && (
        <section className="container flagshipSection" id="stay">
          <div className="flagshipSectionHeading">
            <p className="kicker">
              <BedDouble size={14} />{" "}
              {isWorship ? (ar ? "أين تقيم بالقرب من الحرم" : "Staying near the Haram") : (ar ? "أين تقيم" : "Where to stay")}
            </p>
            <h2>
              {isWorship
                ? (ar ? "إقامة تمنحك الراحة والقرب في آنٍ واحد." : "A stay that balances comfort with proximity.")
                : (ar ? "إقامات تليق ببداية الرحلة." : "A base worthy of where you're starting from.")}
            </h2>
          </div>
          <div className="flagshipGrid stayGrid">
            {shownStay.map((place: FlagshipStay, i: number) => (
              <LockedPlaceCard
                kind="stay"
                key={place.nameEn}
                badge={place.tier ? (place.tier === "luxury" ? (ar ? "فاخر" : "Luxury") : (ar ? "اقتصادي" : "Budget-friendly")) : undefined}
                index={i}
                ar={ar}
                href={planHref}
              />
            ))}
          </div>
          <Link href={planHref} className="lockedNote">
            <Lock size={14} aria-hidden="true" />
            <span>
              {ar
                ? `أماكننا المختارة في ${cityName} تجيك مع خطتك. بس علّمنا برحلتك وتواريخها، وراح نرسلها لك بالأسماء والأسعار وأوقات الحجز.`
                : `The places we would actually send you to in ${cityName} come with your own plan. Tell us your dates and who is travelling, and they arrive named, priced and with when to book each one.`}
            </span>
            <ArrowRight size={15} aria-hidden="true" className="directionArrow" />
          </Link>
        </section>
      )}

      {hasSampleDay && (
        <section className="container flagshipSampleDay" id="day">
          <p className="kicker light">{ar ? `تخيل يومًا في ${cityName}` : `Picture a day in ${cityName}`}</p>
          <div className="sampleDayTimeline">
            {guide.sampleDay.map((beat) => (
              <div key={beat.timeEn} className="sampleDayBeat">
                <span className="sampleDayTime">{ar ? beat.timeAr : beat.timeEn}</span>
                <strong>{ar ? beat.placeAr : beat.placeEn}</strong>
                <p>{ar ? beat.descriptionAr : beat.descriptionEn}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {hasFaq && (
        <section className="container flagshipSection" id="faq">
          <div className="flagshipSectionHeading">
            <p className="kicker"><HelpCircle size={14} /> {ar ? "الأسئلة الشائعة" : "Frequently asked"}</p>
            <h2>{ar ? `أسئلة يطرحها المسافرون إلى ${cityName}.` : `Questions travellers ask about ${cityName}.`}</h2>
          </div>
          <FaqAccordion items={faqItems} locale={locale} />
        </section>
      )}

      {hasTips && (
        <section className="container flagshipSection" id="tips">
          <div className="flagshipSectionHeading">
            <p className="kicker"><Lightbulb size={14} /> {ar ? "نصائح للسفر" : "Travel tips"}</p>
            <h2>{ar ? "تفاصيل عملية صغيرة تساعد رحلتك." : "Small practical details that help your trip."}</h2>
          </div>
          <ul className="tipsList">
            {guide.travelTips?.map((tip, index) => <li key={index}>{ar ? tip.ar : tip.en}</li>)}
          </ul>
        </section>
      )}

      <section className="container cityPlanCta">
        <div>
          <p className="kicker light">
            {isWorship ? (ar ? "جاهز لتبدأ الترتيبات؟" : "Ready to begin arrangements?") : (ar ? "جاهز لتجعلها رحلتك؟" : "Ready to make it yours?")}
          </p>
          <h2>
            {isWorship
              ? (ar ? <>لنرتّب رحلتك<br /><em>إلى {cityName}.</em></> : <>Let&rsquo;s arrange your journey<br /><em>to {cityName}.</em></>)
              : (ar ? <>خلنا نكتب خطتك<br /><em>في {cityName}.</em></> : <>Let&rsquo;s shape your dream<br /><em>in {cityName}.</em></>)}
          </h2>
          <p>
            {isWorship
              ? (ar ? `سنبدأ بتحديد ${country.nameAr} و${cityName}، ثم نساعدك في التفاصيل العملية مثل الإقامة والتنقل وتوقيت الزيارة.` : `We'll begin with ${country.nameEn} and ${cityName} already selected, then help with the practical details, accommodation, transport and timing.`)
              : (ar ? `سنبدأ خطتك مع تحديد ${country.nameAr} و${cityName} تلقائيًا، ثم تكمل أنت التفضيلات التي تجعلها خاصة بك.` : `We'll begin with ${country.nameEn} and ${cityName} already selected, then you can add the preferences that make the journey personal.`)}
          </p>
        </div>
        <Link className="button gold cityPlanButton" href={planHref}>
          {isWorship ? (ar ? "ابدأ ترتيب رحلتي" : "Start arranging my visit") : (ar ? "ابدأ خطة أحلامي" : "Start my dream plan")} <ArrowRight className={ar ? "directionArrow" : ""} size={18} />
        </Link>
      </section>

      {otherCities.length > 0 && (
        <section className="container flagshipSection" id="explore">
          <div className="flagshipSectionHeading">
            <p className="kicker"><MapPin size={14} /> {ar ? "استكشف المزيد" : "Keep exploring"}</p>
            <h2>{ar ? "استكشف بقية المملكة العربية السعودية." : "Keep exploring Saudi Arabia."}</h2>
          </div>
          <KeepExploringCarousel cities={otherCities} locale={locale} />
        </section>
      )}
    </main>
  );
}

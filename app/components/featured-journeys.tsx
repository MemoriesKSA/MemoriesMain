import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { destinations } from "../data";
import { destinationsAr } from "../ar/data";
import { legacyDestinationRoutes } from "../destination-guide-data";
import { activeSeasonFor } from "../seasons-data";
import { isPlannableCountry } from "./planner-data";
import { SeasonLogoOnImage } from "./home-season-notice";

// Every card here leads to a plan (3 Dec 2026): Paris and Japan, which we do not plan yet,
// gave way to Istanbul and Thailand, which we do.
const featured = ["alula", "riyadh", "jeddah-red-sea", "istanbul", "london", "thailand"];
const highlights = {
  en: {
    alula: ["Saudi Arabia", "Walk through 200,000 years of human history", "Don’t miss the winter events among sandstone monuments, quiet desert trails and starlit nights: an experience like nowhere else."],
    riyadh: ["Saudi Arabia", "Feel the energy of a capital shaping the future", "From Diriyah’s heritage to exceptional dining and desert horizons, Riyadh rewards every kind of curiosity."],
    "jeddah-red-sea": ["Saudi Arabia", "Meet the Red Sea through history and colour", "Explore Al-Balad’s coral-stone lanes, then slow down beside clear water and an extraordinary living reef."],
    istanbul: ["Istanbul", "Two continents, one city that never runs out", "Mosques and bazaars by day, Bosphorus evenings and food streets the whole family enjoys, paced around the way you travel."],
    london: ["United Kingdom", "A world of culture in one endlessly changing city", "Theatre, football, museums, shopping and characterful neighbourhoods come together in a stay made entirely yours."],
    thailand: ["Bangkok", "City energy, then island calm", "Bangkok’s palaces and night markets, then beaches and turquoise water, with halal food and quiet days planned in."],
  },
  ar: {
    alula: ["المملكة العربية السعودية", "سر بين مئتي ألف عام من التاريخ الإنساني", "لا تفوت فعاليات الشتاء بين المعالم الصخرية ومسارات الصحراء الهادئة وليالي النجوم تجربة لا تشبه أي مكان آخر."],
    riyadh: ["المملكة العربية السعودية", "عش طاقة عاصمة تصنع المستقبل", "من تراث الدرعية إلى المطاعم الاستثنائية وآفاق الصحراء، تكافئ الرياض كل فضول."],
    "jeddah-red-sea": ["المملكة العربية السعودية", "اكتشف البحر الأحمر عبر التاريخ والألوان", "تجوّل في مباني البلد المرجانية ثم استرخِ بجوار المياه الصافية والشعاب الحية المدهشة."],
    istanbul: ["إسطنبول", "قارتان ومدينة لا تنفد حكاياتها", "مساجد وأسواق في النهار، وأمسيات على البوسفور وشوارع طعام تستمتع بها العائلة كلها، بإيقاع يناسب رحلتك."],
    london: ["المملكة المتحدة", "عالم من الثقافة في مدينة تتجدد باستمرار", "المسرح وكرة القدم والمتاحف والتسوق والأحياء المميزة تجتمع في إقامة خاصة بك."],
    thailand: ["بانكوك", "طاقة المدينة ثم هدوء الجزر", "قصور بانكوك وأسواقها الليلية، ثم الشواطئ والمياه الفيروزية، مع الطعام الحلال والأيام الهادئة في الحسبان."],
  },
} as const;

export function FeaturedJourneys({ locale = "en" }: { locale?: "en" | "ar" }) {
  const ar = locale === "ar";
  const data = ar ? destinationsAr : destinations;
  const prefix = ar ? "/ar" : "";
  return <section className="featuredJourneys" id="destinations">
    <div className="container featuredIntro"><div><p className="kicker">{ar ? "وجهات استثنائية" : "Six unforgettable starting points"}</p><h2>{ar ? <>ليس مجرد مكان.<br /><em>بل فصل جديد.</em></> : <>Not just somewhere to go.<br /><em>Somewhere to feel.</em></>}</h2></div><p>{ar ? "اختر وجهة تلهمك، وسنحوّل أفضل ما فيها إلى رحلة تعكس اهتماماتك وتكرارك المفضل للأنشطة وميزانيتك." : "Choose a place that moves you. We’ll turn its best experiences into a journey shaped around your interests, preferred rhythm and complete budget."}</p></div>
    <div className="featuredJourneyList">{featured.map((slug, index) => { const item = data.find((destination) => destination.slug === slug)!; const content = highlights[locale][slug as keyof typeof highlights.en]; const route = legacyDestinationRoutes[slug]; const guideHref = `${prefix}/destinations/${route.country}/${route.city}`; const planHref = `${prefix}/design-your-journey?country=${route.country}&city=${route.city}&source=city-guide`; const plannable = isPlannableCountry(route.country); return <article className="featuredJourney" key={slug}><div className="featuredJourneyImage"><Image src={item.image} alt={item.name} fill sizes="(max-width: 800px) 100vw, 58vw" priority={index < 2} /><SeasonLogoOnImage ar={ar} country={route.country} city={route.city} builtOn={!!activeSeasonFor(route.country, route.city)?.logo} /><span className="featuredNumber">0{index + 1}</span></div><div className="featuredJourneyCopy"><span className="featuredLocation"><MapPin aria-hidden="true" />{content[0]}</span><h3>{item.name}</h3><strong>{content[1]}</strong><p>{content[2]}</p>{/* A place we do not plan yet (Paris, Japan) gets no form button: its own page says so (Habib, 2 Dec). */}<div>{plannable ? <><Link className="button gold" href={planHref}>{ar ? "ابدأ هذه الرحلة" : "Start this journey"} <ArrowRight className="directionArrow" size={16} /></Link><Link className="textLink" href={guideHref}>{ar ? "اكتشف التفاصيل" : "Discover more"} <ArrowRight className="directionArrow" size={15} /></Link></> : <><Link className="button gold" href={guideHref}>{ar ? `اكتشف ${item.name}` : `Discover ${item.name}`} <ArrowRight className="directionArrow" size={16} /></Link><span className="featuredSoon">{ar ? "نشتغل عليها" : "We’re working on it"}</span></>}</div></div></article>; })}</div>
    <div className="container featuredMore"><p>{ar ? "هذه مجرد البداية. استكشف مجموعتنا الكاملة من الوجهات داخل السعودية وحول العالم." : "This is only the beginning. Explore our complete gallery of places across Saudi Arabia and the world."}</p><Link className="button dark" href={`${prefix}/destinations`}>{ar ? "شاهد جميع الوجهات" : "View all destinations"} <ArrowRight className="directionArrow" size={17} /></Link></div>
  </section>;
}

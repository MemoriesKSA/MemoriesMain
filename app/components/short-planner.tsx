"use client";

import { type CSSProperties, FormEvent, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { Check, CheckCircle2, ChevronLeft, MapPin, Search } from "lucide-react";
import { ElasticSelect } from "./form-controls";
import { JourneyPlanner } from "./journey-planner";
import { plannableCountries, travelCountries } from "./planner-data";
import { NIGHT_RATE, PLANS_FREE } from "../journey/pricing";
import { STANDARD_WINDOW_HOURS } from "../follow/release";
import { firstVisitFields } from "./first-visit";

// The request form for people who arrive from an ad, and only for them.
//
// 5 Oct 2026: four days of ads sent 487 people to the full five-step form and
// nobody sent it. Of the Saudi visitors who saw it, a third began, half of
// those left at "who and when" (exact dates are required there) and most of
// the rest at the budget. Somebody who tapped an ad in a reel has not decided
// their dates or their budget yet. So this asks only what a plan cannot be
// started without: where, roughly when, who, and where to send it. Everything
// else is sent as our own default and the writer is told so, in the note
// below, so the plan says what was assumed instead of presenting a guess as
// the customer's choice.
//
// The full form stays one tap away, and anything this form cannot ask
// properly (Makkah's eligibility question, a city we do not list) hands over
// to it with the destination already filled in.

type Quick = { city: string; country: string; en: string; ar: string };

// Every one of these is a city the drafting pipeline can ground today, so a
// tap here can never produce a request we cannot write.
const quickDestinations: Quick[] = [
  { city: "riyadh", country: "saudi-arabia", en: "Riyadh", ar: "الرياض" },
  { city: "jeddah", country: "saudi-arabia", en: "Jeddah", ar: "جدة" },
  { city: "alula", country: "saudi-arabia", en: "AlUla", ar: "العلا" },
  { city: "madinah", country: "saudi-arabia", en: "Madinah", ar: "المدينة" },
  { city: "istanbul", country: "turkey", en: "Istanbul", ar: "اسطنبول" },
  { city: "tbilisi", country: "georgia", en: "Tbilisi", ar: "تبليسي" },
  { city: "bangkok", country: "thailand", en: "Bangkok", ar: "بانكوك" },
  { city: "kuala-lumpur", country: "malaysia", en: "Kuala Lumpur", ar: "كوالالمبور" },
  { city: "london", country: "united-kingdom", en: "London", ar: "لندن" },
];

// The six places shown as photo tiles on the first question. The rest of the
// list above (and every other plannable city) is one tap away under
// "Somewhere else", and still counts as a quick pick when a link chooses it.
const FEATURED = ["jeddah", "alula", "riyadh", "istanbul", "madinah", "tbilisi"];

const partyTypes = [
  { value: "solo", en: "Just me", ar: "لحالي", people: 1 },
  { value: "couple", en: "Couple", ar: "زوجين", people: 2 },
  { value: "family", en: "Family", ar: "عائلة", people: 4 },
  { value: "friends", en: "Friends", ar: "أصدقاء", people: 4 },
] as const;

const monthNames = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};

// Five days, Thursday to Monday: the Saudi weekend with a day either side.
// Nobody chose it, which is why the writer is told it is a placeholder.
const PLACEHOLDER_NIGHTS = 4;

function t(ar: boolean, en: string, arabic: string) { return ar ? arabic : en; }

function PartyIcon({ kind }: { kind: string }) {
  const paths: Record<string, string> = {
    solo: "M12 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M5 20c1-4 4-6 7-6s6 2 7 6",
    couple: "M8.5 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6M15.5 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 20c.8-3.6 3-5.5 5.5-5.5S13 16.4 14 20M10 20c.8-3.6 3-5.5 5.5-5.5S20.2 16.4 21 20",
    family: "M7.5 9.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2M16.5 9.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2M12 15a2 2 0 1 0 0-4 2 2 0 0 0 0 4M2.5 19c.6-3.4 2.6-5.4 5-5.4M21.5 19c-.6-3.4-2.6-5.4-5-5.4M8.5 21c.5-2.4 1.8-3.8 3.5-3.8s3 1.4 3.5 3.8",
    friends: "M6 11.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8M12 10.1a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2M18 11.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8M2 19c.5-3 2-4.6 4-4.6M22 19c-.5-3-2-4.6-4-4.6M7.5 20c.6-3.6 2.4-5.6 4.5-5.6s3.9 2 4.5 5.6",
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}

function isoDate(date: Date) {
  // Local parts on purpose: toISOString is UTC and would name yesterday for
  // anyone east of Greenwich in the small hours.
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function thursdayOnOrAfter(date: Date) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + ((4 - next.getDay() + 7) % 7));
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/** The four months offered. This month only while enough of it is left to travel in. */
function monthChoices(now: Date) {
  const first = now.getDate() <= 20 ? 0 : 1;
  return Array.from({ length: 4 }, (_, index) => {
    const month = new Date(now.getFullYear(), now.getMonth() + first + index, 1);
    return { key: `${month.getFullYear()}-${month.getMonth()}`, year: month.getFullYear(), month: month.getMonth() };
  });
}

/** Placeholder dates for "November" or "not sure yet": a mid-month long weekend, never sooner than a week away. */
function placeholderDates(when: string, now: Date) {
  const soonest = addDays(now, 7);
  let start: Date;
  if (when === "unsure") {
    start = thursdayOnOrAfter(addDays(now, 35));
  } else {
    const [year, month] = when.split("-").map(Number);
    start = thursdayOnOrAfter(new Date(year, month, 12));
    if (start < soonest) start = thursdayOnOrAfter(soonest);
  }
  return { fromDate: isoDate(start), toDate: isoDate(addDays(start, PLACEHOLDER_NIGHTS)) };
}

/**
 * A Saudi mobile however it was typed (05…, 5…, +9665…, Arabic digits), or
 * any other number given with its country code. Null when it is neither,
 * because a number we cannot message is a plan nobody receives.
 */
function parsePhone(raw: string): { phoneCode: string; phone: string } | null {
  const ascii = raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const international = /^\s*(\+|00)/.test(ascii);
  const digits = ascii.replace(/\D/g, "").replace(/^00/, "");
  // "+966 05…" is typed often enough that the stray zero is forgiven.
  const saudi = digits.match(/^(?:966)?0?(5\d{8})$/);
  if (saudi) return { phoneCode: "+966", phone: saudi[1] };
  return international && digits.length >= 8 && digits.length <= 15 ? { phoneCode: "+", phone: digits } : null;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ShortPlanner({ locale = "en", source = "", today, initialCountry, initialCity }: { locale?: "en" | "ar"; source?: string; today: string; initialCountry?: string; initialCity?: string }) {
  const ar = locale === "ar";
  const [full, setFull] = useState(false);
  // Somebody who tapped "one like it" under an example plan arrives with that
  // plan's place already chosen. Only one of the buttons below can be chosen
  // this way: anything else in the address is ignored, not trusted.
  const [startAt] = useState(() => quickDestinations.find((item) => item.city === initialCity && item.country === initialCountry));
  // Since 2 Dec everyone gets this form, so a country page's "Tell us" link
  // (?country=turkey, maybe with a city) arrives here too: keep that country
  // chosen under "Somewhere else", and the city only if it is one of its own.
  const [startElsewhere] = useState(() => {
    if (startAt) return null;
    const found = plannableCountries.find((item) => item.value === initialCountry);
    if (!found) return null;
    return { country: found.value, city: found.cities.some((item) => item.value === initialCity) ? initialCity ?? "" : "" };
  });
  // A link naming a place we do not plan yet (the home page's Paris card did,
  // Habib 2 Dec) used to land on "Where to?" with no word about it. Say so.
  const [notYet] = useState(() => {
    if (startAt || startElsewhere || !initialCountry) return null;
    const land = travelCountries.find((item) => item.value === initialCountry);
    if (!land) return null;
    const town = land.cities.find((item) => item.value === initialCity);
    return { en: town?.en ?? land.en, ar: town?.ar ?? land.ar };
  });
  const [country, setCountry] = useState(startAt?.country ?? startElsewhere?.country ?? "");
  const [city, setCity] = useState(startAt?.city ?? startElsewhere?.city ?? "");
  const [elsewhere, setElsewhere] = useState(Boolean(startElsewhere));
  const [when, setWhen] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [party, setParty] = useState("");
  const [people, setPeople] = useState(2);
  const [peopleTouched, setPeopleTouched] = useState(false);
  // Email is required on every request (Habib 13 Nov: "we need to make sure
  // email is a manadatory option"): the plan goes out by email on its own.
  // A WhatsApp number is optional, for people who also want it there.
  const [contact, setContact] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [problem, setProblem] = useState<"" | "where" | "when" | "who" | "contact" | "send">("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [reference, setReference] = useState("");
  // The month buttons come from the date the page was served on (Riyadh
  // time, passed in), not from the phone's clock, so the server and the
  // browser always draw the same four and nothing shifts after loading.
  const [months] = useState(() => monthChoices(new Date(`${today}T12:00:00`)));
  const submissionId = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  // Opening the full form swaps it in where the short one was, and the reader
  // is usually far down by then (they tapped it under the place buttons). Take
  // them to its first question rather than leaving them to scroll back up
  // (Habib, 2 Dec 2026).
  const fullRef = useRef<HTMLDivElement>(null);

  // One question per screen (Habib, 2 Dec 2026: the all-at-once version
  // "looks like an absolute mess"; he left the layout to us, on how people
  // behave, and people arriving from a reel tap through one thing at a time).
  // Somebody whose place came with the link starts at "when".
  const [step, setStep] = useState(() => (startAt || startElsewhere?.city ? 1 : 0));
  const stepHead = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const stepMoved = useRef(false);
  const advance = useRef<number | undefined>(undefined);
  // Which way the next question slides in, and the moment between a tap and
  // the move, when the other choices fall back and the chosen one fills.
  const [back, setBack] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => () => window.clearTimeout(advance.current), []);
  // After a move, bring the card's top back into view if the reader had
  // scrolled past it, then put focus on the new question (on the email box
  // for the last one, so the keyboard is already up).
  useEffect(() => {
    if (!stepMoved.current) return;
    const card = formRef.current;
    if (card) {
      const top = card.getBoundingClientRect().top;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (top < 0 || top > window.innerHeight * 0.45) card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    if (step === 3) emailRef.current?.focus({ preventScroll: true });
    else stepHead.current?.focus({ preventScroll: true });
  }, [step]);

  // Counted like the full form's steps, with an "s_" in front so the two
  // forms can be told apart: the counter carries a step and a source only.
  const marked = useRef(new Set<string>());
  function mark(step: string) {
    if (marked.current.has(step)) return;
    marked.current.add(step);
    track("plan_form", { step: `s_${step}`, source: !source ? "none" : /^[a-z0-9-]{1,40}$/i.test(source) ? source : "other" });
  }

  useEffect(() => {
    submissionId.current = crypto.randomUUID();
    const form = formRef.current;
    if (!form || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      mark("seen");
      observer.disconnect();
    }, { threshold: 0.2 });
    observer.observe(form);
    return () => observer.disconnect();
    // Once per mount: `mark` only reads refs and the source tag, which never change.
  }, []);

  // The confirmation is far shorter than the form it replaces, so without
  // this the visitor is left looking at whatever slid up underneath it.
  useEffect(() => {
    if (status !== "sent") return;
    const frame = requestAnimationFrame(() => doneRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [status]);

  function openFullForm() {
    mark("full");
    setFull(true);
  }

  useEffect(() => {
    if (!full) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => fullRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  }, [full]);

  if (full) return <div ref={fullRef} style={{ scrollMarginTop: 16 }}><JourneyPlanner locale={locale} initialPath={country === "saudi-arabia" ? "saudi" : "journey"} initialCountry={country} initialCity={city} source={source} /></div>;

  const selectedCountry = plannableCountries.find((item) => item.value === country);
  const cityLabel = quickDestinations.find((item) => item.city === city && item.country === country)?.[ar ? "ar" : "en"]
    ?? selectedCountry?.cities.find((item) => item.value === city)?.[ar ? "ar" : "en"] ?? "";
  const hours = `${STANDARD_WINDOW_HOURS.min} ${t(ar, "to", "إلى")} ${STANDARD_WINDOW_HOURS.max}`;

  // A short pause before moving on, so the tap visibly lands first.
  function go(next: number, later = false) {
    window.clearTimeout(advance.current);
    const backwards = next < step;
    const move = () => { stepMoved.current = true; setLeaving(false); setBack(backwards); setStep(next); };
    if (later) { setLeaving(true); advance.current = window.setTimeout(move, 320); }
    else move();
  }

  // The fill of a chosen tile spreads from where the finger landed.
  function spot(event: ReactPointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${Math.round(event.clientX - box.left)}px`);
    event.currentTarget.style.setProperty("--y", `${Math.round(event.clientY - box.top)}px`);
  }
  const order = (index: number) => ({ "--i": index }) as CSSProperties;

  function pickQuick(item: Quick) {
    mark("where");
    setElsewhere(false); setCountry(item.country); setCity(item.city);
    if (problem === "where") setProblem("");
    go(1, true);
  }

  function pickWhen(key: string) {
    mark("when");
    setWhen(key);
    if (problem === "when") setProblem("");
    go(2, true);
  }

  function datesNext() {
    const today = isoDate(new Date());
    if (!fromDate || !toDate || toDate < fromDate || fromDate < today) { setProblem("when"); return; }
    setProblem("");
    go(2);
  }

  function pickCity(slug: string) {
    setCity(slug);
    // Makkah needs the eligibility question and an unlisted city needs its
    // name typed in; the full form asks both, so it takes over from here.
    if (slug === "makkah" || slug.startsWith("other-")) openFullForm();
    else if (slug) { if (problem === "where") setProblem(""); go(1, true); }
  }

  function pickParty(value: string, usual: number) {
    mark("who");
    setParty(value);
    // Just me and a couple need no count, so they move straight on.
    const settled = value === "solo" || value === "couple";
    if (!peopleTouched || settled) setPeople(usual);
    if (problem === "who") setProblem("");
    if (settled) go(3, true);
  }

  function fail(which: "where" | "when" | "who" | "contact") {
    mark(`blocked_${which}`);
    setProblem(which);
    const at = { where: 0, when: 1, who: 2, contact: 3 }[which];
    if (at !== step) go(at);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const honeypot = String(new FormData(event.currentTarget).get("website") ?? "");
    if (!country || !city) return fail("where");
    const today = isoDate(new Date());
    if (!when || (when === "exact" && (!fromDate || !toDate || toDate < fromDate || fromDate < today))) return fail("when");
    if (!party) return fail("who");
    const email = contact.trim().toLowerCase();
    const phone = whatsapp.trim() ? parsePhone(whatsapp) : null;
    if (!emailPattern.test(email) || (whatsapp.trim() && !phone)) {
      // Why the send was refused, so the counts can tell a missing email from a
      // mistyped one or a WhatsApp number we could not read (2 Dec: 10 of 20
      // senders were sent back here once and nobody could say why).
      mark(!email ? "contact_noemail" : !emailPattern.test(email) ? "contact_bademail" : "contact_badphone");
      return fail("contact");
    }

    const dates = when === "exact" ? { fromDate, toDate } : placeholderDates(when, new Date());
    const [year, month] = when.split("-").map(Number);
    const whenSaid = when === "exact" ? "exact dates, which are theirs"
      : when === "unsure" ? "that they have not decided when"
      : `"${monthNames.en[month]} ${year}" and no exact dates`;
    // Read by the drafting pass as the package note. In English because that
    // pass works in English, and labelled as ours so it is never mistaken for
    // the traveller's own words.
    const packageNotes = [
      "INTERNAL NOTE FROM MEMORIES, not written by the traveller.",
      `This is a SHORT REQUEST from the three-question form shown to ad visitors. The traveller told us only: the destination, roughly when (${whenSaid}), who is travelling, and how to reach them.`,
      `Everything else in this request is our default and not their choice: ${when === "exact" ? "" : `the dates (a placeholder ${PLACEHOLDER_NIGHTS + 1}-day window), `}the hotel, the transport, what the plan includes, and the open budget.`,
      "They were not asked for a name or a departure city, so do not address them by name and do not price flights.",
      "Write a typical mid-range plan for this party and say plainly near the top what was assumed (dates and trip length, hotel level, budget, flights left out), so they can tell us what to change.",
    ].join(" ");

    mark("submit");
    setProblem(""); setStatus("sending");
    try {
      const response = await fetch("/api/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: submissionId.current, locale, website: honeypot, source, ...firstVisitFields(),
          journeyType: country === "saudi-arabia" ? "saudi" : "journey", country, city,
          // "family" means a family holiday on the journey path but "visiting
          // family" on the Saudi one, so the Saudi path stays on leisure.
          purpose: party === "family" && country !== "saudi-arabia" ? "family" : "leisure",
          travellers: party, travellerCount: String(people), ...dates,
          transport: ["airport", "public"], stays: ["hotel"], stayRating: "flexible", flightTiming: "flexible",
          planIncludes: party === "family" ? ["attractions", "restaurants", "experiences", "family"] : ["attractions", "restaurants", "experiences"],
          packageNotes, currency: "SAR", budgetMode: "open", budget: "",
          delivery: phone ? ["email", "whatsapp"] : ["email"], name: t(ar, "there", "ضيفنا الكريم"), email, phoneCode: phone?.phoneCode ?? "", phone: phone?.phone ?? "",
          planLanguages: "both", priority: "no",
          // The line under the button says that sending is agreeing, and the
          // privacy notice says the same of every request.
          privacyAccepted: "yes",
        }),
      });
      const result = await response.json() as { error?: string; reference?: string };
      if (!response.ok) throw new Error(result.error || "Request failed");
      mark("sent");
      setReference(result.reference ?? "");
      setStatus("sent");
    } catch {
      mark("send_failed");
      submissionId.current = crypto.randomUUID();
      setStatus("idle");
      setProblem("send");
    }
  }

  if (status === "sent") return <div className="shortPlannerWrap"><div ref={doneRef} className="shortPlanner shortPlannerDone" role="status" aria-live="assertive">
    <span className="successIcon"><CheckCircle2 /></span>
    <strong>{t(ar, "We have your request.", "وصلنا طلبك.")}</strong>
    <p>{t(ar, `Your ${cityLabel} plan is being written now. It will reach your inbox within ${hours} hours, and a confirmation is on its way to you now.`, `خطة ${cityLabel} تنكتب الآن. توصل إيميلك خلال ${hours} ساعات، ووصلك الآن إيميل تأكيد.`)}</p>
    {reference ? <small>{t(ar, "Request number", "رقم الطلب")}: <bdi>{reference}</bdi></small> : null}
  </div></div>;

  const problemText = problem === "where" ? t(ar, "Choose where you want to go.", "اختر وين ودك تروح.")
    : problem === "when" ? (when === "exact" ? t(ar, "Choose both dates, starting from today or later.", "اختر التاريخين، من اليوم وطالع.") : t(ar, "Choose roughly when.", "اختر متى تقريبًا."))
    : problem === "who" ? t(ar, "Choose who is travelling.", "اختر مين مسافر.")
    : problem === "contact" ? (!emailPattern.test(contact.trim()) ? t(ar, "Write an email address we can send the plan to.", "اكتب إيميل نقدر نرسل عليه الخطة.") : t(ar, "Check the WhatsApp number, like 05X XXX XXXX, or leave it empty.", "تأكد من رقم الواتساب، مثل 05X XXX XXXX، أو خلّه فاضي."))
    : problem === "send" ? t(ar, "We couldn't send your request yet. Please try again in a moment.", "ما قدرنا نرسل طلبك الآن. جرّب مرة ثانية بعد شوي.")
    : "";
  const featured = FEATURED.map((slug) => quickDestinations.find((item) => item.city === slug)).filter((item): item is Quick => Boolean(item));
  const landName = (value: string) => { const found = plannableCountries.find((item) => item.value === value); return found ? (ar ? found.ar : found.en) : ""; };
  const whenLabel = when === "unsure" ? t(ar, "dates open", "الوقت مو محدد") : when === "exact" ? t(ar, "your dates", "تواريخك")
    : when ? monthNames[ar ? "ar" : "en"][Number(when.split("-")[1])] : "";
  const whoLabel = party === "solo" ? t(ar, "just you", "لحالك") : party === "couple" ? t(ar, "a couple", "زوجين")
    : party === "family" ? t(ar, `a family of ${people}`, `عائلة من ${people}`) : party === "friends" ? t(ar, `${people} friends`, `${people} من الأصدقاء`) : "";
  const questions = [t(ar, "Where to?", "وين ودك تروح؟"), t(ar, "When, roughly?", "متى تقريبًا؟"), t(ar, "Who's coming?", "مين مسافر؟"), t(ar, "Where to send it?", "وين نرسلها لك؟")];
  const hints = [t(ar, "Tap a place to go on.", "اختر مكان ونكمل."), t(ar, "Roughly is fine. Tap one to go on.", "التقريب يكفي. اختر وحدة ونكمل."), t(ar, "We plan the days around who's coming.", "نرتب الأيام على حسب مين مسافر."), ""];
  const next = (onClick: () => void) => <button type="button" className="stepNext" onClick={onClick}>{t(ar, "Next", "التالي")}</button>;

  return <div className="shortPlannerWrap">
    <form ref={formRef} className="shortPlanner stepped" onSubmit={submit} noValidate>
      <input className="srOnly" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
      <div className="stepTop">
        {step > 0 ? <button type="button" className="stepBack" onClick={() => go(step - 1)}><ChevronLeft aria-hidden="true" />{t(ar, "Back", "رجوع")}</button> : <span />}
        <span>{t(ar, `Question ${step + 1} of 4`, `السؤال ${step + 1} من 4`)}</span>
      </div>
      <div className="stepBar" aria-hidden="true">{[0, 1, 2, 3].map((index) => <i key={index} className={index <= step ? "on" : ""} />)}</div>
      {/* The chosen place stays in view after question 1 (Habib, 2 Dec: London's "Start this
          journey" opened on question 2 with nothing saying London, and the only place named on
          the screen was the Jeddah sample, so it looked like Jeddah had been picked). */}
      {step > 0 && country ? <button type="button" className="stepWhere" onClick={() => go(0)}>
        <MapPin aria-hidden="true" />
        <b>{cityLabel ? t(ar, `${cityLabel}, ${landName(country)}`, `${cityLabel}، ${landName(country)}`) : landName(country)}</b>
        <span>{t(ar, "Change", "تغيير")}</span>
      </button> : null}

      <div className={`stepBody${back ? " back" : ""}${leaving ? " leaving" : ""}`} key={step} role="group" aria-labelledby="short-step-q" data-q={["where", "when", "who", "contact"][step]}>
        <h2 id="short-step-q" ref={stepHead} tabIndex={-1} className="stepQ">{questions[step]}</h2>
        {hints[step] ? <p className="stepHint">{hints[step]}</p> : null}
        {step === 0 && notYet && !country ? <p className="stepNotYet">{t(ar, `We don't plan trips to ${notYet.en} yet. Pick a place below and we'll write your plan.`, `لسه ما نخطط رحلات إلى ${notYet.ar}. اختر مكان من تحت ونكتب لك خطتك.`)}</p> : null}

        {step === 0 ? <>
          <div className="stepPlaces">
            {featured.map((item, index) => {
              const on = !elsewhere && city === item.city && country === item.country;
              return <button type="button" key={item.city} className={`stepPlace${on ? " on" : ""}`} style={order(index)} aria-pressed={on} onClick={() => pickQuick(item)}>
                <img src={`/images/thumbs/tile-${item.city}.webp`} alt="" width={360} height={300} decoding="async" />
                <span><b>{ar ? item.ar : item.en}</b><small>{landName(item.country)}</small></span>
                {on ? <i className="stepTick"><Check aria-hidden="true" /></i> : null}
              </button>;
            })}
          </div>
          <button type="button" className={`stepMore${elsewhere ? " on" : ""}`} style={order(6)} aria-pressed={elsewhere} onClick={() => { mark("where"); setElsewhere(true); setCountry(""); setCity(""); }}><Search aria-hidden="true" />{t(ar, "Somewhere else", "مكان ثاني")}</button>
          {elsewhere ? <div className="shortElsewhere">
            <ElasticSelect label={t(ar, "Country", "الدولة")} name="shortCountry" searchable options={plannableCountries.map((item) => ({ value: item.value, label: ar ? item.ar : item.en, aliases: `${ar ? item.en : item.ar} ${item.aliases ?? ""}` }))} value={country} onChange={(value) => { setCountry(value); setCity(""); }} placeholder={t(ar, "Choose a country", "اختر الدولة")} searchPlaceholder={t(ar, "Search…", "ابحث…")} />
            <ElasticSelect label={t(ar, "City", "المدينة")} name="shortCity" searchable disabled={!selectedCountry} options={(selectedCountry?.cities ?? []).map((item) => ({ value: item.value, label: ar ? item.ar : item.en, aliases: `${ar ? item.en : item.ar} ${item.aliases ?? ""}` }))} value={city} onChange={pickCity} placeholder={t(ar, "Choose a city", "اختر المدينة")} searchPlaceholder={t(ar, "Search…", "ابحث…")} />
          </div> : null}
        </> : null}

        {step === 1 ? <>
          <div className="stepGrid3">
            {months.map((item, index) => <button type="button" key={item.key} className={`stepTile${when === item.key ? " on" : ""}`} style={order(index)} onPointerDown={spot} aria-pressed={when === item.key} onClick={() => pickWhen(item.key)}><b>{ar ? monthNames.ar[item.month] : monthNames.en[item.month].slice(0, 3)}</b><small>{item.year}</small></button>)}
            <button type="button" className={`stepTile plain${when === "unsure" ? " on" : ""}`} style={order(4)} onPointerDown={spot} aria-pressed={when === "unsure"} onClick={() => pickWhen("unsure")}><b>{t(ar, "Not sure yet", "ما حددت")}</b></button>
            <button type="button" className={`stepTile plain${when === "exact" ? " on" : ""}`} style={order(5)} onPointerDown={spot} aria-pressed={when === "exact"} onClick={() => { mark("when"); setWhen("exact"); if (problem === "when") setProblem(""); }}><b>{t(ar, "Exact dates", "تواريخ محددة")}</b></button>
          </div>
          {when === "exact" ? <>
            <div className="shortDates">
              <label><span>{t(ar, "From", "من تاريخ")}</span><span className="dateBox"><input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></span></label>
              <label><span>{t(ar, "To", "إلى تاريخ")}</span><span className="dateBox"><input type="date" min={fromDate || undefined} value={toDate} onChange={(event) => setToDate(event.target.value)} /></span></label>
            </div>
            {next(datesNext)}
          </> : null}
        </> : null}

        {step === 2 ? <>
          <div className="stepGrid2">
            {partyTypes.map((item, index) => <button type="button" key={item.value} className={`stepTile who${party === item.value ? " on" : ""}`} style={order(index)} onPointerDown={spot} aria-pressed={party === item.value} onClick={() => pickParty(item.value, item.people)}><PartyIcon kind={item.value} /><b>{ar ? item.ar : item.en}</b></button>)}
          </div>
          {party === "family" || party === "friends" ? <>
            <div className="shortStepper">
              <span>{t(ar, "How many of you?", "كم شخص؟")}</span>
              <div>
                <button type="button" aria-label={t(ar, "One fewer", "تنقيص شخص")} disabled={people <= 1} onClick={() => { mark("who"); setPeopleTouched(true); setPeople(Math.max(1, people - 1)); }}>−</button>
                <output aria-live="polite">{people}</output>
                <button type="button" aria-label={t(ar, "One more", "زيادة شخص")} disabled={people >= 12} onClick={() => { mark("who"); setPeopleTouched(true); setPeople(Math.min(12, people + 1)); }}>+</button>
              </div>
            </div>
            {next(() => go(3))}
          </> : null}
        </> : null}

        {step === 3 ? <>
          {cityLabel && whenLabel && whoLabel ? <p className="stepSummary">{t(ar, `${cityLabel}, ${whenLabel}, ${whoLabel}.`, `${cityLabel}، ${whenLabel}، ${whoLabel}.`)}</p> : null}
          <div className={`shortContact${problem === "contact" ? " hasError" : ""}`}>
            <input ref={emailRef} dir="ltr" type="email" inputMode="email" autoComplete="email" required aria-label={t(ar, "Email address (required)", "الإيميل (مطلوب)")} placeholder="you@example.com" value={contact} onFocus={() => mark("contact")} onChange={(event) => { setContact(event.target.value); if (problem === "contact") setProblem(""); }} />
            <p className="shortOptional" aria-hidden="true">{t(ar, "WhatsApp too? (optional)", "تبيها على الواتساب بعد؟ (اختياري)")}</p>
            <input dir="ltr" type="tel" inputMode="tel" autoComplete="tel" aria-label={t(ar, "WhatsApp number (optional)", "رقم الواتساب (اختياري)")} placeholder="05X XXX XXXX" value={whatsapp} onChange={(event) => { setWhatsapp(event.target.value); if (problem === "contact") setProblem(""); }} />
          </div>
        </> : null}

        {problemText ? <p className="shortProblem" role="alert">{problemText}</p> : null}
      </div>

      {step === 3 ? <>
        <button className="button gold shortSubmit" type="submit" disabled={status === "sending"}>
          {status === "sending" ? t(ar, "Sending your request…", "نرسل طلبك…") : t(ar, "Write my plan", "اكتبوا لي خطتي")}
        </button>
        <p className="shortPromise">{PLANS_FREE ? t(ar, "Free right now. Arrives by email.", "مجانية حاليًا، وتوصلك على إيميلك.") : t(ar, `Arrives by email. SAR ${NIGHT_RATE} a night.`, `توصلك على إيميلك. ${NIGHT_RATE} ريال لليلة.`)}</p>
        <p className="shortLegal">{ar
          ? <>بالإرسال أنت موافق على <a href="/ar/privacy" target="_blank" rel="noopener noreferrer">سياسة الخصوصية</a> و<a href="/ar/terms" target="_blank" rel="noopener noreferrer">الشروط</a></>
          : <>By sending you agree to the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms</a></>}</p>
      </> : null}
    </form>
    <p className="shortFullLink">{t(ar, "Want to set the budget, hotel and flights?", "تبغى تحدد الميزانية والفندق والطيران؟")} <button type="button" onClick={openFullForm}>{t(ar, "The full form", "النموذج الكامل")}</button></p>
  </div>;
}

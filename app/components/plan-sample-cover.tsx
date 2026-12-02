"use client";

import Image from "next/image";
import { useState } from "react";
import type { CoverPlace } from "../journey/cover-place";

// The cover of a sample plan, shown above the three-question form so a
// visitor sees what they are asking for before they ask. The switch only
// changes the sample's language: every plan can be written in either.
// Habib picked this design on 2 Dec 2026 (option C2 of the form previews).
//
// A visitor who arrives with a place in the link sees that place instead
// (Habib, 2 Dec: Paris showed "days in Jeddah"): its photo and name, the first
// two moments of the sample day from its own city page when it has one, and
// blank days when it does not. The words come from the server (cover-place.ts).

const sample = {
  en: {
    who: "Sample plan for a family of four",
    title: "4 days in Jeddah",
    day: "Day 1",
    slots: [
      { at: "Sunset", place: "Al-Rahma Mosque", rest: " on the water, then a walk on the Corniche." },
      { at: "Evening", place: "Al-Balad", rest: ", the old town, once the shops open and the lanes fill up." },
    ],
    next: ["Day 2", "Day 3", "Day 4"],
    made: "Written around who's coming, with prayer times and halal food in mind.",
  },
  ar: {
    who: "خطة نموذجية لعائلة من أربعة",
    title: "4 أيام في جدة",
    day: "اليوم الأول",
    slots: [
      { at: "المغرب", place: "مسجد الرحمة", rest: " على البحر، وبعدها مشي على الكورنيش." },
      { at: "الليل", place: "البلد", rest: "، جدة التاريخية، لما تفتح المحلات وتزحم الأزقة." },
    ],
    next: ["اليوم الثاني", "اليوم الثالث", "اليوم الرابع"],
    made: "مكتوبة على حسب مين مسافر معك، مع أوقات الصلاة والأكل الحلال.",
  },
};

// "3–5" from the city data, read out in each language.
function daysTitle(days: string | null, name: string, ar: boolean) {
  if (!days) return name;
  const [from, to] = days.split(/[–-]/).map((part) => part.trim());
  if (ar) return to ? `من ${from} إلى ${to} أيام في ${name}` : `${from} أيام في ${name}`;
  return `${days} days in ${name}`;
}

export function PlanSampleCover({ locale, place = null }: { locale: "en" | "ar"; place?: CoverPlace | null }) {
  const [lang, setLang] = useState<"en" | "ar">(locale);
  const pageAr = locale === "ar";
  const ar = lang === "ar";
  const withDay = Boolean(place?.beats.length);
  const text = place ? {
    who: withDay ? (ar ? "يوم نموذجي من الخطة" : "A sample day") : (ar ? "خطتك، يوم بيوم" : "Your plan, day by day"),
    title: daysTitle(place.days, ar ? place.nameAr : place.nameEn, ar),
    day: sample[lang].day,
    next: withDay ? sample[lang].next.slice(0, 2) : [sample[lang].day, ...sample[lang].next.slice(0, 2)],
    made: sample[lang].made,
  } : sample[lang];
  // Without a sample day there is nothing to translate, so the switch goes.
  const showSwitch = !place || withDay;
  return <figure className={`planCover${place ? " forPlace" : ""}`} aria-label={pageAr ? "مثال على خطة رحلة" : "An example trip plan"}>
    <div className="planCoverPhoto">
      {place
        ? <Image src={place.image} alt="" fill sizes="(max-width: 780px) 100vw, 480px" priority />
        : <img src="/images/thumbs/jeddah-cover.webp" alt="" width={900} height={600} fetchPriority="high" />}
      {showSwitch ? <div className="planCoverLang" role="group" aria-label={pageAr ? "لغة المثال" : "Language of the example"}>
        <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
        <button type="button" lang="ar" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>عربي</button>
      </div> : null}
      <figcaption className="planCoverCap" dir={ar ? "rtl" : "ltr"} lang={lang}><small>{text.who}</small><strong>{text.title}</strong></figcaption>
    </div>
    <div className="planCoverBody" dir={ar ? "rtl" : "ltr"} lang={lang}>
      {!place ? <>
        <p className="planCoverDay">{sample[lang].day}</p>
        {sample[lang].slots.map((slot) => <div className="planCoverSlot" key={slot.at}><em>{slot.at}</em><p><b>{slot.place}</b>{slot.rest}</p></div>)}
      </> : withDay ? <>
        <p className="planCoverDay">{text.day}</p>
        {place.beats.map((beat) => <div className="planCoverSlot" key={beat.placeEn}><em>{ar ? beat.timeAr : beat.timeEn}</em><p><b>{ar ? beat.placeAr : beat.placeEn}</b><span className="planCoverNote">{ar ? beat.noteAr : beat.noteEn}</span></p></div>)}
      </> : null}
      {text.next.map((day) => <div className="planCoverNext" key={day}>{day}<span aria-hidden="true" /></div>)}
    </div>
    <p className="planCoverMade" dir={ar ? "rtl" : "ltr"} lang={lang}>{text.made}</p>
  </figure>;
}

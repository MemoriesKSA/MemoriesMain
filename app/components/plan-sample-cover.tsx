"use client";

import { useState } from "react";

// The cover of a sample plan, shown above the three-question form so a
// visitor sees what they are asking for before they ask. The switch only
// changes the sample's language: every plan can be written in either.
// Habib picked this design on 2 Dec 2026 (option C2 of the form previews).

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

export function PlanSampleCover({ locale }: { locale: "en" | "ar" }) {
  const [lang, setLang] = useState<"en" | "ar">(locale);
  const text = sample[lang];
  const pageAr = locale === "ar";
  return <figure className="planCover" aria-label={pageAr ? "مثال على خطة رحلة" : "An example trip plan"}>
    <div className="planCoverPhoto">
      <img src="/images/thumbs/jeddah-cover.webp" alt="" width={900} height={600} fetchPriority="high" />
      <div className="planCoverLang" role="group" aria-label={pageAr ? "لغة المثال" : "Language of the example"}>
        <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
        <button type="button" lang="ar" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>عربي</button>
      </div>
      <figcaption className="planCoverCap" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}><small>{text.who}</small><strong>{text.title}</strong></figcaption>
    </div>
    <div className="planCoverBody" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <p className="planCoverDay">{text.day}</p>
      {text.slots.map((slot) => <div className="planCoverSlot" key={slot.at}><em>{slot.at}</em><p><b>{slot.place}</b>{slot.rest}</p></div>)}
      {text.next.map((day) => <div className="planCoverNext" key={day}>{day}<span aria-hidden="true" /></div>)}
    </div>
    <p className="planCoverMade" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>{text.made}</p>
  </figure>;
}

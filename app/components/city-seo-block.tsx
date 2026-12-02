import Link from "next/link";
import type { CitySeoAr } from "../city-seo-ar";

// The SEO Lead's day-by-day programme for an Arabic city page, placed right
// after the page's intro so the words people search for are high on it.
export function CitySeoBlock({ seo }: { seo: CitySeoAr }) {
  return <section className="container citySeoBlock" id="programme" dir="rtl" lang="ar">
    {seo.parts.map((part) => <div className="citySeoPart" key={part.h2}>
      <h2>{part.h2}</h2>
      {part.lead ? <p className="citySeoLead">{part.lead}</p> : null}
      {part.days ? <ol className="citySeoDays">
        {part.days.map((day) => <li key={day.h3}>
          <h3>{day.h3}</h3>
          <ul>{day.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </li>)}
      </ol> : null}
      {part.list ? <ul className="citySeoList">{part.list.map((item) => <li key={item}>{item}</li>)}</ul> : null}
      {part.text ? <p>{part.text}</p> : null}
    </div>)}
    {seo.example ? <p className="citySeoExample"><Link href={seo.example.href}>{seo.example.label}</Link></p> : null}
    <div className="citySeoCta">
      <h2>{seo.cta.h2}</h2>
      <p>{seo.cta.text}</p>
      <Link className="button gold" href={seo.cta.href}>{seo.cta.button}</Link>
    </div>
  </section>;
}

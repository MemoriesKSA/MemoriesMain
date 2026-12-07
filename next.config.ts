import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1"],
  // A plan's or a follow page's address ends in its private token, the only
  // key to someone's plan. By default a browser hands the full address of the
  // page you came from to the next page and to every request it makes. On
  // these pages it now hands over the site's name only, so the token never
  // travels as a "referrer", to another site or to our own visit counter.
  // "origin" rather than "no-referrer" on purpose: the stricter value also
  // blanks the Origin header on the page's own form posts.
  async headers() {
    const policy = [{ key: "Referrer-Policy", value: "origin" }];
    return ["/journey/:path*", "/ar/journey/:path*", "/follow/:path*", "/ar/follow/:path*", "/internal/:path*"].map((source) => ({ source, headers: policy }));
  },
  // Short links for video captions: memories.tours/94 opens the short Arabic
  // form tagged ?source=v94, so a request can be traced to the video it came
  // from (Habib, 13 Nov 2026: yes to short tagged links per video). Not
  // permanent, so a number can be pointed somewhere else later.
  // Exceptions come first: 111 is the winter countdown video, whose end card
  // sends people to the winter hub instead of the form; 112-114 are the
  // "what does it cost" videos, which open the example plan their figures
  // come from (the example page passes the tag on to the form). PM, 18 Nov 2026.
  async redirects() {
    return [
      { source: "/111", destination: "/ar/winter?source=v111", permanent: false },
      { source: "/112", destination: "/ar/examples/jeddah?source=v112", permanent: false },
      { source: "/113", destination: "/ar/examples/kuala-lumpur?source=v113", permanent: false },
      { source: "/114", destination: "/ar/examples/bangkok?source=v114", permanent: false },
      { source: "/115", destination: "/ar/examples?source=v115", permanent: false },
      { source: "/116", destination: "/ar/examples?source=v116", permanent: false },
      { source: "/117", destination: "/ar/examples?source=v117", permanent: false },
      { source: "/118", destination: "/ar/examples?source=v118", permanent: false },
      { source: "/119", destination: "/ar/examples?source=v119", permanent: false },
      // Batch 131-137 (one place each, post 96's recipe): the form opens with
      // that place already chosen, and the tag still says which video it was.
      { source: "/131", destination: "/ar/design-your-journey?source=v131&country=saudi-arabia&city=jeddah", permanent: false },
      { source: "/132", destination: "/ar/design-your-journey?source=v132&country=saudi-arabia&city=alula", permanent: false },
      { source: "/133", destination: "/ar/design-your-journey?source=v133&country=saudi-arabia&city=riyadh", permanent: false },
      { source: "/134", destination: "/ar/design-your-journey?source=v134&country=saudi-arabia&city=jeddah", permanent: false },
      { source: "/135", destination: "/ar/design-your-journey?source=v135&country=turkey&city=istanbul", permanent: false },
      { source: "/136", destination: "/ar/design-your-journey?source=v136&country=turkey&city=trabzon", permanent: false },
      { source: "/137", destination: "/ar/design-your-journey?source=v137&country=saudi-arabia&city=alula", permanent: false },
      { source: "/138", destination: "/ar/design-your-journey?source=v138&country=georgia&city=tbilisi", permanent: false },
      { source: "/139", destination: "/ar/design-your-journey?source=v139&country=malaysia&city=kuala-lumpur", permanent: false },
      { source: "/140", destination: "/ar/design-your-journey?source=v140&country=turkey&city=istanbul", permanent: false },
      { source: "/141", destination: "/ar/design-your-journey?source=v141&country=thailand&city=bangkok", permanent: false },
      { source: "/142", destination: "/ar/design-your-journey?source=v142&country=saudi-arabia&city=riyadh", permanent: false },
      { source: "/143", destination: "/ar/design-your-journey?source=v143&country=saudi-arabia&city=jeddah", permanent: false },
      { source: "/:post(\\d{2,4})", destination: "/ar/design-your-journey?source=v:post", permanent: false },
    ];
  },
};

export default nextConfig;

/**
 * JSON-LD structured data for SEO. Inject into layout or page via a <script type="application/ld+json">.
 */

import type { TravelPackage } from "@/types/packages";
import { SITE_URL } from "./metadata";

const BRAND = "Drimooria Travels";

export function getTravelAgencySchema() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    name: BRAND,
    description:
      "Sri Lanka tour packages, custom itineraries, and car rental with private driver. Tailor-made holidays and multi-day tours.",
    url: SITE_URL,
    areaServed: { "@type": "Country", name: "Sri Lanka" },
    serviceType: [
      "Tour packages",
      "Car rental with driver",
      "Custom tours",
      "Private transfers",
    ],
    priceRange: "$$",
    address: { "@type": "PostalAddress", addressCountry: "LK" },
  };
}

export function getTouristTripSchema(params: {
  name: string;
  description: string;
  url: string;
  places?: string[];
  price?: number;
  currency?: string;
}) {
  const { name, description, url, places = [], price, currency = "USD" } = params;
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name,
    description,
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    ...(places.length > 0 && {
      itinerary: {
        "@type": "ItemList",
        itemListElement: places.map((place) => ({ "@type": "Place", name: place })),
      },
    }),
    provider: { "@type": "TravelAgency", name: BRAND },
    ...(price != null && {
      offers: {
        "@type": "Offer",
        priceCurrency: currency,
        price,
        availability: "https://schema.org/InStock",
      },
    }),
  };
}

export function getProductSchema(params: {
  name: string;
  description: string;
  url: string;
  lowPrice?: number;
  highPrice?: number;
  ratingValue?: number;
  reviewCount?: number;
}) {
  const {
    name,
    description,
    url,
    lowPrice = 50,
    highPrice = 150,
    ratingValue,
    reviewCount,
  } = params;
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    url: url.startsWith("http") ? url : `${SITE_URL}${url}`,
    brand: { "@type": "Brand", name: BRAND },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: String(lowPrice),
      highPrice: String(highPrice),
      offerCount: "1",
    },
  };
  if (ratingValue != null && reviewCount != null) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: String(ratingValue),
      reviewCount: String(reviewCount),
    };
  }
  return schema;
}

export function getFAQSchema(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/**
 * TouristTrip + BreadcrumbList for a package page, as one @graph.
 * Rating is included only when the package has real reviews.
 */
export function getPackageSchema(
  pkg: TravelPackage,
  reviews?: { averageRating: number | null; total: number }
) {
  const url = `${SITE_URL}/packages/${pkg.id}`;
  const images = [pkg.imageUrl, ...(pkg.galleryUrls ?? [])].filter((u, i, all) => all.indexOf(u) === i);
  const days = pkg.routeDays ?? [];

  const trip: Record<string, unknown> = {
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name: pkg.title,
    description: pkg.description,
    url,
    image: images.slice(0, 6),
    touristType: pkg.bestFor,
    provider: { "@type": "TravelAgency", name: BRAND, url: SITE_URL },
    itinerary: {
      "@type": "ItemList",
      numberOfItems: days.length || pkg.destinations.length,
      itemListElement: days.length
        ? days.map((d, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "TouristDestination",
              name: `${d.dayTo ? `Days ${d.day}–${d.dayTo}` : `Day ${d.day}`}: ${d.name}`,
              description: d.description,
              image: d.imageUrl,
            },
          }))
        : pkg.destinations.map((name, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "TouristDestination", name },
          })),
    },
    // Packages priced on request have no Offer (an Offer needs a price).
    ...(pkg.price > 0 && { offers: {
      "@type": "Offer",
      url,
      price: pkg.price,
      priceCurrency: pkg.extras?.priceCurrency ?? "USD",
      availability: "https://schema.org/InStock",
      ...(pkg.extras?.priceBasis && { description: `From, per person – ${pkg.extras.priceBasis}` }),
    } }),
  };
  if (reviews?.averageRating != null && reviews.total > 0) {
    trip.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: reviews.averageRating,
      reviewCount: reviews.total,
      bestRating: 5,
    };
  }

  const breadcrumbs = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Packages", item: `${SITE_URL}/packages` },
      { "@type": "ListItem", position: 3, name: pkg.title, item: url },
    ],
  };

  const faqs = pkg.extras?.faqs ?? [];
  const faqPage = faqs.length
    ? {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }
    : null;

  return { "@context": "https://schema.org", "@graph": [trip, breadcrumbs, ...(faqPage ? [faqPage] : [])] };
}

/** Serialize JSON-LD for a <script> tag; escapes "<" so DB text can't close the tag. */
export function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\u003c");
}

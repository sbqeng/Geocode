// The shapes that the city search returns and the page shows. Only types: nothing here reaches the browser.

export type Point = { lat: number; lon: number };

/** A city, or the town of a ZIP code. */
export type Place = Point & { name: string; state: string | null; country: string; zip: string | null; timezone: string };

/** Anything marked on the globe: a place, or a clicked point that may be far from any town. */
export type Pin = Point & { name: string; country?: string; timezone?: string | null };

export type Lookup = { query: string; kind: 'city'; results: Place[] };
export type Distance = { from: Place; to: Place; distance_km: number; bearing: number };
export type Reverse = Point & { timezone: string | null; results: Place[] };
export type Batch = { items: { query: string; result: Lookup | null; error: { code?: string; message: string } | null }[] };

/** An error whose code says what kind of problem it is. */
export type Problem = Error & { code?: string };

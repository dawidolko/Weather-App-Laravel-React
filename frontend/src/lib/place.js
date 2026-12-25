/* The region and the country of a place in words. */
const countries = new Intl.DisplayNames(["en"], { type: "region", fallback: "code" });

export const placeOf = (state, country) => [state, country && countries.of(country)].filter(Boolean).join(", ");

export const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);

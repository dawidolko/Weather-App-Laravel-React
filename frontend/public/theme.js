/*
 * Runs before the first paint, so a kept theme does not flash. It is a file of its own because the content security
 * policy of the site allows no script inside the page.
 */
try {
  const kept = localStorage.getItem("color-scheme");
  if (kept) document.querySelector('meta[name="color-scheme"]').content = kept;
} catch {
  /* Without storage the page follows the system. */
}

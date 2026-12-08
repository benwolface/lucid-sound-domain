// The public site links its RSVP to Partiful. Only accept a real
// https Partiful link, so a typo or a stray URL never reaches guests.
function normalizePartifulUrl(raw) {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return undefined;
  }
  const host = url.hostname.toLowerCase();
  const isPartiful = host === "partiful.com" || host.endsWith(".partiful.com");
  if (url.protocol !== "https:" || !isPartiful) return undefined;
  return url.toString();
}

module.exports = { normalizePartifulUrl };

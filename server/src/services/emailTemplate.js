// Visitor-supplied text is untrusted: keep it to one short line.
// (EmailJS HTML-escapes {{variables}} in the template, so no manual escaping is needed.)
const oneLine = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => { const t = oneLine(s); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

export function newVisitParams(visit, link) {
  return {
    visitor_name: clip(visit.full_name, 80),
    organization: clip(visit.organization, 100),
    host_name: clip(visit.host_name, 80),
    purpose: clip(visit.purpose, 200),
    review_link: link
  };
}
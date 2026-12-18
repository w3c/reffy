export default function () {
  // Status headings end with a publication date; don't parse the heading's prose.
  const headingDate = /(?:^|\s)(\d{1,2}\s+[a-z]+\s+\d{4}|\d{4}-\d{2}-\d{2})$/i;
  const candidates = [
    document.querySelector('.head time')?.textContent.trim(),
    ...[...document.querySelectorAll('.head h2')].reverse()
      .map(el => el.textContent.trim().match(headingDate)?.[1]),
    document.lastModified
  ];
  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    // A W3C heading gives a calendar day, not midnight in the crawler's zone.
    const value = /^\d{1,2}\s+[a-z]+\s+\d{4}$/i.test(candidate) ?
      candidate + ' GMT' : candidate;
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

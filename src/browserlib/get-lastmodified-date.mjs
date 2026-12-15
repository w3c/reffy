const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function isCalendarDate(value) {
  const named = /^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/i.exec(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!named && !iso) {
    return false;
  }
  const year = Number(named ? named[3] : iso[1]);
  const month = named ?
    months.findIndex(name => name.toLowerCase() === named[2].toLowerCase()) + 1 :
    Number(iso[2]);
  const day = Number(named ? named[1] : iso[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  // Date arithmetic normalizes out-of-range days. Compare back to reject them.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export default function () {
  const date = document.querySelector('.head time')?.textContent.trim();
  if (date && isCalendarDate(date)) {
    return date;
  }
  const headings = [...document.querySelectorAll('.head h2')].reverse();
  for (const heading of headings) {
    const candidate = heading.textContent.trim().split(/\s+/).slice(-3).join(' ');
    if (isCalendarDate(candidate)) {
      return candidate;
    }
  }
  const lastModified = new Date(Date.parse(document.lastModified));
  if (Number.isNaN(lastModified.getTime())) {
    return null;
  }
  return [
    lastModified.getDate(),
    months[lastModified.getMonth()],
    lastModified.getFullYear()
  ].join(' ');
}

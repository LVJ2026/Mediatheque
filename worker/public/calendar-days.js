// Source: https://data.education.gouv.fr/explore/assets/fr-en-calendrier-scolaire/
// La date de reprise est exclue ; les vacances commencent après la classe le premier jour indiqué.
const schoolHolidaysZoneB = [
  ['2025-10-18', '2025-11-03', 'Vacances de la Toussaint'],
  ['2025-12-20', '2026-01-05', 'Vacances de Noël'],
  ['2026-02-14', '2026-03-02', "Vacances d'hiver"],
  ['2026-04-11', '2026-04-27', 'Vacances de printemps'],
  ['2026-07-04', '2026-09-01', "Vacances d'été"],
  ['2026-10-17', '2026-11-02', 'Vacances de la Toussaint'],
  ['2026-12-19', '2027-01-04', 'Vacances de Noël'],
  ['2027-02-20', '2027-03-08', "Vacances d'hiver"],
  ['2027-04-17', '2027-05-03', 'Vacances de printemps'],
  ['2027-07-03', '2027-09-02', "Vacances d'été"],
  ['2027-10-23', '2027-11-08', 'Vacances de la Toussaint'],
  ['2027-12-18', '2028-01-03', 'Vacances de Noël'],
  ['2028-02-05', '2028-02-21', "Vacances d'hiver"],
  ['2028-04-08', '2028-04-24', 'Vacances de printemps'],
  ['2028-07-04', '2028-07-05', "Début des vacances d'été (fin non publiée)"],
];
const schoolCalendarStart = '2025-09-01';
const schoolCalendarEnd = '2028-07-04';
const publicHolidayCache = new Map();

function publicHolidays(year) {
  if (publicHolidayCache.has(year)) return publicHolidayCache.get(year);
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = Date.UTC(year, month - 1, day);
  const easterOffset = (days) => new Date(easter + days * 86400000).toISOString().slice(0, 10);
  const holidays = new Map([
    [`${year}-01-01`, "Jour de l'An"],
    [easterOffset(1), 'Lundi de Pâques'],
    [`${year}-05-01`, 'Fête du Travail'],
    [`${year}-05-08`, 'Victoire 1945'],
    [easterOffset(39), 'Ascension'],
    [easterOffset(50), 'Lundi de Pentecôte'],
    [`${year}-07-14`, 'Fête nationale'],
    [`${year}-08-15`, 'Assomption'],
    [`${year}-11-01`, 'Toussaint'],
    [`${year}-11-11`, 'Armistice 1918'],
    [`${year}-12-25`, 'Noël'],
  ]);
  publicHolidayCache.set(year, holidays);
  return holidays;
}

function decorateCalendarDays(gridId) {
  const grid = document.getElementById(gridId);
  const days = [...grid.querySelectorAll('button[data-date]')];
  if (!days.length) return;
  let context = grid.nextElementSibling;
  if (!context?.classList.contains('calendar-day-context')) {
    context = document.createElement('div');
    context.className = 'calendar-day-context';
    context.innerHTML = '<p class="calendar-day-legend"><span><i class="school-key"></i> Vacances scolaires – Zone B</span><span><i class="weekend-key"></i> Week-ends et jours fériés</span></p><p class="calendar-day-note">La bande colorée indique la disponibilité. Les vacances commencent après la classe le premier jour indiqué.</p><ul class="calendar-day-events"></ul><p class="calendar-day-coverage" hidden></p>';
    grid.after(context);
  }
  const events = new Map();
  const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' });
  for (const button of days) {
    const date = button.dataset.date;
    const weekday = new Date(`${date}T12:00:00`).getDay();
    const schoolHoliday = schoolHolidaysZoneB.find(([start, end]) => date >= start && date < end);
    const publicHoliday = publicHolidays(Number(date.slice(0, 4))).get(date);
    const weekend = weekday === 0 || weekday === 6;
    const labels = [];
    if (schoolHoliday) labels.push(schoolHoliday[2]);
    if (publicHoliday) labels.push(publicHoliday);
    if (weekend) labels.push(weekday === 6 ? 'Samedi' : 'Dimanche');
    button.classList.toggle('school-holiday', Boolean(schoolHoliday));
    button.classList.toggle('non-working-day', Boolean(publicHoliday || weekend));
    button.classList.toggle('calendar-special', labels.length > 0);
    const fullDate = dateFormatter.format(new Date(`${date}T12:00:00`));
    button.title = [fullDate, ...labels].join(' — ');
    button.setAttribute('aria-label', button.title);
    for (const name of [schoolHoliday?.[2], publicHoliday].filter(Boolean)) {
      if (!events.has(name)) events.set(name, []);
      events.get(name).push(Number(date.slice(8)));
    }
  }
  const list = context.querySelector('.calendar-day-events');
  list.replaceChildren(...[...events].map(([name, dates]) => {
    const item = document.createElement('li');
    item.textContent = `${dates[0]}${dates.length > 1 ? `–${dates[dates.length - 1]}` : ''} : ${name}`;
    return item;
  }));
  const coverage = context.querySelector('.calendar-day-coverage');
  coverage.hidden = days[0].dataset.date >= schoolCalendarStart && days[days.length - 1].dataset.date <= schoolCalendarEnd;
  const coverageFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });
  coverage.textContent = `Vacances scolaires renseignées du ${coverageFormatter.format(new Date(`${schoolCalendarStart}T12:00:00`))} au ${coverageFormatter.format(new Date(`${schoolCalendarEnd}T12:00:00`))} ; les autres dates ne sont pas disponibles.`;
}

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadCalendar(file, document = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const context = vm.createContext({ document });
  vm.runInContext(`${source}\nglobalThis.calendar = { publicHolidays, schoolHolidaysZoneB, decorateCalendarDays };`, context);
  return context.calendar;
}

for (const file of ['public/calendar-days.js', 'worker/public/calendar-days.js']) {
  test(`${file} : jours fériés fixes et mobiles`, () => {
    const { publicHolidays } = loadCalendar(file);
    const holidays = publicHolidays(2027);
    assert.equal(holidays.size, 11);
    assert.equal(holidays.get('2027-03-29'), 'Lundi de Pâques');
    assert.equal(holidays.get('2027-05-06'), 'Ascension');
    assert.equal(holidays.get('2027-05-17'), 'Lundi de Pentecôte');
    assert.equal(holidays.get('2027-12-25'), 'Noël');
    assert.equal(publicHolidays(2028).get('2028-04-17'), 'Lundi de Pâques');
  });

  test(`${file} : début inclus et reprise exclue des vacances`, () => {
    const { schoolHolidaysZoneB } = loadCalendar(file);
    const holiday = (date) => schoolHolidaysZoneB.find(([start, end]) => start <= date && date < end)?.[2];
    assert.equal(holiday('2026-12-19'), 'Vacances de Noël');
    assert.equal(holiday('2027-01-03'), 'Vacances de Noël');
    assert.equal(holiday('2027-01-04'), undefined);
    assert.equal(holiday('2027-02-20'), "Vacances d'hiver");
    assert.equal(holiday('2027-03-08'), undefined);
    assert.equal(holiday('2027-04-17'), 'Vacances de printemps');
    assert.equal(holiday('2027-05-03'), undefined);
    assert.equal(holiday('2027-07-03'), "Vacances d'été");
    assert.equal(holiday('2027-09-02'), undefined);
    assert.equal(holiday('2028-07-05'), undefined);
  });

  test(`${file} : chevauchements sans changement de disponibilité`, () => {
    const makeDay = (date, disabled) => {
      const classes = new Set();
      return {
        dataset: { date }, disabled, classes,
        classList: { toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name) },
        setAttribute(name, value) { this[name] = value; },
      };
    };
    const days = [makeDay('2027-05-01', true), makeDay('2027-05-02', false), makeDay('2027-05-03', false)];
    const list = { replaceChildren(...children) { this.children = children; } };
    const coverage = {};
    const context = {
      classList: { contains: () => true },
      querySelector: (selector) => selector === '.calendar-day-events' ? list : coverage,
    };
    const grid = { nextElementSibling: context, querySelectorAll: () => days };
    const document = { getElementById: () => grid, createElement: () => ({}) };
    const { decorateCalendarDays } = loadCalendar(file, document);
    decorateCalendarDays('calendar-grid');
    assert.match(days[0]['aria-label'], /Vacances de printemps.*Fête du Travail.*Samedi/);
    assert.ok(days[0].classes.has('school-holiday'));
    assert.ok(days[0].classes.has('non-working-day'));
    assert.equal(days[0].disabled, true);
    assert.equal(days[1].disabled, false);
    assert.equal(days[2].classes.has('school-holiday'), false);
    assert.ok(list.children.some((item) => item.textContent === '1 : Fête du Travail'));
    assert.equal(coverage.hidden, true);
    grid.querySelectorAll = () => [makeDay('2028-07-04', false), makeDay('2028-07-05', false)];
    decorateCalendarDays('calendar-grid');
    assert.equal(coverage.hidden, false);
  });
}

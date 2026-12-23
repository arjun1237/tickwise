import type { Market } from '@/lib/schemas/market-data'

// Weekdays without trading. Years that aren't listed are treated as having no holidays, so
// add each new year when the exchanges publish it (NSE does so in December).
// US: nyse.com/markets/hours-calendars. India: NSE's list, as published by brokers.
// Not covered: rare weekend sessions, such as Diwali Muhurat trading.
export const holidays: Record<Market, Record<string, string>> = {
  IN: {
    '2026-01-15': 'Maharashtra municipal elections',
    '2026-01-26': 'Republic Day',
    '2026-03-03': 'Holi',
    '2026-03-26': 'Ram Navami',
    '2026-03-31': 'Mahavir Jayanti',
    '2026-04-03': 'Good Friday',
    '2026-04-14': 'Ambedkar Jayanti',
    '2026-05-01': 'Maharashtra Day',
    '2026-05-28': 'Bakri Id',
    '2026-06-26': 'Muharram',
    '2026-09-14': 'Ganesh Chaturthi',
    '2026-10-02': 'Gandhi Jayanti',
    '2026-10-20': 'Dussehra',
    '2026-11-10': 'Diwali Balipratipada',
    '2026-11-24': 'Guru Nanak Jayanti',
    '2026-12-25': 'Christmas',
    '2027-01-26': 'Republic Day',
    '2027-03-10': 'Id-ul-Fitr',
    '2027-03-22': 'Holi',
    '2027-03-26': 'Good Friday',
    '2027-04-14': 'Ambedkar Jayanti',
    '2027-04-15': 'Ram Navami',
    '2027-04-19': 'Mahavir Jayanti',
    '2027-05-17': 'Bakri Id',
    '2027-06-16': 'Muharram',
    '2027-10-29': 'Diwali',
  },
  US: {
    '2026-01-01': "New Year's Day",
    '2026-01-19': 'Martin Luther King Jr. Day',
    '2026-02-16': "Washington's Birthday",
    '2026-04-03': 'Good Friday',
    '2026-05-25': 'Memorial Day',
    '2026-06-19': 'Juneteenth',
    '2026-07-03': 'Independence Day',
    '2026-09-07': 'Labor Day',
    '2026-11-26': 'Thanksgiving',
    '2026-12-25': 'Christmas',
    '2027-01-01': "New Year's Day",
    '2027-01-18': 'Martin Luther King Jr. Day',
    '2027-02-15': "Washington's Birthday",
    '2027-03-26': 'Good Friday',
    '2027-05-31': 'Memorial Day',
    '2027-06-18': 'Juneteenth',
    '2027-07-05': 'Independence Day',
    '2027-09-06': 'Labor Day',
    '2027-11-25': 'Thanksgiving',
    '2027-12-24': 'Christmas',
    '2028-01-17': 'Martin Luther King Jr. Day',
    '2028-02-21': "Washington's Birthday",
    '2028-04-14': 'Good Friday',
    '2028-05-29': 'Memorial Day',
    '2028-06-19': 'Juneteenth',
    '2028-07-04': 'Independence Day',
    '2028-09-04': 'Labor Day',
    '2028-11-23': 'Thanksgiving',
    '2028-12-25': 'Christmas',
  },
}

/** Days that close before the usual time, in local time. */
export const earlyCloses: Record<Market, Record<string, string>> = {
  IN: {},
  US: {
    '2026-11-27': '13:00',
    '2026-12-24': '13:00',
    '2027-11-26': '13:00',
    '2028-07-03': '13:00',
    '2028-11-24': '13:00',
  },
}

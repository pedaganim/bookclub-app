/**
 * Seed the "Wyndham" neighbourhood on TownWink with free local activities
 * (22 Dec 2026 – 31 Jan 2027), sourced from Wyndham City Council,
 * Active Wyndham and Wyndham City Libraries listings.
 *
 * Dry run (default, writes nothing):
 *   STAGE=prod AWS_REGION=ap-south-1 node scripts/seed-wyndham.js --owner-email you@example.com
 * Write for real:
 *   STAGE=prod AWS_REGION=ap-south-1 node scripts/seed-wyndham.js --owner-email you@example.com --apply
 *
 * The neighbourhood must already exist (default slug "wyndham"; override with
 * --club-slug <slug>). Safe to re-run: skips events that already exist with
 * the same title and start time.
 */
const BookClub = require('../src/models/bookclub');
const Event = require('../src/models/event');
const User = require('../src/models/user');

const DEFAULT_SLUG = 'wyndham';

// Melbourne is on AEDT (UTC+11) for the whole window.
const t = (date, time) => new Date(`${date}T${time}:00+11:00`).toISOString();

const HAP = {
  location: 'Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing',
  url: 'https://www.wyndham.vic.gov.au/whats-on/holidayaction',
  host: 'Wyndham City Youth Services',
  extra: 'Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).',
};
const ACTIVE = 'https://www.wyndham.vic.gov.au/activewyndhamcalendar';

const EVENTS = [
  { title: 'Reclink Social Lawn Bowls', dateTime: t('2026-12-25', '10:30'), location: 'Werribee',
    text: 'Free social bowls for all ages, 10:30am–12pm.', host: 'Reclink (Active Wyndham)', url: ACTIVE },
  { title: 'parkrun Point Cook (free 5km)', dateTime: t('2026-12-26', '08:00'), location: 'Point Cook',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-30',
    text: 'Free weekly timed 5km walk/run every Saturday at 8am. Register once with parkrun and bring your barcode.',
    host: 'parkrun Australia', url: 'https://www.parkrun.com.au/' },
  { title: 'parkrun Wyndham Vale (free 5km)', dateTime: t('2026-12-26', '08:00'), location: 'Wyndham Vale',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-30',
    text: 'Free weekly timed 5km walk/run every Saturday at 8am. Register once with parkrun and bring your barcode.',
    host: 'parkrun Australia', url: 'https://www.parkrun.com.au/' },
  { title: 'Multi Sport Morning with Reclink', dateTime: t('2026-12-28', '09:00'), location: 'Werribee',
    text: 'Free mini sports games, 9am–12pm.', host: 'Reclink (Active Wyndham)', url: ACTIVE },
  { title: 'Yoga for Seniors', dateTime: t('2026-12-28', '16:00'), location: 'Point Cook',
    text: 'Free gentle yoga for seniors, 4–5pm.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'LEGO Mixels – School Holiday Session', dateTime: t('2027-01-06', '11:00'),
    location: 'Julia Gillard Library, 150 Sunset Views Blvd, Tarneit',
    text: 'Build a LEGO Mixels character to take home. Ages 7+ (younger siblings get colouring). Parents must stay. One free Eventbrite ticket per child.',
    host: 'Wyndham City Libraries', url: 'https://www.eventbrite.com.au/e/lego-mixels-julia-gillard-library-tarneit-school-holiday-session-tickets-2005611777817' },
  { title: 'Free Swim Day (ages 5–17)', dateTime: t('2027-01-07', '09:00'), location: 'AquaPulse, Hoppers Crossing',
    text: 'Free swim passes for young people aged 5–17, 9am–4pm.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'Sahaja Yoga Meditation for Beginners', dateTime: t('2027-01-11', '19:00'), location: 'Tarneit',
    text: 'Free meditation session for complete beginners, 7–8pm.', host: 'Active Wyndham listing', url: ACTIVE },
  { title: 'Holiday Action Program – Movie Day', dateTime: t('2027-01-12', '11:00'), location: HAP.location,
    text: HAP.extra, host: HAP.host, url: HAP.url },
  { title: 'Art Swap Challenge', dateTime: t('2027-01-12', '18:00'), location: 'Point Cook Library, 1-21 Cheetham St, Point Cook',
    text: 'Paint in pairs and swap canvases every five minutes, 6–7:30pm. At least one person per pair must be 13+; under-12s need an adult. Book free on Eventbrite as a pair.',
    host: 'Wyndham City Libraries', url: 'https://www.eventbrite.com.au/e/art-swap-challenge-tickets-2003117420126' },
  { title: 'Learn to Play Volleyball', dateTime: t('2027-01-14', '11:00'), location: 'Eagle Stadium, Werribee',
    text: 'Free volleyball sessions, 11am–3pm. Session 1 for ages 12–17, session 2 for ages 18–25.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'Holiday Action Program – Pizza Making', dateTime: t('2027-01-14', '11:00'), location: HAP.location,
    text: HAP.extra, host: HAP.host, url: HAP.url },
  { title: 'Big Summer Play – Hot Shots Tennis (ages 6–14)', dateTime: t('2027-01-15', '09:00'), location: 'Wyndham Park, Werribee',
    text: 'Free come-and-try tennis for kids aged 6–14, 9am–12pm.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'Big Summer Play – Mini Movers (ages 3–4)', dateTime: t('2027-01-15', '09:00'), location: 'Wyndham Park, Werribee',
    text: 'Free active play for 3 and 4 year olds, 9–11:45am.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'Holiday Action Program – Ice Cream Day', dateTime: t('2027-01-19', '11:00'), location: HAP.location,
    text: HAP.extra, host: HAP.host, url: HAP.url },
  { title: 'Junior Chess Tournament 2027', dateTime: t('2027-01-19', '13:00'), location: 'Truganina Library Lounge, 1 Everton Rd, Truganina',
    text: 'Speed-chess knockout for ages 9–13 who already know how to play, 1–4pm (sign in by 12:45). Free entry, entries open 5 Jan and close 12 Jan. Spectators welcome.',
    host: 'Wyndham City Libraries', url: 'https://www.eventbrite.com.au/e/junior-chess-tournament-2027-tickets-2002689110039' },
  { title: 'Come and Try Lacrosse (ages 7–13)', dateTime: t('2027-01-21', '10:00'), location: 'Dunnings Road Reserve, Point Cook',
    text: 'Free come-and-try lacrosse for kids aged 7–13, 10am–3:30pm.', host: 'Active Wyndham', url: ACTIVE },
  { title: 'Holiday Action Program – Summer BBQ', dateTime: t('2027-01-21', '11:00'), location: HAP.location,
    text: HAP.extra, host: HAP.host, url: HAP.url },
  { title: 'Mini Movers Active Kinders (ages 3–4)', dateTime: t('2027-01-22', '09:30'), location: 'The Grange Community Centre, 260-280 Hogans Rd, Hoppers Crossing',
    text: 'Free 30-minute active play sessions at 9:30 or 10:10am. Book one session only; registrations open 7 days before at 7am.',
    host: 'Active Wyndham', url: 'https://events.humanitix.com/active-wyndham-summer-2027-mini-movers-3-and-4-years-january-22-multiple-sessions' },
  { title: 'Australia Day in Wyndham', dateTime: t('2027-01-26', '11:00'), location: 'Warringa Crescent Reserve (cnr Warringa Cr & Powell Dr), Hoppers Crossing',
    text: 'Free family day, 11am–3pm, with live music, kids activities, sport and the Citizen of the Year awards. No ticket needed.',
    host: 'Wyndham City Council', url: 'https://www.wyndham.vic.gov.au/whats-on/australia-day-wyndham' },
  { title: 'Book Trivia Night (18+)', dateTime: t('2027-01-29', '18:30'), location: 'Point Cook Library, 21 Cheetham St, Point Cook',
    text: 'Book-themed team trivia, 6:30–8pm. Teams up to 6, or join a team on the night. Free, but each person must register.',
    host: 'Wyndham City Libraries', url: 'https://www.eventbrite.com.au/e/book-trivia-night-tickets-2003587959522' },
];

// Age tags for the browse filter. Activities without a clear age range are left untagged.
const AGES = {
  "Reclink Social Lawn Bowls": [
    "all-ages"
  ],
  "parkrun Point Cook (free 5km)": [
    "all-ages"
  ],
  "parkrun Wyndham Vale (free 5km)": [
    "all-ages"
  ],
  "Yoga for Seniors": [
    "seniors"
  ],
  "LEGO Mixels – School Holiday Session": [
    "kids"
  ],
  "Free Swim Day (ages 5–17)": [
    "kids",
    "teens"
  ],
  "Holiday Action Program – Movie Day": [
    "teens"
  ],
  "Holiday Action Program – Pizza Making": [
    "teens"
  ],
  "Holiday Action Program – Ice Cream Day": [
    "teens"
  ],
  "Holiday Action Program – Summer BBQ": [
    "teens"
  ],
  "Art Swap Challenge": [
    "all-ages"
  ],
  "Learn to Play Volleyball": [
    "teens",
    "adults"
  ],
  "Big Summer Play – Hot Shots Tennis (ages 6–14)": [
    "kids"
  ],
  "Big Summer Play – Mini Movers (ages 3–4)": [
    "under-5"
  ],
  "Junior Chess Tournament 2027": [
    "kids"
  ],
  "Come and Try Lacrosse (ages 7–13)": [
    "kids"
  ],
  "Mini Movers Active Kinders (ages 3–4)": [
    "under-5"
  ],
  "Australia Day in Wyndham": [
    "all-ages"
  ],
  "Book Trivia Night (18+)": [
    "adults"
  ]
};

const describe = (e) =>
  `FREE. ${e.text}\n\nRun by ${e.host}, not TownWink. Please check the organiser's page for the latest details and bookings before you go: ${e.url}`;

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const ownerEmail = args[args.indexOf('--owner-email') + 1];
  if (!args.includes('--owner-email') || !ownerEmail) throw new Error('--owner-email is required');
  if (!process.env.STAGE) throw new Error('Set STAGE (e.g. STAGE=prod for townwink.com)');

  const owner = await User.getByEmail(ownerEmail);
  if (!owner) throw new Error(`No user found for ${ownerEmail} on stage ${process.env.STAGE}`);
  console.log(`Stage ${process.env.STAGE}, owner ${owner.name || owner.userId}, ${apply ? 'APPLYING' : 'DRY RUN'}`);

  const slugIdx = args.indexOf('--club-slug');
  const slug = slugIdx >= 0 ? args[slugIdx + 1] : DEFAULT_SLUG;
  const club = await BookClub.getBySlug(slug);
  if (!club) throw new Error(`No neighbourhood found with slug "${slug}". Pass --club-slug <slug>.`);
  console.log(`Adding activities to "${club.name}" (/${club.slug}, ${club.clubId}).`);

  const existing = await Event.listByClub(club.clubId);
  const seen = new Set(existing.map((e) => `${e.title}|${e.dateTime}`));

  for (const e of EVENTS) {
    if (seen.has(`${e.title}|${e.dateTime}`)) {
      console.log(`  skip (exists): ${e.title}`);
      continue;
    }
    const data = {
      clubId: club.clubId,
      title: e.title,
      description: describe(e),
      dateTime: e.dateTime,
      location: e.location,
      ageGroups: AGES[e.title] || [],
      recurrencePattern: e.recurrencePattern,
      recurrenceEndDate: e.recurrenceEndDate,
    };
    if (!apply) {
      console.log(`  would add: ${e.dateTime}  ${e.title}${e.recurrencePattern ? ` (${e.recurrencePattern} to ${e.recurrenceEndDate})` : ''}`);
      continue;
    }
    const created = await Event.createSeries(data, owner.userId, owner.name);
    console.log(`  added: ${e.title} (${created.length} occurrence${created.length > 1 ? 's' : ''})`);
  }
  console.log('Done.');
}

module.exports = { EVENTS, AGES, describe };

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}

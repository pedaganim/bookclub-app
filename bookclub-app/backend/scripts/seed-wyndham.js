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

// Melbourne local time: AEDT (UTC+11) until the first Sunday in April 2027
// (4 Apr), then AEST (UTC+10).
const t = (date, time) =>
  new Date(`${date}T${time}:00${date >= '2027-04-04' ? '+10:00' : '+11:00'}`).toISOString();

const HAP = {
  location: 'Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing',
  url: 'https://www.wyndham.vic.gov.au/whats-on/holidayaction',
  host: 'Wyndham City Youth Services',
  extra: 'Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).',
};
const ACTIVE = 'https://www.wyndham.vic.gov.au/activewyndhamcalendar';

const NHANYA_CONFIRM = ' Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.';
const NHANYA_PROGRAMS = [
  {
    time: '10:00',
    // Two extra January sessions, then one a month from January.
    dates: ['2027-01-13', '2027-01-27', '2027-01-20', '2027-02-17', '2027-03-17', '2027-04-21', '2027-05-19', '2027-06-16'],
    event: {
      title: 'Free Digital Skills Support (50+)',
      location: 'Werribee (venue confirmed when you register)',
      text: 'Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one.' + NHANYA_CONFIRM,
      host: 'Nhanya Foundation', url: 'https://nhanya.org.au/digital-skills-50-plus/',
    },
  },
  {
    time: '09:30',
    dates: ['2027-01-12', '2027-01-28', '2027-01-16', '2027-02-13', '2027-03-13', '2027-04-17', '2027-05-15', '2027-06-12'],
    event: {
      title: 'Walk & Connect Wyndham',
      location: 'Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing',
      text: 'A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405.' + NHANYA_CONFIRM,
      host: 'Nhanya Foundation (funded by the Heart Foundation)', url: 'https://nhanya.org.au/walk-and-connect-wyndham/',
    },
  },
  {
    time: '10:00',
    // Workshop window is 18 Jan – 28 May 2027.
    dates: ['2027-01-18', '2027-01-29', '2027-01-22', '2027-02-19', '2027-03-19', '2027-04-23', '2027-05-21'],
    event: {
      title: 'Strong Minds, Strong Connections – Youth Workshop (15–25)',
      location: 'Werribee (venue confirmed when you register)',
      text: 'A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact.' + NHANYA_CONFIRM,
      host: 'Nhanya Foundation (funded by Wyndham City Council)', url: 'https://nhanya.org.au/strong-minds-strong-connections/',
    },
  },
];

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

  // ---- Added 22 Dec 2026 (second research pass) ----
  { title: 'Come and Try Softball (ages 6–12)', dateTime: t('2027-01-06', '10:30'),
    location: 'Presidents Park (Werribee Softball Association), Gate 3, McGrath Rd, Wyndham Vale',
    text: 'Beginner-friendly softball clinic with Softball Victoria coaches, 10:30am–12pm. All equipment provided. Free; book on Humanitix (opens 30 Dec, 7am).',
    host: 'Active Wyndham & Softball Victoria', url: 'https://www.wyndham.vic.gov.au/whats-on/summer-2027-active-wyndham-come-and-try-softball-6-12-years' },
  { title: 'Rock, Rap and Rave for Kids', dateTime: t('2027-01-06', '11:00'), location: 'Point Cook Library, 1-21 Cheetham St, Point Cook',
    text: 'Music and movement for ages 3–7 with their carers, 11–11:45am. Free; limited free tickets handed out from 10:30am.',
    host: 'Wyndham City Libraries', url: 'https://www.wyndham.vic.gov.au/whats-on/rock-rap-and-rave-kids-point-cook-library-school-holiday-session' },
  ...['2027-01-07', '2027-01-12', '2027-01-14', '2027-01-19'].map((d) => ({
    title: 'Come and Try Lacrosse (ages 7–13)', dateTime: t(d, '10:00'), location: 'Dunnings Road Reserve, 29 Kingsley Ave, Point Cook',
    text: 'Free come-and-try lacrosse with Wyndham Warriors Lacrosse Club. Sessions 10–11am and 3:30–4:30pm. Book on Humanitix (opens 7 days before, 7am). Bring water and trainers.',
    host: 'Wyndham Warriors Lacrosse Club & Active Wyndham', url: 'https://www.wyndham.vic.gov.au/activewyndhamcalendar' })),
  { title: 'Story Time', dateTime: t('2027-01-09', '10:30'), location: 'Werribee Library, Werribee',
    text: 'Stories, songs and fun for all ages, 10:30–11:15am. No booking needed. Under-12s must be with an adult.',
    host: 'Wyndham City Libraries', url: 'https://www.wyndham.vic.gov.au/services/libraries/kids/kids-holiday-activities' },
  { title: 'Free Swim Day (ages 5–17)', dateTime: t('2027-01-14', '09:00'), location: 'AquaPulse, 80-82 Derrimut Rd, Hoppers Crossing',
    text: 'Free half-day swim pass for ages 5–17: morning (9am–12pm) or afternoon (1–4pm). One Humanitix ticket per child; passes often run out.',
    host: 'Active Wyndham', url: 'https://events.humanitix.com/summer-2027-active-wyndham-swim-pass-5-to-17-years-morning-or-afternoon-14-january' },
  ...['2027-01-14', '2027-01-21'].map((d) => ({
    title: 'Courtside – Free Basketball (ages 12–25)', dateTime: t(d, '16:00'), location: 'Point Cook Town Centre Basketball Court, Point Cook',
    text: 'Free basketball and hangout for young people aged 12–25, 4–5pm. Drop in, no booking.',
    host: 'Wyndham City Youth Services', url: 'https://www.wyndham.vic.gov.au/whats-on/courtside' })),
  { title: 'Story Time', dateTime: t('2027-01-15', '10:30'), location: 'Hoppers Crossing Library, Hoppers Crossing',
    text: 'Stories, songs and fun for all ages, 10:30–11:15am. No booking needed. Under-12s must be with an adult.',
    host: 'Wyndham City Libraries', url: 'https://www.wyndham.vic.gov.au/services/libraries/kids/kids-holiday-activities' },
  { title: 'Active Kinders Day (ages 3–5)', dateTime: t('2027-01-19', '09:45'), location: 'Eagle Stadium, 35 Ballan Rd, Werribee',
    text: 'Free 30-minute taster sessions (athletics, multi-sport, basketball, gymnastics, mini tennis) at 10am, 10:45am and 11:30am, plus the library van. Book on Humanitix, up to 2 children per booking.',
    host: 'Active Wyndham', url: 'https://events.humanitix.com/active-wyndham-summer-2027-active-kinders-day-3-to-5-years-19th-january' },
  { title: 'Seniors Exercise Park Session', dateTime: t('2027-01-19', '10:00'), location: 'Seniors Exercise Park, 80 Lonsdale Cct, Hoppers Crossing (by the petanque field, Central Park)',
    text: 'Free outdoor strength and balance session with volunteer buddies, 10–10:45am. Register on Humanitix or email Active Wyndham.',
    host: 'Active Wyndham', url: 'https://events.humanitix.com/seniors-exercise-park-sessions-2027' },
  { title: 'The Man Walk', dateTime: t('2026-12-26', '07:30'), location: 'Watton St, Werribee',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-23',
    text: "Free men's walk-and-talk group every Saturday, 7:30–8:30am, through Wyndham Park and along the Werribee River.",
    host: 'The Man Walk (community group)', url: 'https://www.wyndham.vic.gov.au/whats-on/man-walk' },
  { title: 'Walking Football (Reclink)', dateTime: t('2026-12-24', '11:00'), location: 'Eagle Stadium, 35 Ballan Rd, Werribee',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-21',
    text: 'Free low-impact football with no running or contact, Thursdays 11am–12pm. All ages and abilities. Book online via Reclink.',
    host: 'Reclink', url: 'https://www.wyndham.vic.gov.au/whats-on/walking-football-0' },
  { title: 'Walking Football 50+', dateTime: t('2026-12-24', '12:00'), location: 'Manor Lakes Community Learning Centre, 86 Manor Lakes Blvd, Manor Lakes',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-21',
    text: 'Free walking football for over 50s, Thursdays 12–1pm. Limited spots; contact the centre on 8734 8934.',
    host: 'Manor Lakes Community Learning Centre', url: 'https://www.wyndham.vic.gov.au/whats-on/walking-football' },
  { title: 'Community Table Tennis', dateTime: t('2026-12-29', '09:00'), location: 'Truganina Community Centre, 1 Everton Rd, Truganina',
    recurrencePattern: 'weekly', recurrenceEndDate: '2027-01-26',
    text: 'Free social table tennis for all ages and abilities, 9–11am. No registration, just pop in. (The listing shows Tuesdays but also mentions Thursdays; check with the centre on 8742 8420.)',
    host: 'Truganina Community Centre', url: 'https://www.wyndham.vic.gov.au/whats-on/community-table-tennis' },
  { title: 'Karen/Burmese Playgroup', dateTime: t('2026-12-24', '09:30'), location: 'Manor Lakes Community Learning Centre, 86 Manor Lakes Blvd, Manor Lakes',
    recurrencePattern: 'weekly', recurrenceEndDate: '2026-12-31',
    text: 'Free playgroup with play, singing and English practice for families of Karen/Karenni background with babies and toddlers, Thursdays 9:30–11:30am.',
    host: 'VICSEG New Futures', url: 'https://www.wyndham.vic.gov.au/whats-on/karenburmese-playgroup' },

  // ---- Nhanya Foundation free programs ----
  // Dates are indicative (the programs' dates are still being finalised), so each
  // listing asks people to register first and have Nhanya confirm their session.
  ...NHANYA_PROGRAMS.flatMap((prog) => prog.dates.map((d) => ({ ...prog.event, dateTime: t(d, prog.time) }))),
];

// Age tags for the browse filter. Activities without a clear age range are left untagged.
const AGES = {
  "Free Digital Skills Support (50+)": ["adults", "seniors"],
  "Walk & Connect Wyndham": ["all-ages"],
  "Strong Minds, Strong Connections – Youth Workshop (15–25)": ["teens", "adults"],
  "Come and Try Softball (ages 6–12)": ["kids"],
  "Rock, Rap and Rave for Kids": ["under-5", "kids"],
  "Story Time": ["all-ages"],
  "Courtside – Free Basketball (ages 12–25)": ["teens", "adults"],
  "Active Kinders Day (ages 3–5)": ["under-5"],
  "Seniors Exercise Park Session": ["seniors"],
  "The Man Walk": ["adults"],
  "Walking Football (Reclink)": ["all-ages"],
  "Walking Football 50+": ["adults", "seniors"],
  "Community Table Tennis": ["all-ages"],
  "Karen/Burmese Playgroup": ["under-5"],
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
      organizerName: e.host,
      externalUrl: e.url,
      isExternal: true,
      recurrencePattern: e.recurrencePattern,
      recurrenceEndDate: e.recurrenceEndDate,
    };
    if (!apply) {
      console.log(`  would add: ${e.dateTime}  ${e.title}${e.recurrencePattern ? ` (${e.recurrencePattern} to ${e.recurrenceEndDate})` : ''}`);
      continue;
    }
    const created = await Event.createSeries(data, owner.userId, ''); // no 'Organized by': these are run by others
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

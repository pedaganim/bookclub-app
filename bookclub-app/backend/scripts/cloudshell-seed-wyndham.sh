#!/usr/bin/env bash
# Adds the free Wyndham activities (25 Dec 2026 – 29 Jan 2027) to an existing
# TownWink neighbourhood. Run in AWS CloudShell in ap-south-1 (Mumbai).
#
#   bash cloudshell-seed-wyndham.sh you@example.com            # dry run
#   bash cloudshell-seed-wyndham.sh you@example.com --apply    # write
#   CLUB_SLUG=my-slug bash cloudshell-seed-wyndham.sh ...      # if slug isn't "wyndham"
#
# Safe to re-run: skips activities already in the club (same title + start time),
# and fills in age tags on ones added before age tags existed.
set -euo pipefail
[ $# -ge 1 ] || { echo "Usage: bash $0 <owner-email> [--apply]"; exit 1; }
DIR="$HOME/wyndham-seed"
mkdir -p "$DIR" && cd "$DIR"
[ -d node_modules/@aws-sdk/lib-dynamodb ] || npm install --silent --no-audit --no-fund @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb >/dev/null
cat > events.json <<'JSON'
[
 {
  "title": "Reclink Social Lawn Bowls",
  "description": "FREE. Free social bowls for all ages, 10:30am–12pm.\n\nRun by Reclink (Active Wyndham), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2026-12-24T23:30:00.000Z",
  "location": "Werribee",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "parkrun Point Cook (free 5km)",
  "description": "FREE. Free weekly timed 5km walk/run every Saturday at 8am. Register once with parkrun and bring your barcode.\n\nRun by parkrun Australia, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.parkrun.com.au/",
  "dateTime": "2026-12-25T21:00:00.000Z",
  "location": "Point Cook",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-30"
 },
 {
  "title": "parkrun Wyndham Vale (free 5km)",
  "description": "FREE. Free weekly timed 5km walk/run every Saturday at 8am. Register once with parkrun and bring your barcode.\n\nRun by parkrun Australia, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.parkrun.com.au/",
  "dateTime": "2026-12-25T21:00:00.000Z",
  "location": "Wyndham Vale",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-30"
 },
 {
  "title": "Multi Sport Morning with Reclink",
  "description": "FREE. Free mini sports games, 9am–12pm.\n\nRun by Reclink (Active Wyndham), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2026-12-27T22:00:00.000Z",
  "location": "Werribee",
  "ageGroups": [],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Yoga for Seniors",
  "description": "FREE. Free gentle yoga for seniors, 4–5pm.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2026-12-28T05:00:00.000Z",
  "location": "Point Cook",
  "ageGroups": [
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "LEGO Mixels – School Holiday Session",
  "description": "FREE. Build a LEGO Mixels character to take home. Ages 7+ (younger siblings get colouring). Parents must stay. One free Eventbrite ticket per child.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.eventbrite.com.au/e/lego-mixels-julia-gillard-library-tarneit-school-holiday-session-tickets-2005611777817",
  "dateTime": "2027-01-06T00:00:00.000Z",
  "location": "Julia Gillard Library, 150 Sunset Views Blvd, Tarneit",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Swim Day (ages 5–17)",
  "description": "FREE. Free swim passes for young people aged 5–17, 9am–4pm.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-06T22:00:00.000Z",
  "location": "AquaPulse, Hoppers Crossing",
  "ageGroups": [
   "kids",
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Sahaja Yoga Meditation for Beginners",
  "description": "FREE. Free meditation session for complete beginners, 7–8pm.\n\nRun by Active Wyndham listing, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-11T08:00:00.000Z",
  "location": "Tarneit",
  "ageGroups": [],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Holiday Action Program – Movie Day",
  "description": "FREE. Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/holidayaction",
  "dateTime": "2027-01-12T00:00:00.000Z",
  "location": "Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing",
  "ageGroups": [
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Art Swap Challenge",
  "description": "FREE. Paint in pairs and swap canvases every five minutes, 6–7:30pm. At least one person per pair must be 13+; under-12s need an adult. Book free on Eventbrite as a pair.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.eventbrite.com.au/e/art-swap-challenge-tickets-2003117420126",
  "dateTime": "2027-01-12T07:00:00.000Z",
  "location": "Point Cook Library, 1-21 Cheetham St, Point Cook",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Learn to Play Volleyball",
  "description": "FREE. Free volleyball sessions, 11am–3pm. Session 1 for ages 12–17, session 2 for ages 18–25.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-14T00:00:00.000Z",
  "location": "Eagle Stadium, Werribee",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Holiday Action Program – Pizza Making",
  "description": "FREE. Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/holidayaction",
  "dateTime": "2027-01-14T00:00:00.000Z",
  "location": "Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing",
  "ageGroups": [
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Big Summer Play – Hot Shots Tennis (ages 6–14)",
  "description": "FREE. Free come-and-try tennis for kids aged 6–14, 9am–12pm.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-14T22:00:00.000Z",
  "location": "Wyndham Park, Werribee",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Big Summer Play – Mini Movers (ages 3–4)",
  "description": "FREE. Free active play for 3 and 4 year olds, 9–11:45am.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-14T22:00:00.000Z",
  "location": "Wyndham Park, Werribee",
  "ageGroups": [
   "under-5"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Holiday Action Program – Ice Cream Day",
  "description": "FREE. Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/holidayaction",
  "dateTime": "2027-01-19T00:00:00.000Z",
  "location": "Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing",
  "ageGroups": [
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Junior Chess Tournament 2027",
  "description": "FREE. Speed-chess knockout for ages 9–13 who already know how to play, 1–4pm (sign in by 12:45). Free entry, entries open 5 Jan and close 12 Jan. Spectators welcome.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.eventbrite.com.au/e/junior-chess-tournament-2027-tickets-2002689110039",
  "dateTime": "2027-01-19T02:00:00.000Z",
  "location": "Truganina Library Lounge, 1 Everton Rd, Truganina",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Come and Try Lacrosse (ages 7–13)",
  "description": "FREE. Free come-and-try lacrosse for kids aged 7–13, 10am–3:30pm.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-20T23:00:00.000Z",
  "location": "Dunnings Road Reserve, Point Cook",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Holiday Action Program – Summer BBQ",
  "description": "FREE. Ages 12–17. Free day of the Holiday Action Program, 11am–3pm. Enrol via TryBooking (week 1 closes 4 Jan, week 2 closes 11 Jan).\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/holidayaction",
  "dateTime": "2027-01-21T00:00:00.000Z",
  "location": "Wyndham Youth Services, 86 Derrimut Rd, Hoppers Crossing",
  "ageGroups": [
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Mini Movers Active Kinders (ages 3–4)",
  "description": "FREE. Free 30-minute active play sessions at 9:30 or 10:10am. Book one session only; registrations open 7 days before at 7am.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://events.humanitix.com/active-wyndham-summer-2027-mini-movers-3-and-4-years-january-22-multiple-sessions",
  "dateTime": "2027-01-21T22:30:00.000Z",
  "location": "The Grange Community Centre, 260-280 Hogans Rd, Hoppers Crossing",
  "ageGroups": [
   "under-5"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Australia Day in Wyndham",
  "description": "FREE. Free family day, 11am–3pm, with live music, kids activities, sport and the Citizen of the Year awards. No ticket needed.\n\nRun by Wyndham City Council, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/australia-day-wyndham",
  "dateTime": "2027-01-26T00:00:00.000Z",
  "location": "Warringa Crescent Reserve (cnr Warringa Cr & Powell Dr), Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Book Trivia Night (18+)",
  "description": "FREE. Book-themed team trivia, 6:30–8pm. Teams up to 6, or join a team on the night. Free, but each person must register.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.eventbrite.com.au/e/book-trivia-night-tickets-2003587959522",
  "dateTime": "2027-01-29T07:30:00.000Z",
  "location": "Point Cook Library, 21 Cheetham St, Point Cook",
  "ageGroups": [
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 }
]
JSON
cat > seed.mjs <<'JS'
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const [email, flag] = process.argv.slice(2);
const apply = flag === '--apply';
const STAGE = process.env.STAGE || 'prod';
const REGION = process.env.AWS_REGION || 'ap-south-1';
const SLUG = process.env.CLUB_SLUG || 'wyndham';
const T = (n) => `bookclub-app-${n}-${STAGE}`;
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
const events = JSON.parse(readFileSync('events.json', 'utf8'));

async function findClub() {
  try {
    const r = await db.send(new QueryCommand({ TableName: T('bookclub-groups'), IndexName: 'SlugIndex',
      KeyConditionExpression: '#s = :s', ExpressionAttributeNames: { '#s': 'slug' }, ExpressionAttributeValues: { ':s': SLUG }, Limit: 1 }));
    if (r.Items?.length) return r.Items[0];
  } catch (e) { if (e.name !== 'ValidationException') throw e; }
  let key;
  do {
    const r = await db.send(new ScanCommand({ TableName: T('bookclub-groups'), ExclusiveStartKey: key,
      FilterExpression: '#s = :s', ExpressionAttributeNames: { '#s': 'slug' }, ExpressionAttributeValues: { ':s': SLUG } }));
    if (r.Items?.length) return r.Items[0];
    key = r.LastEvaluatedKey;
  } while (key);
  return null;
}

function weeklyDates(start, end) {
  const out = []; const max = new Date(`${end}T23:59:59.999Z`);
  for (let d = new Date(start); d <= max; d.setUTCDate(d.getUTCDate() + 7)) out.push(d.toISOString());
  return out;
}

const u = await db.send(new QueryCommand({ TableName: T('users'), IndexName: 'EmailIndex',
  KeyConditionExpression: 'email = :e', ExpressionAttributeValues: { ':e': email.toLowerCase() }, Limit: 1 }));
const owner = u.Items?.[0];
if (!owner) throw new Error(`No TownWink user with email ${email} in ${T('users')}`);
const club = await findClub();
if (!club) throw new Error(`No neighbourhood with slug "${SLUG}". Set CLUB_SLUG=<slug>.`);
console.log(`${apply ? 'APPLYING' : 'DRY RUN'}: adding to "${club.name}" (/${club.slug}) as ${owner.name || owner.userId}`);

const existing = []; let key;
do {
  const r = await db.send(new QueryCommand({ TableName: T('bookclub-events'), KeyConditionExpression: 'clubId = :c',
    ExpressionAttributeValues: { ':c': club.clubId }, ExclusiveStartKey: key }));
  existing.push(...(r.Items || [])); key = r.LastEvaluatedKey;
} while (key);
const seen = new Set(existing.map((e) => `${e.title}|${e.dateTime}`));

const item = (e, dateTime, extra) => {
  const now = new Date().toISOString(); const name = owner.name || 'Anonymous';
  return { eventId: randomUUID(), clubId: club.clubId, title: e.title, description: e.description, dateTime,
    location: e.location, ageGroups: e.ageGroups || [], createdBy: owner.userId, creatorName: name,
    organizers: { [owner.userId]: { name, nominatedAt: now } }, volunteerTasks: [], volunteers: {}, rsvps: {}, discussions: [],
    parentEventId: null, recurrencePattern: 'none', recurrenceEndDate: null, isRecurringInstance: false,
    createdAt: now, updatedAt: now, ...extra };
};

let added = 0; let tagged = 0;
for (const e of events) {
  const dates = e.recurrencePattern === 'weekly' ? weeklyDates(e.dateTime, e.recurrenceEndDate) : [e.dateTime];
  if (seen.has(`${e.title}|${dates[0]}`)) {
    // Already added earlier: fill in age tags on any occurrence that doesn't have them yet.
    const untagged = existing.filter((x) => x.title === e.title && !(x.ageGroups && x.ageGroups.length));
    if (!e.ageGroups?.length || !untagged.length) { console.log(`  skip (exists): ${e.title}`); continue; }
    console.log(`  ${apply ? 'tag' : 'would tag'}: ${e.title} -> ${e.ageGroups.join(', ')} (${untagged.length})`);
    if (apply) for (const x of untagged) {
      await db.send(new UpdateCommand({ TableName: T('bookclub-events'), Key: { clubId: x.clubId, eventId: x.eventId },
        UpdateExpression: 'SET ageGroups = :a, updatedAt = :u',
        ExpressionAttributeValues: { ':a': e.ageGroups, ':u': new Date().toISOString() } }));
    }
    tagged += untagged.length;
    continue;
  }
  const items = dates.map((d, i) => i === 0
    ? item(e, d, { recurrencePattern: e.recurrencePattern, recurrenceEndDate: e.recurrenceEndDate })
    : item(e, d, {}));
  items.slice(1).forEach((it) => Object.assign(it, { parentEventId: items[0].eventId, isRecurringInstance: true }));
  console.log(`  ${apply ? 'add' : 'would add'}: ${dates[0]}  ${e.title}${dates.length > 1 ? ` (${dates.length} weekly)` : ''}`);
  if (apply) for (const it of items) await db.send(new PutCommand({ TableName: T('bookclub-events'), Item: it }));
  added += items.length;
}
console.log(`${apply ? 'Added' : 'Would add'} ${added} activity entries, ${apply ? 'tagged' : 'would tag'} ${tagged} existing.${apply ? '' : ' Re-run with --apply to write.'}`);
JS
node seed.mjs "$@"

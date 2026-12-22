#!/usr/bin/env bash
# Adds the free Wyndham activities (24 Dec 2026 – June 2027, incl. Nhanya programs) to an existing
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
 },
 {
  "title": "Come and Try Softball (ages 6–12)",
  "description": "FREE. Beginner-friendly softball clinic with Softball Victoria coaches, 10:30am–12pm. All equipment provided. Free; book on Humanitix (opens 30 Dec, 7am).\n\nRun by Active Wyndham & Softball Victoria, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/summer-2027-active-wyndham-come-and-try-softball-6-12-years",
  "dateTime": "2027-01-05T23:30:00.000Z",
  "location": "Presidents Park (Werribee Softball Association), Gate 3, McGrath Rd, Wyndham Vale",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Rock, Rap and Rave for Kids",
  "description": "FREE. Music and movement for ages 3–7 with their carers, 11–11:45am. Free; limited free tickets handed out from 10:30am.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/rock-rap-and-rave-kids-point-cook-library-school-holiday-session",
  "dateTime": "2027-01-06T00:00:00.000Z",
  "location": "Point Cook Library, 1-21 Cheetham St, Point Cook",
  "ageGroups": [
   "under-5",
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Come and Try Lacrosse (ages 7–13)",
  "description": "FREE. Free come-and-try lacrosse with Wyndham Warriors Lacrosse Club. Sessions 10–11am and 3:30–4:30pm. Book on Humanitix (opens 7 days before, 7am). Bring water and trainers.\n\nRun by Wyndham Warriors Lacrosse Club & Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-06T23:00:00.000Z",
  "location": "Dunnings Road Reserve, 29 Kingsley Ave, Point Cook",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Come and Try Lacrosse (ages 7–13)",
  "description": "FREE. Free come-and-try lacrosse with Wyndham Warriors Lacrosse Club. Sessions 10–11am and 3:30–4:30pm. Book on Humanitix (opens 7 days before, 7am). Bring water and trainers.\n\nRun by Wyndham Warriors Lacrosse Club & Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-11T23:00:00.000Z",
  "location": "Dunnings Road Reserve, 29 Kingsley Ave, Point Cook",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Come and Try Lacrosse (ages 7–13)",
  "description": "FREE. Free come-and-try lacrosse with Wyndham Warriors Lacrosse Club. Sessions 10–11am and 3:30–4:30pm. Book on Humanitix (opens 7 days before, 7am). Bring water and trainers.\n\nRun by Wyndham Warriors Lacrosse Club & Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-13T23:00:00.000Z",
  "location": "Dunnings Road Reserve, 29 Kingsley Ave, Point Cook",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Come and Try Lacrosse (ages 7–13)",
  "description": "FREE. Free come-and-try lacrosse with Wyndham Warriors Lacrosse Club. Sessions 10–11am and 3:30–4:30pm. Book on Humanitix (opens 7 days before, 7am). Bring water and trainers.\n\nRun by Wyndham Warriors Lacrosse Club & Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/activewyndhamcalendar",
  "dateTime": "2027-01-18T23:00:00.000Z",
  "location": "Dunnings Road Reserve, 29 Kingsley Ave, Point Cook",
  "ageGroups": [
   "kids"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Story Time",
  "description": "FREE. Stories, songs and fun for all ages, 10:30–11:15am. No booking needed. Under-12s must be with an adult.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/services/libraries/kids/kids-holiday-activities",
  "dateTime": "2027-01-08T23:30:00.000Z",
  "location": "Werribee Library, Werribee",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Swim Day (ages 5–17)",
  "description": "FREE. Free half-day swim pass for ages 5–17: morning (9am–12pm) or afternoon (1–4pm). One Humanitix ticket per child; passes often run out.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://events.humanitix.com/summer-2027-active-wyndham-swim-pass-5-to-17-years-morning-or-afternoon-14-january",
  "dateTime": "2027-01-13T22:00:00.000Z",
  "location": "AquaPulse, 80-82 Derrimut Rd, Hoppers Crossing",
  "ageGroups": [
   "kids",
   "teens"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Courtside – Free Basketball (ages 12–25)",
  "description": "FREE. Free basketball and hangout for young people aged 12–25, 4–5pm. Drop in, no booking.\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/courtside",
  "dateTime": "2027-01-14T05:00:00.000Z",
  "location": "Point Cook Town Centre Basketball Court, Point Cook",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Courtside – Free Basketball (ages 12–25)",
  "description": "FREE. Free basketball and hangout for young people aged 12–25, 4–5pm. Drop in, no booking.\n\nRun by Wyndham City Youth Services, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/courtside",
  "dateTime": "2027-01-21T05:00:00.000Z",
  "location": "Point Cook Town Centre Basketball Court, Point Cook",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Story Time",
  "description": "FREE. Stories, songs and fun for all ages, 10:30–11:15am. No booking needed. Under-12s must be with an adult.\n\nRun by Wyndham City Libraries, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/services/libraries/kids/kids-holiday-activities",
  "dateTime": "2027-01-14T23:30:00.000Z",
  "location": "Hoppers Crossing Library, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Active Kinders Day (ages 3–5)",
  "description": "FREE. Free 30-minute taster sessions (athletics, multi-sport, basketball, gymnastics, mini tennis) at 10am, 10:45am and 11:30am, plus the library van. Book on Humanitix, up to 2 children per booking.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://events.humanitix.com/active-wyndham-summer-2027-active-kinders-day-3-to-5-years-19th-january",
  "dateTime": "2027-01-18T22:45:00.000Z",
  "location": "Eagle Stadium, 35 Ballan Rd, Werribee",
  "ageGroups": [
   "under-5"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Seniors Exercise Park Session",
  "description": "FREE. Free outdoor strength and balance session with volunteer buddies, 10–10:45am. Register on Humanitix or email Active Wyndham.\n\nRun by Active Wyndham, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://events.humanitix.com/seniors-exercise-park-sessions-2027",
  "dateTime": "2027-01-18T23:00:00.000Z",
  "location": "Seniors Exercise Park, 80 Lonsdale Cct, Hoppers Crossing (by the petanque field, Central Park)",
  "ageGroups": [
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "The Man Walk",
  "description": "FREE. Free men's walk-and-talk group every Saturday, 7:30–8:30am, through Wyndham Park and along the Werribee River.\n\nRun by The Man Walk (community group), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/man-walk",
  "dateTime": "2026-12-25T20:30:00.000Z",
  "location": "Watton St, Werribee",
  "ageGroups": [
   "adults"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-23"
 },
 {
  "title": "Walking Football (Reclink)",
  "description": "FREE. Free low-impact football with no running or contact, Thursdays 11am–12pm. All ages and abilities. Book online via Reclink.\n\nRun by Reclink, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/walking-football-0",
  "dateTime": "2026-12-24T00:00:00.000Z",
  "location": "Eagle Stadium, 35 Ballan Rd, Werribee",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-21"
 },
 {
  "title": "Walking Football 50+",
  "description": "FREE. Free walking football for over 50s, Thursdays 12–1pm. Limited spots; contact the centre on 8734 8934.\n\nRun by Manor Lakes Community Learning Centre, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/walking-football",
  "dateTime": "2026-12-24T01:00:00.000Z",
  "location": "Manor Lakes Community Learning Centre, 86 Manor Lakes Blvd, Manor Lakes",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-21"
 },
 {
  "title": "Community Table Tennis",
  "description": "FREE. Free social table tennis for all ages and abilities, 9–11am. No registration, just pop in. (The listing shows Tuesdays but also mentions Thursdays; check with the centre on 8742 8420.)\n\nRun by Truganina Community Centre, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/community-table-tennis",
  "dateTime": "2026-12-28T22:00:00.000Z",
  "location": "Truganina Community Centre, 1 Everton Rd, Truganina",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2027-01-26"
 },
 {
  "title": "Karen/Burmese Playgroup",
  "description": "FREE. Free playgroup with play, singing and English practice for families of Karen/Karenni background with babies and toddlers, Thursdays 9:30–11:30am.\n\nRun by VICSEG New Futures, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://www.wyndham.vic.gov.au/whats-on/karenburmese-playgroup",
  "dateTime": "2026-12-23T22:30:00.000Z",
  "location": "Manor Lakes Community Learning Centre, 86 Manor Lakes Blvd, Manor Lakes",
  "ageGroups": [
   "under-5"
  ],
  "recurrencePattern": "weekly",
  "recurrenceEndDate": "2026-12-31"
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-01-12T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-01-26T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-01-19T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-02-16T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-03-16T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-04-21T00:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-05-19T00:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Free Digital Skills Support (50+)",
  "description": "FREE. Free one-hour sessions, one-to-one or in a small group, for people aged 50+. Get confident with phones, tablets, email, video calls and the internet, and learn to stay safe from scams. No experience needed; bring your own device or ask to borrow one. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation, not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/digital-skills-50-plus/",
  "dateTime": "2027-06-16T00:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "adults",
   "seniors"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-01-11T22:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-01-27T22:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-01-15T22:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-02-12T22:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-03-12T22:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-04-16T23:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-05-14T23:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Walk & Connect Wyndham",
  "description": "FREE. A free, relaxed walking group for everyone: up to 30 minutes at a gentle pace, walk or roll, dogs on a lead welcome, with time to chat afterwards. Open to all ages and abilities; no NDIS plan or referral needed. People who need personal assistance should come with their carer or support worker. Register through Heart Foundation Walking: https://www.heartfoundationwalking.org.au/s/163143/191405. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by the Heart Foundation), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/walk-and-connect-wyndham/",
  "dateTime": "2027-06-11T23:30:00.000Z",
  "location": "Nhanya Foundation, 4 Pentlowe St, Hoppers Crossing",
  "ageGroups": [
   "all-ages"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-01-17T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-01-28T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-01-21T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-02-18T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-03-18T23:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-04-23T00:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
   "adults"
  ],
  "recurrencePattern": "none",
  "recurrenceEndDate": null
 },
 {
  "title": "Strong Minds, Strong Connections – Youth Workshop (15–25)",
  "description": "FREE. A free 3.5-hour workshop for young people aged 15–25 in Wyndham: managing stress, communicating with confidence, solving everyday problems, respectful relationships and where to find support. A skills workshop, not counselling. About 20 places. Under-18s need a parent or guardian contact. Register first and Nhanya will confirm your session details. Questions: 03 8595 9012 or hello@nhanya.org.au.\n\nRun by Nhanya Foundation (funded by Wyndham City Council), not TownWink. Please check the organiser's page for the latest details and bookings before you go: https://nhanya.org.au/strong-minds-strong-connections/",
  "dateTime": "2027-05-21T00:00:00.000Z",
  "location": "Werribee (venue confirmed when you register)",
  "ageGroups": [
   "teens",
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
  const now = new Date().toISOString(); const name = ''; // no 'Organized by': these are run by others
  return { eventId: randomUUID(), clubId: club.clubId, title: e.title, description: e.description, dateTime,
    location: e.location, ageGroups: e.ageGroups || [], createdBy: owner.userId, creatorName: name,
    organizers: { [owner.userId]: { name, nominatedAt: now } }, volunteerTasks: [], volunteers: {}, rsvps: {}, discussions: [],
    parentEventId: null, recurrencePattern: 'none', recurrenceEndDate: null, isRecurringInstance: false,
    createdAt: now, updatedAt: now, ...extra };
};

let added = 0; let tagged = 0; let cleared = 0;
for (const e of events) {
  const dates = e.recurrencePattern === 'weekly' ? weeklyDates(e.dateTime, e.recurrenceEndDate) : [e.dateTime];
  if (seen.has(`${e.title}|${dates[0]}`)) {
    // Already added earlier: remove the "Organized by" name, since these are run by other organisations.
    const named = existing.filter((x) => x.title === e.title && x.creatorName);
    if (named.length) console.log(`  ${apply ? 'clear organiser' : 'would clear organiser'}: ${e.title} (${named.length})`);
    if (apply) for (const x of named) {
      await db.send(new UpdateCommand({ TableName: T('bookclub-events'), Key: { clubId: x.clubId, eventId: x.eventId },
        UpdateExpression: 'SET creatorName = :e, organizers = :o, updatedAt = :u',
        ExpressionAttributeValues: { ':e': '', ':o': { [x.createdBy]: { name: '', nominatedAt: x.createdAt } }, ':u': new Date().toISOString() } }));
    }
    cleared += named.length;
    // Fill in age tags on any occurrence that doesn't have them yet.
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
console.log(`${apply ? 'Added' : 'Would add'} ${added} activity entries, ${apply ? 'tagged' : 'would tag'} ${tagged} existing, ${apply ? 'cleared' : 'would clear'} organiser on ${cleared}.${apply ? '' : ' Re-run with --apply to write.'}`);
JS
node seed.mjs "$@"

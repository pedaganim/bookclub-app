#!/usr/bin/env node
/**
 * Link checker — tests links without the UI.
 *
 * 1. Reads the React Router table in src/App.tsx (paths, redirects, auth guards).
 * 2. Collects every internal link in src/ (<Link to>, navigate(), href) plus
 *    public/sitemap.xml, and works out where each one actually lands for:
 *      - a logged-out visitor
 *      - a signed-in user who isn't in any neighbourhood
 *      - a signed-in neighbourhood member
 * 3. Fetches every external http(s) URL in src/ and the Wyndham seed data and
 *    reports the HTTP status.
 *
 * Usage:  node scripts/check-links.js [--no-external]
 * Exits 1 if any problem is found.
 */
/* eslint-disable no-console, no-template-curly-in-string */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const SEED = path.join(ROOT, '..', 'backend', 'scripts', 'seed-wyndham.js');
const SITE = 'https://townwink.com';
const checkExternal = !process.argv.includes('--no-external');

// ---------- 1. Route table ----------
function libraryConfigSlugs() {
  const cfg = fs.readFileSync(path.join(SRC, 'config', 'libraryConfig.ts'), 'utf8');
  return [...cfg.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
}

function parseRoutes() {
  const app = fs.readFileSync(path.join(SRC, 'App.tsx'), 'utf8');
  const routes = [];
  // Each <Route ... /> or <Route ...>...</Route> block.
  const re = /<Route\b([\s\S]*?)(?:\/>|<\/Route>)/g;
  let m;
  while ((m = re.exec(app))) {
    const block = m[1];
    const lit = block.match(/path="([^"]+)"/);
    const tpl = block.match(/path=\{`([^`]+)`\}/);
    let paths = [];
    if (lit) paths = [lit[1]];
    else if (tpl && tpl[1].includes('${cfg.slug}')) {
      paths = libraryConfigSlugs().filter((s) => s !== 'lost-found').map((s) => tpl[1].replace('${cfg.slug}', s));
    } else continue;
    const nav = block.match(/<Navigate\s+to="([^"]+)"/);
    let guard = 'public';
    if (/ClubProtectedRoute/.test(block)) guard = 'club';
    else if (/ProtectedRoute/.test(block)) guard = 'auth';
    for (const p of paths) routes.push({ path: p, redirect: nav ? nav[1] : null, guard });
  }
  return routes;
}

// React Router v6-style ranking: static > dynamic > splat.
function score(routePath) {
  return routePath.split('/').filter(Boolean).reduce((s, seg) => {
    if (seg === '*') return s - 2;
    if (seg.startsWith(':')) return s + 3;
    return s + 10;
  }, 0);
}
function toRegex(routePath) {
  const body = routePath
    .split('/')
    .map((seg) => (seg === '*' ? '.*' : seg.startsWith(':') ? '[^/]+' : seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('/');
  return new RegExp(`^${body === '' ? '/' : body}/?$`);
}
function match(routes, url) {
  const p = url.split(/[?#]/)[0] || '/';
  const hits = routes.filter((r) => toRegex(r.path).test(p));
  if (!hits.length) return null;
  return hits.sort((a, b) => score(b.path) - score(a.path))[0];
}

// Path constants used in links (e.g. FEATURED_ACTIVITIES_PATH), read from src/config.
function pathConstants() {
  const out = {};
  const dir = path.join(SRC, 'config');
  for (const f of fs.readdirSync(dir)) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    const simple = {};
    for (const m of text.matchAll(/export const (\w+)\s*=\s*'([^']*)'/g)) simple[m[1]] = m[2];
    Object.assign(out, simple);
    for (const m of text.matchAll(/export const (\w+)\s*=\s*`([^`]*)`/g)) {
      out[m[1]] = m[2].replace(/\$\{(\w+)\}/g, (_, k) => simple[k] ?? out[k] ?? k);
    }
  }
  return out;
}
const CONSTANTS = pathConstants();

// Where ClubProtectedRoute sends people without neighbourhood access (read from the component).
function clubGuardFallback() {
  const src = fs.readFileSync(path.join(SRC, 'components', 'ClubProtectedRoute.tsx'), 'utf8');
  const lit = src.match(/!canAccessClubs[\s\S]*?<Navigate\s+to="([^"]+)"/);
  if (lit) return lit[1];
  const ref = src.match(/!canAccessClubs[\s\S]*?<Navigate\s+to=\{(\w+)\}/);
  return (ref && CONSTANTS[ref[1]]) || '/library';
}
const CLUB_FALLBACK = clubGuardFallback();

// Mirrors ProtectedRoute (-> /login) and ClubProtectedRoute (-> CLUB_FALLBACK when no club access).
const PERSONAS = {
  visitor: { loggedIn: false, clubAccess: false },
  noClub: { loggedIn: true, clubAccess: false },
  member: { loggedIn: true, clubAccess: true },
};
function resolve(routes, url, persona) {
  const trail = [url];
  let cur = url;
  for (let i = 0; i < 10; i += 1) {
    const r = match(routes, cur);
    let next = null;
    if (!r) next = '/login';
    else if (r.redirect) next = r.redirect;
    else if (r.guard === 'club' && !persona.clubAccess) next = CLUB_FALLBACK;
    else if ((r.guard === 'auth' || r.guard === 'club') && !persona.loggedIn) next = '/login';
    else return { final: cur, trail, route: r };
    if (next === cur) return { final: cur, trail, route: r, loop: true };
    trail.push(next);
    cur = next;
  }
  return { final: cur, trail, loop: true };
}

// ---------- 2. Collect links ----------
function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) {
      if (f === '__tests__' || f === 'node_modules') continue;
      walk(full, out);
    } else if (/\.(tsx?|jsx?)$/.test(f) && !/\.test\./.test(f)) out.push(full);
  }
  return out;
}

// Fill template params with realistic samples: a category after /library/, else a slug/id.
const normaliseTemplate = (s) =>
  s.replace(/(\/(?:my-)?library\/)\$\{(?:[^{}]|\{[^}]*\})*\}/g, '$1books')
    .replace(/\$\{(?:[^{}]|\{[^}]*\})*\}/g, 'wyndham');

function collectInternal() {
  const links = [];
  for (const file of walk(SRC)) {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      const where = `${path.relative(ROOT, file)}:${i + 1}`;
      const add = (url) => {
        if (url.startsWith('/') && !url.startsWith('//')) links.push({ url: normaliseTemplate(url), where });
      };
      // to="/x", href="/x"
      for (const m of line.matchAll(/\b(?:to|href)="(\/[^"]*)"/g)) add(m[1]);
      // to={...}: string/template literals and path constants inside (covers ternaries)
      for (const m of line.matchAll(/\bto=\{(.*?)\}(?=\s*(?:$|>|\/>|\w+=))/g)) {
        for (const s of m[1].matchAll(/["'`](\/[^"'`]*)["'`]/g)) add(s[1]);
        for (const c of m[1].matchAll(/\b([A-Z][A-Z0-9_]+)\b/g)) if (CONSTANTS[c[1]]) add(CONSTANTS[c[1]]);
      }
      // navigate('/x') / navigate(`/x`) / navigate(CONSTANT)
      for (const m of line.matchAll(/navigate\(\s*["'`](\/[^"'`]*)["'`]/g)) add(m[1]);
      for (const m of line.matchAll(/navigate\(\s*([A-Z][A-Z0-9_]+)/g)) if (CONSTANTS[m[1]]) add(CONSTANTS[m[1]]);
    });
  }
  // de-dupe identical url+where
  const seen = new Set();
  return links.filter((l) => (seen.has(l.url + l.where) ? false : seen.add(l.url + l.where)));
}

function collectSitemap() {
  const xml = fs.readFileSync(path.join(ROOT, 'public', 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => ({
    url: m[1].replace(SITE, '') || '/',
    where: 'public/sitemap.xml',
  }));
}

function collectExternal() {
  const urls = new Map();
  const files = [...walk(SRC), SEED].filter((f) => fs.existsSync(f));
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/https?:\/\/[^\s"'`<>)\\]+/g)) {
      const u = m[0].replace(/[.,;:!?]+$/, '');
      if (/localhost|127\.0\.0\.1|example\.com|\$\{|schemas\.|w3\.org|googleapis\.com\/auth|amazonaws\.com|amazoncognito|cognito/.test(u)) continue;
      if (!urls.has(u)) urls.set(u, path.relative(path.join(ROOT, '..'), file));
    }
  }
  return [...urls].map(([url, where]) => ({ url, where }));
}

async function fetchStatus(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (link-checker)', Accept: 'text/html,*/*' },
    });
    return { status: res.status, finalUrl: res.url };
  } catch (e) {
    return { status: 0, error: e.name === 'AbortError' ? 'timeout' : e.message };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- 3. Report ----------
(async () => {
  const routes = parseRoutes();
  const problems = [];

  // Duplicate route paths make matching ambiguous.
  const byPath = {};
  routes.forEach((r) => (byPath[r.path] = (byPath[r.path] || 0) + 1));
  Object.entries(byPath).filter(([, n]) => n > 1).forEach(([p]) =>
    problems.push(`DUPLICATE ROUTE  ${p} is declared more than once in App.tsx`));
  routes.filter((r) => r.redirect && r.redirect === r.path).forEach((r) =>
    problems.push(`SELF-REDIRECT    ${r.path} redirects to itself`));

  const internal = [...collectInternal(), ...collectSitemap()];
  const unique = [...new Set(internal.map((l) => l.url))].sort();

  console.log(`\nInternal links: ${unique.length} unique targets from ${internal.length} references\n`);
  console.log('target'.padEnd(46), 'visitor'.padEnd(26), 'signed-in, no club'.padEnd(26), 'member');
  for (const url of unique) {
    const res = Object.fromEntries(Object.entries(PERSONAS).map(([k, p]) => [k, resolve(routes, url, p)]));
    const cell = (r) => (r.final === url ? 'ok' : `-> ${r.final}`) + (r.loop ? ' (loop)' : '');
    console.log(url.padEnd(46), cell(res.visitor).padEnd(26), cell(res.noClub).padEnd(26), cell(res.member));

    const refs = internal.filter((l) => l.url === url).map((l) => l.where);
    const refList = refs.slice(0, 4).join(', ') + (refs.length > 4 ? ` (+${refs.length - 4} more)` : '');
    if (!match(routes, url) || (res.member.final === '/login' && url !== '/login')) {
      problems.push(`NO SUCH PAGE     ${url} -> ends at ${res.member.final} even for members  [${refList}]`);
    } else if (res.member.loop || res.visitor.loop) {
      problems.push(`REDIRECT LOOP    ${url}  [${refList}]`);
    } else if (res.noClub.final === '/library' && url !== '/library' && !url.startsWith('/library')) {
      problems.push(`BOUNCES TO LIB   ${url} -> /library for signed-in users with no neighbourhood (and visitors)  [${refList}]`);
    }
    if (refs.includes('public/sitemap.xml') && res.visitor.final !== url) {
      problems.push(`SITEMAP          ${url} is in the sitemap but a logged-out visitor (Google) lands on ${res.visitor.final}`);
    }
  }

  if (checkExternal) {
    const ext = collectExternal();
    console.log(`\nExternal links: ${ext.length}\n`);
    const results = [];
    const queue = [...ext];
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const item = queue.shift();
        // eslint-disable-next-line no-await-in-loop
        results.push({ ...item, ...(await fetchStatus(item.url)) });
      }
    }));
    results.sort((a, b) => a.url.localeCompare(b.url));
    const warnings = [];
    for (const r of results) {
      const ok = r.status >= 200 && r.status < 400;
      // 403/429 usually means the site blocks automated requests, not a dead link.
      const botBlocked = r.status === 403 || r.status === 429;
      console.log(`${ok ? 'ok  ' : botBlocked ? 'WARN' : 'FAIL'} ${String(r.status || r.error).padEnd(8)} ${r.url}`);
      if (botBlocked) warnings.push(`${r.status} ${r.url} (site blocks automated checks; open it in a browser to confirm)`);
      else if (!ok) problems.push(`EXTERNAL ${String(r.status || r.error).padEnd(7)} ${r.url}  [${r.where}]`);
    }
    if (warnings.length) {
      console.log(`\n${warnings.length} warning(s):`);
      warnings.forEach((w) => console.log(`  - ${w}`));
    }
  }

  console.log(`\n${problems.length ? `${problems.length} problem(s):` : 'No problems found.'}`);
  problems.forEach((p) => console.log(`  - ${p}`));
  process.exit(problems.length ? 1 : 0);
})();

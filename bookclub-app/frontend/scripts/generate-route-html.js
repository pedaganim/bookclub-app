const fs = require('fs');
const path = require('path');

const SITE_ORIGIN = process.env.REACT_APP_DOMAIN
  ? `https://${process.env.REACT_APP_DOMAIN}`
  : 'https://townwink.com';

const API_BASE = process.env.REACT_APP_API_URL || 'https://api.townwink.com';
const BRAND_NAME = process.env.REACT_APP_BRAND_NAME || 'TownWink';
const FEATURED_NEIGHBOURHOODS = ['wyndham'];

// Public routes matching public/sitemap.xml so S3/CloudFront can serve HTTP 200
// with accurate route-specific meta tags and canonical URLs for crawlers and link previews.
const PUBLIC_ROUTES = [
  {
    route: 'neighbourhoods/wyndham/activities',
    title: `Wyndham Activities — ${BRAND_NAME}`,
    description:
      'Discover free and local family activities, kids holiday programs, sports, and neighbourhood gatherings in Wyndham.',
  },
  {
    route: 'library',
    title: `Browse Library — ${BRAND_NAME}`,
    description:
      'Browse books, toys, tools, games, and more shared by neighbours in your local community library.',
  },
  {
    route: 'library/books',
    title: `Community Books — ${BRAND_NAME}`,
    description: 'Discover and borrow books shared by readers in your neighbourhood.',
  },
  {
    route: 'library/toys',
    title: `Community Toy Library — ${BRAND_NAME}`,
    description: 'Borrow and share toys with local families in your neighbourhood.',
  },
  {
    route: 'library/tools',
    title: `Community Tool Library — ${BRAND_NAME}`,
    description: 'Borrow handy DIY and garden tools from neighbours around the corner.',
  },
  {
    route: 'library/games',
    title: `Board Games & Puzzles — ${BRAND_NAME}`,
    description: 'Borrow board games and puzzles shared by local families.',
  },
  {
    route: 'library/clothing',
    title: `Community Clothing Share — ${BRAND_NAME}`,
    description: 'Share and borrow kids and seasonal clothing with your neighbourhood.',
  },
  {
    route: 'library/misc',
    title: `More Shared Items — ${BRAND_NAME}`,
    description: 'Explore everyday items shared by neighbours in your community.',
  },
  {
    route: 'library/lost-found',
    title: `Lost & Found — ${BRAND_NAME}`,
    description: 'Report and reclaim lost items within your local neighbourhood.',
  },
  {
    route: 'about',
    title: `About — ${BRAND_NAME}`,
    description: `Learn how ${BRAND_NAME} connects neighbours through local activities and shared libraries.`,
  },
  {
    route: 'about/blogs',
    title: `Community Blog — ${BRAND_NAME}`,
    description: 'Guides and tips for neighbourhood sharing, book swaps, and local community building.',
  },
  {
    route: 'about/blogs/how-to-host-a-no-cost-book-swap',
    title: `How to Host a No-Cost Book Swap — ${BRAND_NAME}`,
    description: 'Step-by-step guide to hosting a fun, zero-cost neighbourhood book swap.',
  },
  {
    route: 'about/blogs/starter-rules-for-club-swaps',
    title: `Starter Rules for Neighbourhood Swaps — ${BRAND_NAME}`,
    description: 'Simple, friendly guidelines to keep your local sharing group running smoothly.',
  },
  {
    route: 'about/blogs/declutter-your-shelf-10-tips',
    title: `Declutter Your Shelf: 10 Tips — ${BRAND_NAME}`,
    description: 'Ten practical tips to declutter your bookshelves and share great reads with neighbours.',
  },
  {
    route: 'contact',
    title: `Contact Us — ${BRAND_NAME}`,
    description: `Get in touch with the ${BRAND_NAME} team or request a new neighbourhood.`,
  },
  {
    route: 'privacy',
    title: `Privacy Policy — ${BRAND_NAME}`,
    description: `Read the ${BRAND_NAME} privacy policy.`,
  },
  {
    route: 'terms',
    title: `Terms of Service — ${BRAND_NAME}`,
    description: `Read the ${BRAND_NAME} terms of service.`,
  },
];

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function buildRouteHtml(baseHtml, { route, title, description, jsonLd }) {
  const canonicalUrl = `${SITE_ORIGIN}/${route}`;
  const safeTitle = escapeAttr(title);
  const safeDesc = escapeAttr(description);
  const safeUrl = escapeAttr(canonicalUrl);

  let html = baseHtml;
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}"/>`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${safeTitle}"/>`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}"/>`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${safeUrl}"/>`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${safeTitle}"/>`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}"/>`
  );

  const canonicalTag = `<link rel="canonical" href="${safeUrl}"/>`;
  if (/<link\s+rel="canonical"[^>]*>/i.test(html)) {
    html = html.replace(/<link\s+rel="canonical"[^>]*>/i, canonicalTag);
  } else {
    html = html.replace(/<\/head>/i, `${canonicalTag}</head>`);
  }

  if (jsonLd) {
    const ldTag = `<script id="seo-json-ld" type="application/ld+json">${safeJsonLd(jsonLd)}</script>`;
    html = html.replace(/<\/head>/i, `${ldTag}</head>`);
  }

  return html;
}

async function fetchJsonWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPublicActivityRoutes() {
  if (process.env.SKIP_SEO_API_FETCH === 'true' || typeof fetch !== 'function') {
    return [];
  }

  const routes = [];
  for (const slug of FEATURED_NEIGHBOURHOODS) {
    const resolved = await fetchJsonWithTimeout(`${API_BASE}/clubs/resolve/${slug}`);
    const club = resolved?.data?.club;
    if (!club?.clubId || club.isPrivate) continue;

    const eventsPayload = await fetchJsonWithTimeout(`${API_BASE}/clubs/${club.clubId}/events`);
    const events = Array.isArray(eventsPayload?.data) ? eventsPayload.data : [];
    const clubName = club.name ? club.name.charAt(0).toUpperCase() + club.name.slice(1) : slug;

    for (const evt of events) {
      if (!evt?.eventId || !evt?.title) continue;
      // Only allow URL-safe event IDs
      if (!/^[a-zA-Z0-9_-]+$/.test(String(evt.eventId))) continue;
      const route = `neighbourhoods/${slug}/activities/${evt.eventId}`;
      const rawDesc = String(evt.description || '');
      const runByMatch = rawDesc.match(/Run by\s+([^.\n]+?),\s*not\s+TownWink/i);
      const urlMatch = rawDesc.match(/https?:\/\/[^\s)>"']+/i);
      const externalOrganizer = String(evt.organizerName || (runByMatch ? runByMatch[1] : '') || '').trim();
      const externalUrl = String(evt.externalUrl || (runByMatch && urlMatch ? urlMatch[0].replace(/[.,;:]+$/, '') : '') || '').trim();
      const isExternal = Boolean(evt.isExternal || externalOrganizer || externalUrl);
      const organizerName = isExternal ? externalOrganizer : String(evt.creatorName || '').trim();
      const isFree = /^\s*FREE\b/i.test(rawDesc) || /\bfree\b/i.test(rawDesc);

      const desc = (rawDesc || `Join ${evt.title} in ${clubName} on ${BRAND_NAME}.`)
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 260);
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: evt.title,
        startDate: evt.dateTime,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        description: desc,
        url: `${SITE_ORIGIN}/${route}`,
      };
      if (isFree) {
        jsonLd.isAccessibleForFree = true;
      }
      if (evt.location) {
        jsonLd.location = {
          '@type': 'Place',
          name: evt.location,
          address: evt.location,
        };
      }
      if (organizerName) {
        jsonLd.organizer = {
          '@type': isExternal ? 'Organization' : 'Person',
          name: organizerName,
        };
      }
      if (externalUrl) {
        jsonLd.offers = {
          '@type': 'Offer',
          url: externalUrl,
          ...(isFree ? { price: '0', priceCurrency: 'AUD' } : {}),
        };
      }
      routes.push({
        route,
        title: `${evt.title} — ${clubName} Activities — ${BRAND_NAME}`,
        description: desc,
        jsonLd,
        lastmod: (evt.updatedAt || evt.createdAt || new Date().toISOString()).slice(0, 10),
      });
    }
  }
  return routes;
}

function appendRoutesToSitemap(buildDir, dynamicRoutes) {
  if (!dynamicRoutes.length) return;
  const sitemapPath = path.join(buildDir, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) return;

  let xml = fs.readFileSync(sitemapPath, 'utf8');
  const entries = dynamicRoutes
    .map(
      (r) => `  <url>
    <loc>${SITE_ORIGIN}/${r.route}</loc>
    <lastmod>${r.lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`
    )
    .join('\n');

  xml = xml.replace(/<\/urlset>\s*$/i, `${entries}\n</urlset>\n`);
  fs.writeFileSync(sitemapPath, xml, 'utf8');
  console.log(`🗺️ Added ${dynamicRoutes.length} public activity URLs to build/sitemap.xml`);
}

async function generateRouteHtmlFiles(buildDir) {
  const indexPath = path.join(buildDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Build index.html not found at ${indexPath}`);
  }
  const baseHtml = fs.readFileSync(indexPath, 'utf8');

  const dynamicActivityRoutes = await fetchPublicActivityRoutes();
  const allRoutes = [...PUBLIC_ROUTES, ...dynamicActivityRoutes];

  for (const entry of allRoutes) {
    const outDir = path.join(buildDir, entry.route);
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, buildRouteHtml(baseHtml, entry), 'utf8');
  }

  appendRoutesToSitemap(buildDir, dynamicActivityRoutes);

  // Write manifest of generated routes for extensionless S3 object uploads
  const manifestPath = path.join(buildDir, '.seo-routes.txt');
  fs.writeFileSync(manifestPath, `${allRoutes.map((r) => r.route).join('\n')}\n`, 'utf8');
  console.log(
    `🌐 Generated static SEO HTML for ${allRoutes.length} public routes (${PUBLIC_ROUTES.length} static + ${dynamicActivityRoutes.length} activities)`
  );
}

if (require.main === module) {
  const buildDir = path.resolve(__dirname, '..', 'build');
  generateRouteHtmlFiles(buildDir).catch((err) => {
    console.error('❌ Failed to generate route HTML:', err);
    process.exit(1);
  });
}

module.exports = {
  PUBLIC_ROUTES,
  buildRouteHtml,
  fetchPublicActivityRoutes,
  generateRouteHtmlFiles,
};

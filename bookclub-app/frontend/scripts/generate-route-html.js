const fs = require('fs');
const path = require('path');

const SITE_ORIGIN = process.env.REACT_APP_DOMAIN
  ? `https://${process.env.REACT_APP_DOMAIN}`
  : 'https://townwink.com';

const BRAND_NAME = process.env.REACT_APP_BRAND_NAME || 'TownWink';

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

function buildRouteHtml(baseHtml, { route, title, description }) {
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
  return html;
}

function generateRouteHtmlFiles(buildDir) {
  const indexPath = path.join(buildDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Build index.html not found at ${indexPath}`);
  }
  const baseHtml = fs.readFileSync(indexPath, 'utf8');

  for (const entry of PUBLIC_ROUTES) {
    const outDir = path.join(buildDir, entry.route);
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, 'index.html');
    fs.writeFileSync(outFile, buildRouteHtml(baseHtml, entry), 'utf8');
  }

  // Write manifest of generated routes for extensionless S3 object uploads
  const manifestPath = path.join(buildDir, '.seo-routes.txt');
  fs.writeFileSync(manifestPath, `${PUBLIC_ROUTES.map((r) => r.route).join('\n')}\n`, 'utf8');
  console.log(`🌐 Generated static SEO HTML for ${PUBLIC_ROUTES.length} public routes`);
}

if (require.main === module) {
  const buildDir = path.resolve(__dirname, '..', 'build');
  generateRouteHtmlFiles(buildDir);
}

module.exports = { PUBLIC_ROUTES, buildRouteHtml, generateRouteHtmlFiles };

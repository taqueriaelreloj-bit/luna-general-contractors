import {readFile, writeFile, readdir} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const auditAssetVersion = '20261207-page-corrections-1';
export const fenceConcreteSelection = 'Fence-post footings need a project-specific mix, size, placement and curing plan based on the post system, soil and expected loads. Confirm the selected system instructions and site requirements before installation.';
export const fenceConcreteCoverage = 'Confirm the selected mix and post-system documentation. Material strength values do not establish the capacity or service life of an unspecified fence footing.';
export const paintingSelection = 'This reference is for interior surfaces only. Exterior work requires a coating approved for the exposure and substrate. Select sheen, preparation, primer and repair boundaries for the actual surface before ordering.';

export const reviewSummaryEn = 'Based on 40 reviews · Checked Dec. 7, 2026';
export const reviewSummaryEs = 'Basado en 40 reseñas · Verificado el 7 de diciembre de 2026';
// Business hours confirmed by the owner on December 7, 2026 (matches Google Business Profile).
export const businessHoursEn = 'Mon–Sat 8:00 AM–9:00 PM · Sun closed';
export const businessHoursEs = 'Lun–Sáb 8:00 AM–9:00 PM · Dom cerrado';
const shortDescriptions = {
  'fireplace-framing-wood-slat-paneling-mansfield.html': 'Mansfield, TX fireplace feature wall by Luna General Contractors: wood framing, electric fireplace installation and modern wood slat paneling.',
  'luxury-master-bathroom-remodel-midlothian.html': 'Master bathroom remodel in Midlothian, TX: custom walk-in shower, frameless glass, dual vanities, decorative tile and updated lighting.',
  'north-richland-hills.html': 'Roofing, remodeling, restoration and commercial construction in North Richland Hills, TX. Call Luna at (817) 784-5998 for a free estimate.'
};
const shortTitles = {
  'commercial.html': 'Commercial Construction & Build-Outs DFW | Luna',
  'roofing.html': 'Roof Repair & Replacement in Dallas-Fort Worth | Luna',
  'flooring.html': 'Flooring Installation DFW: LVP, Hardwood & Tile | Luna',
  'black-white-patterned-kitchen-backsplash-grand-prairie.html': 'Black & White Patterned Backsplash, Grand Prairie | Luna',
  'fireplace-framing-wood-slat-paneling-mansfield.html': 'Fireplace & Wood Slat Wall Paneling, Mansfield TX | Luna',
  'gray-subway-metallic-accent-backsplash-midlothian.html': 'Gray Subway Backsplash, Metallic Accents, Midlothian | Luna',
  'north-richland-hills-general-contractor.html': 'General Contractor Services, North Richland Hills TX | Luna'
};
const galleryFooter = `<footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand" href="index.html"><span class="brand-moon" aria-hidden="true"></span><span class="brand-copy"><strong>LUNA</strong><small>GENERAL CONTRACTORS</small><em>Roofing • Remodeling • Restoration</em></span></a>
        <p>Quality construction and restoration for homes and businesses across Dallas–Fort Worth.</p>
        <small>© Luna General Contractors. All rights reserved.</small>
      </div>
      <div><h3>Services</h3><a href="roofing.html">Roofing</a><a href="kitchens.html">Kitchens</a><a href="bathrooms.html">Bathrooms</a><a href="flooring.html">Flooring</a><a href="mitigation.html">Mitigation</a><a href="commercial.html">Commercial</a></div>
      <div><h3>Company</h3><a href="projects.html">Projects</a><a href="reviews.html">Reviews</a><a href="service-areas.html">Service Areas</a><a href="es.html" lang="es">Español</a><a href="index.html#estimate-form">Free Estimate</a></div>
      <div><h3>Contact</h3><a href="tel:+18177845998">(817) 784-5998</a><a href="mailto:lunabestcontractors@gmail.com">lunabestcontractors@gmail.com</a><span>Dallas–Fort Worth, TX</span><span class="footer-hours">${businessHoursEn}</span><a href="privacy.html">Privacy Notice</a></div>
    </div>
  </footer>`;

// Audit corrections from December 7, 2026. Each step is idempotent.
function correctDecember2026(source, file) {
  let html = source;
  const spanish = /<html\b[^>]*lang=["']es(?:-[^"']*)?["']/i.test(html);
  // One canonical Nextdoor business URL (the /pages/ form only redirects).
  html = html.replaceAll('https://nextdoor.com/pages/luna-general-contractors-grand-prairie-tx/', 'https://nextdoor.com/page/luna-general-contractors-grand-prairie-tx/');
  // Search results cut titles near 60 characters; keep the brand but shorten it on long titles.
  html = html.replace(/<title>([^<]*?) \| Luna General Contractors<\/title>/, (all, lead) =>
    all.length - '<title></title>'.length > 60 ? `<title>${lead} | Luna</title>` : all);
  if (shortTitles[file]) html = html.replace(/<title>[^<]*<\/title>/, `<title>${shortTitles[file]}</title>`);
  const description = shortDescriptions[file];
  if (description) {
    html = html.replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")/g, `$1${description}$2`);
  }
  // City hubs (allen.html) and their *-general-contractor.html pages shared one H1.
  // Match the H1 to the distinct "General Contractor Services in ..." title.
  if (file.endsWith('-general-contractor.html')) {
    html = html.replace(/<h1>General Contractor in ([^<]+), TX<\/h1>/, '<h1>General Contractor Services in $1, TX</h1>');
  }
  // Let Google show large image previews on every indexable page.
  html = html.replace(/<meta name="robots" content="index, follow"\s*\/?>/, '<meta name="robots" content="index, follow, max-image-preview:large">');
  // Pages shared on social media need their own preview tags.
  if ((file === 'gallery.html' || file === 'privacy.html') && !/property="og:title"/.test(html)) {
    const attr = value => String(value).replace(/&/g, '&amp;').replace(/&amp;(amp|lt|gt|quot|#\d+);/g, '&$1;').replace(/"/g, '&quot;');
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const summary = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    const url = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    if (title && summary && url) {
      const tags = [
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="Luna General Contractors">`,
        `<meta property="og:title" content="${attr(title)}">`,
        `<meta property="og:description" content="${attr(summary)}">`,
        `<meta property="og:url" content="${url}">`
      ];
      if (!/property="og:image"/.test(html)) tags.push('<meta property="og:image" content="https://lunageneralcontractors.com/assets/images/illustrations/homepage/homepage-property-hero-representative-v1.webp">');
      if (!/name="twitter:card"/.test(html)) tags.push('<meta name="twitter:card" content="summary_large_image">');
      html = html.replace(/(<link rel="canonical" href="[^"]*"\s*\/?>)/, `$1\n  ${tags.join('\n  ')}`);
    }
  }
  // The lightbox image is filled in by script.js when a photo opens; give it
  // a meaningful placeholder alt and size until then.
  if (file === 'gallery.html') {
    html = html.replace('<img class="general-gallery__lightbox-image" data-general-gallery-lightbox-image alt="" decoding="async">',
      '<img class="general-gallery__lightbox-image" data-general-gallery-lightbox-image alt="Selected gallery image" width="1280" height="853" decoding="async">');
  }
  if (file === 'gallery.html') html = html.replace(/<footer>\s*<\/footer>/, galleryFooter);
  html = html.replace(/<footer\b[\s\S]*?<\/footer>/, footer => {
    if (footer.includes('footer-hours')) return footer;
    if (spanish && !footer.includes('mailto:')) {
      footer = footer.replace(/(<a href="tel:\+18177845998">[^<]*<\/a>)/, '$1<a href="mailto:lunabestcontractors@gmail.com">lunabestcontractors@gmail.com</a>');
    }
    return footer.replace(/(Dallas–Fort Worth, TX<\/span>)/, `$1<span class="footer-hours">${spanish ? businessHoursEs : businessHoursEn}</span>`);
  });
  return html;
}

// Apply only known audit corrections, preserving authored markup and all imagery.
// This pass is also run after the full site build so legacy templates cannot undo it.
export function correctPage(source, file) {
  let html = source;
  const spanish = /<html\b[^>]*lang=["']es(?:-[^"']*)?["']/i.test(html);
  // Legacy articles repeat their hero summary immediately above the first section.
  html = html.replace(/<p class="seo-article-lead">([^<]+)<\/p>/g, (paragraph, text) =>
    html.includes(`<p>${text}</p>`) ? '' : paragraph);
  html = html.replace(/(<p class="sg-eyebrow">)([^<]+) \/ ([^<]+), Texas(<\/p><h2 id="sg-title">)([^<]+)(<\/h2>)/g,
    (all, open, service, city, middle, title, close) => city === 'Dallas–Fort Worth' ? all : `${open}${service} / ${city}, Texas${middle}${service} in ${city}: planning the work${close}`);
  html = html.replace(/(<p>)For ([^<]+), this guide focuses on ([^<]+)\. Use it to discuss the conditions at your property and compare the proposed work\.<\/p>/g,
    (_, open, context, topic) => `${open}Planning ${context}? ${topic.charAt(0).toUpperCase()+topic.slice(1)}. Use the guidance below to review the proposed work and the conditions at your property.</p>`);

  const guide = html.match(/<div class="sg-brief">([\s\S]*?)<\/div>/)?.[1] || '';
  const guideParagraphs = new Set([...guide.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1]));
  html = html.replace(/(<h2>Local [^<]+ Services<\/h2>)((?:\s*<p>[^<]+<\/p>){1,2})/g, (_, heading, paragraphs) =>
    heading + paragraphs.replace(/\s*<p>([^<]+)<\/p>/g, (paragraph, text) => guideParagraphs.has(text) ? '' : paragraph));

  html = html.replace(/<form\b[^>]*>[\s\S]*?<\/form>/g, form => {
    if (!/(?:class="[^"]*\bestimate-form\b|id="estimate-form"|action="https:\/\/formspree\.io\/)/.test(form)) return form;
    form = form.replace(/<input\b[^>]*\bname="phone"[^>]*>/g, input =>
      /\btype=/.test(input) ? input.replace(/\btype="(?:text|tel)"/, 'type="tel"') : input.replace('<input', '<input type="tel"'));
    form = form.replace(/<input\b[^>]*\bname="address"[^>]*>/g, input => input.replace(/\srequired(?:=(?:"[^"]*"|'[^']*'|[^\s>]+))?/g, '').replace('placeholder="Project Address*"', 'placeholder="Project Address (Optional)"'));
    form = form.replace(/(<label(?:\s[^>]*)?>)(Project [Aa]ddress|Dirección del proyecto)(\s*<input)/g,
      (_, open, label, input) => `${open}${label} ${spanish ? '(Opcional)' : '(Optional)'}${input}`);
    if (!/href="privacy\.html(?:#[^"]*)?"/.test(form)) {
      const notice = spanish ? 'Cómo usamos su información y sus fotos: <a href="privacy.html">Aviso de privacidad</a>.' : 'How we use your contact information and photos: <a href="privacy.html">Privacy notice</a>.';
      form = form.replace('</form>', `<small class="form-privacy">${notice}</small></form>`);
    }
    return form;
  });
  // Include the heading when a legacy estimate card is the anchor destination.
  html = html.replace(/<aside\b([^>]*)>([\s\S]*?)<\/aside>/g, (aside, attributes, contents) => {
    if (/\bid=/.test(attributes) || !/<form\b[^>]*\bid="estimate-form"/.test(contents)) return aside;
    const body = contents.replace(/(<form\b[^>]*?)\s+id="estimate-form"/, '$1');
    return `<aside${attributes} id="estimate-form">${body}</aside>`;
  });

  html = html.replaceAll('Water extraction, drying, mold remediation, fire and smoke damage.', 'Water extraction, structural drying and reconstruction of water-damaged areas.')
    .replaceAll('Water • Fire • Storm damage', 'Water • Roofing • Storm damage')
    .replaceAll('Extracción de agua, secado, reparación por moho y restauración por fuego o humo.', 'Extracción de agua, secado estructural y reconstrucción de áreas dañadas por agua.')
    .replaceAll('coordinated framing, waterproofing and inward drainage', 'coordinated framing, waterproofing and drainage details consistent with the selected waterproofing system')
    .replaceAll('https://www.lpcorp.com/pbs', 'https://www.lpcorp.com/products/siding-trim/product-specifications');
  if (file === 'fencing.html' || file.endsWith('-fencing.html')) {
    html = html.replaceAll('A driveway often uses a specified ready-mix order. Thickness, base, reinforcement, joints, curing and access must be designed for the project; a bag example is not a driveway design.', fenceConcreteSelection)
      .replaceAll('The selected supplier’s material terms apply. Published strength values do not guarantee that an installed slab will never crack.', fenceConcreteCoverage);
  }
  if (file === 'painting.html' || file.endsWith('-painting.html')) {
    html = html.replaceAll('Select sheen, primer where required, color samples and repair boundaries. A paint-and-primer label does not eliminate every separate primer step.', paintingSelection);
  }
  if (file === 'insurance-claims.html') {
    html = html.replaceAll('href="#damage-documentation">View Damage Documentation', 'href="#service-materials">Review Documentation Guidance');
  }
  // Google Maps profile verified on December 7, 2026: 5.0 from 40 reviews.
  html = html.replaceAll('Based on 39 reviews · Checked Nov. 10, 2026', reviewSummaryEn)
    .replaceAll('Based on 38 reviews', reviewSummaryEn)
    .replace(/\b(?:38|39) Reviews · View Profile/g, '40 Reviews · View Profile')
    .replace(/\b(?:38|39) reseñas · Ver perfil/g, '40 reseñas · Ver perfil')
    .replaceAll('Based on 39 Google reviews · Checked Nov. 10, 2026', 'Based on 40 Google reviews · Checked Dec. 7, 2026')
    .replaceAll('Based on 38 Google reviews', 'Based on 40 Google reviews · Checked Dec. 7, 2026')
    .replaceAll('Basado en 39 reseñas · Verificado el 10 de noviembre de 2026', reviewSummaryEs)
    .replaceAll('Basado en 38 reseñas', reviewSummaryEs)
    .replace(/("reviewCount"\s*:\s*)"(?:38|39)"/g, '$1"40"');
  if (file === 'reviews.html') {
    html = html.replaceAll('Source: Google →', 'Open Google profile →')
      .replaceAll('Source: Yelp →', 'Find Luna on Yelp →')
      .replaceAll('View 5 Yelp reviews →', 'Find Luna reviews on Yelp →')
      .replaceAll('View all Google reviews →', 'Open Google profile and reviews →')
      .replaceAll('Google shows 38 reviews for Luna General Contractors.', 'Google showed 40 reviews for Luna General Contractors when checked on December 7, 2026.')
      .replaceAll('Google showed 39 reviews for Luna General Contractors when checked on November 10, 2026.', 'Google showed 40 reviews for Luna General Contractors when checked on December 7, 2026.')
      .replaceAll('The source button on each card opens the original platform so visitors can verify the current rating and available review text.', 'Google buttons open the business profile; Yelp buttons open a business search. These are platform links, not direct links to individual reviews. Check the platform for the current rating and available review text.');
  }
  html = html.replaceAll('Roof Replacement Cost in Dallas', 'Roof Replacement Cost Factors in Dallas');
  if (file === 'roof-replacement-cost-dallas.html') {
    html = html.replaceAll('Roof Replacement Cost Dallas', 'Roof Replacement in Dallas');
  }
  html = html.replace(/(href="(?:\.\/|\/)?styles\.css)(?:\?[^"<>]*)?"/g, `$1?v=${auditAssetVersion}"`)
    .replace(/(src="(?:\.\/|\/)?script\.js)(?:\?[^"<>]*)?"/g, `$1?v=${auditAssetVersion}"`);
  return correctDecember2026(html, file);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const changed = [];
  for (const file of (await readdir(root)).filter(name => name.endsWith('.html')).sort()) {
    const path = resolve(root, file), before = await readFile(path, 'utf8'), after = correctPage(before, file);
    if (before !== after) {
      changed.push(file);
      if (!check) await writeFile(path, after);
    }
  }
  console.log(JSON.stringify({mode: check ? 'check' : 'apply', changed: changed.length, files: changed}));
  if (check && changed.length) process.exitCode = 1;
}

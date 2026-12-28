import { useEffect } from 'react';
import { SchoolAccount } from '../types';
import { initials } from './helpers';

export type SchoolBrandingMode = 'website' | 'student' | 'teacher';

function buildShortName(name: string, maxLen = 16): string {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (clean.length <= maxLen) return clean;
  const words = clean.split(' ');
  let out = '';
  for (const w of words) {
    const candidate = out ? `${out} ${w}` : w;
    if (candidate.length <= maxLen) {
      out = candidate;
    } else {
      break;
    }
  }
  return out || clean.slice(0, maxLen).trim();
}

function getThemeColor(school: SchoolAccount, mode: SchoolBrandingMode): string {
  if (mode === 'teacher') return '#5b21b6';
  if (school.themeAccent === 'indigo') return '#3730a3';
  if (school.themeAccent === 'violet') return '#5b21b6';
  return '#1d4ed8';
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, type?: string, sizes?: string): void {
  let selector = `link[rel="${rel}"]`;
  if (sizes) selector += `[sizes="${sizes}"]`;
  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (sizes) el.setAttribute('sizes', sizes);
    document.head.appendChild(el);
  }
  if (type) el.setAttribute('type', type);
  el.setAttribute('href', href);
}

function drawMonogramIcon(
  schoolName: string,
  size: number,
  bgColor: string,
  maskable = false
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Solid background (full bleed for maskable icons, rounded look handled by OS)
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle inner ring for polish
  const pad = maskable ? size * 0.18 : size * 0.08;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(2, size * 0.02);
  ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);

  // Crisp initials text
  const text = initials(schoolName);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(size * (maskable ? 0.34 : 0.4))}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, size / 2 + size * 0.02);

  return canvas.toDataURL('image/png');
}

function renderLogoIcon(
  logoUrl: string,
  schoolName: string,
  size: number,
  bgColor: string,
  maskable = false
): Promise<string> {
  return new Promise((resolve) => {
    const clean = (logoUrl || '').trim();
    if (!clean) {
      resolve(drawMonogramIcon(schoolName, size, bgColor, maskable));
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(drawMonogramIcon(schoolName, size, bgColor, maskable));
          return;
        }
        // Clean white backdrop so transparent or wide crests look crisp on home screens
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);

        // Safe-zone padding prevents Android adaptive circular crops from cutting the logo
        const padding = size * (maskable ? 0.18 : 0.08);
        const maxDraw = size - padding * 2;
        const scale = Math.min(maxDraw / img.naturalWidth, maxDraw / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;

        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        // Canvas tainted by CORS or unexpected decode issue
        resolve(drawMonogramIcon(schoolName, size, bgColor, maskable));
      }
    };
    img.onerror = () => {
      resolve(drawMonogramIcon(schoolName, size, bgColor, maskable));
    };
    img.src = clean;
  });
}

function buildCanonicalSchoolUrl(school: SchoolAccount): string {
  const url = new URL(window.location.href);
  url.hash = '';
  const slug = school.website?.slug?.trim();
  if (slug && !url.searchParams.has('school')) {
    url.searchParams.set('school', slug);
  }
  return url.href;
}

/**
 * Dynamically injects per-school:
 * 1) Exact Google Search title, meta description, keywords, OpenGraph, Twitter Card, canonical URL, and Schema.org School + WebSite JSON-LD.
 * 2) Dynamic PWA Web App Manifest + favicon + apple-touch-icon using the school's own name and uploaded logo.
 */
export function useSchoolBrandingAndSEO(
  school: SchoolAccount | null,
  mode: SchoolBrandingMode
): void {
  const schoolId = school?.id || '';
  const seoTitleRaw = school?.website?.seoTitle || '';
  const profileName = school?.profile?.schoolName || '';
  const accountName = school?.schoolName || '';
  const seoDescRaw = school?.website?.seoDescription || '';
  const address = school?.profile?.address || '';
  const mobile = school?.profile?.mobile || '';
  const email = school?.profile?.email || '';
  const logoUrl = school?.profile?.logoUrl || '';
  const slug = school?.website?.slug || '';
  const themeAccent = school?.themeAccent || 'blue';

  useEffect(() => {
    if (!school) return;

    const searchName = seoTitleRaw.trim() || profileName.trim() || accountName.trim() || 'School';
    const altName = profileName.trim() && profileName.trim() !== searchName ? profileName.trim() : '';
    const pageTitle =
      mode === 'website'
        ? searchName
        : mode === 'student'
        ? `${searchName} — Student App`
        : `${searchName} — Teacher & Principal App`;

    const appName =
      mode === 'website'
        ? searchName
        : mode === 'student'
        ? `${searchName} Student App`
        : `${searchName} Teacher App`;

    const shortName = buildShortName(searchName, 16);
    const themeColor = getThemeColor(school, mode);
    const backgroundColor = mode === 'teacher' ? '#f5f3ff' : mode === 'student' ? '#eff6ff' : '#ffffff';

    const defaultDesc =
      mode === 'website'
        ? `Official website of ${searchName}${address ? `, ${address}` : ''}. Online admission, notices, fee records, exam marksheets, and school mobile apps.`
        : mode === 'student'
        ? `Official Student App of ${searchName}. View school notices, fee receipts, exam marksheets, and student profile.`
        : `Official Teacher & Principal App of ${searchName}. Manage class students, fees, marksheets, and school notices.`;
    const description = seoDescRaw.trim() || defaultDesc;

    const canonicalUrl = buildCanonicalSchoolUrl(school);
    const scopeUrl = new URL('./', window.location.href).href;

    // 1. Exact Title & SEO Meta Tags (Google Search reads title, description, og:site_name, canonical & JSON-LD)
    document.title = pageTitle;
    upsertMeta('name', 'description', description);
    upsertMeta(
      'name',
      'keywords',
      [searchName, altName, address, 'school', 'official school website', 'admission', 'marksheet', 'student app']
        .filter(Boolean)
        .join(', ')
    );
    upsertMeta('name', 'robots', 'index, follow');
    upsertMeta('name', 'theme-color', themeColor);
    upsertMeta('name', 'application-name', appName);
    upsertMeta('name', 'apple-mobile-web-app-title', shortName);
    upsertMeta('name', 'mobile-web-app-capable', 'yes');
    upsertMeta('name', 'apple-mobile-web-app-capable', 'yes');

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', searchName);
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', description);

    upsertLink('canonical', canonicalUrl);

    // 2. Schema.org Structured Data (WebSite + School) so Google uses the exact Search Name
    const jsonLdId = 'school-website-jsonld';
    let script = document.getElementById(jsonLdId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = jsonLdId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const schoolSchema: Record<string, unknown> = {
      '@type': 'School',
      name: searchName,
      description,
      url: canonicalUrl,
      telephone: mobile || undefined,
      email: email || undefined,
      address: address
        ? {
            '@type': 'PostalAddress',
            streetAddress: address,
          }
        : undefined,
    };
    if (altName) schoolSchema.alternateName = altName;
    if (logoUrl && /^https?:\/\//i.test(logoUrl)) {
      schoolSchema.logo = logoUrl;
      schoolSchema.image = logoUrl;
    }

    const websiteSchema: Record<string, unknown> = {
      '@type': 'WebSite',
      name: searchName,
      url: canonicalUrl,
    };
    if (altName) websiteSchema.alternateName = altName;

    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [websiteSchema, schoolSchema],
    });

    // 3. Dynamic School Logo Icons (192x192, 512x512, maskable) & Web App Manifest
    let cancelled = false;
    let activeBlobUrl: string | null = null;

    const applyManifestAndIcons = (icon192: string, icon512: string, maskable512: string) => {
      if (cancelled) return;

      if (icon192) {
        upsertLink('icon', icon192, 'image/png');
        upsertLink('shortcut icon', icon192, 'image/png');
        upsertLink('apple-touch-icon', icon192);
      }

      const ogImg =
        logoUrl && /^https?:\/\//i.test(logoUrl)
          ? logoUrl
          : icon512 || '';
      if (ogImg) {
        upsertMeta('property', 'og:image', ogImg);
        upsertMeta('name', 'twitter:image', ogImg);
      }

      const manifestObj = {
        id: canonicalUrl,
        name: appName,
        short_name: shortName,
        description,
        start_url: canonicalUrl,
        scope: scopeUrl,
        display: 'standalone',
        orientation: mode === 'website' ? 'any' : 'portrait',
        background_color: backgroundColor,
        theme_color: themeColor,
        icons: [
          { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      };

      const prevBlob = activeBlobUrl;
      const blob = new Blob([JSON.stringify(manifestObj)], {
        type: 'application/manifest+json',
      });
      activeBlobUrl = URL.createObjectURL(blob);
      document.querySelectorAll('link[rel="manifest"]').forEach((node) => node.remove());
      const manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      manifestLink.href = activeBlobUrl;
      document.head.appendChild(manifestLink);
      if (prevBlob) {
        URL.revokeObjectURL(prevBlob);
      }
    };

    // Immediately apply monogram/logo fallback so even instant install clicks get school branding
    const instant192 = drawMonogramIcon(searchName, 192, themeColor, false);
    const instant512 = drawMonogramIcon(searchName, 512, themeColor, false);
    const instantMask = drawMonogramIcon(searchName, 512, themeColor, true);
    if (!logoUrl) {
      applyManifestAndIcons(instant192, instant512, instantMask);
    } else {
      // Upgrade immediately once uploaded school logo finishes rendering onto PNG canvases
      void Promise.all([
        renderLogoIcon(logoUrl, searchName, 192, themeColor, false),
        renderLogoIcon(logoUrl, searchName, 512, themeColor, false),
        renderLogoIcon(logoUrl, searchName, 512, themeColor, true),
      ]).then(([i192, i512, iMask]) => {
        applyManifestAndIcons(i192, i512, iMask);
      });
    }

    return () => {
      cancelled = true;
      if (activeBlobUrl) {
        URL.revokeObjectURL(activeBlobUrl);
      }
    };
  }, [
    schoolId,
    seoTitleRaw,
    profileName,
    accountName,
    seoDescRaw,
    address,
    mobile,
    email,
    logoUrl,
    slug,
    themeAccent,
    mode,
  ]);
}

import { SITE } from '../data/site';
import { withBase } from './paths';

export interface Crumb {
  label: string;
  href: string;
}

export function absoluteUrl(path: string, site: URL | string): string {
  return new URL(withBase(path), site).href;
}

/** Serialises JSON-LD safely for embedding inside a <script> element. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function formatPageTitle(title: string): string {
  return title.includes(SITE.name) ? title : `${title} | ${SITE.name}`;
}

export function organizationSchema(site: URL | string) {
  return {
    '@type': 'Organization',
    '@id': absoluteUrl('/#organization', site),
    name: SITE.name,
    url: absoluteUrl('/', site),
    logo: absoluteUrl('/icons/icon-512.png', site),
  };
}

export function websiteSchema(site: URL | string) {
  return {
    '@type': 'WebSite',
    '@id': absoluteUrl('/#website', site),
    name: SITE.name,
    description: SITE.description,
    url: absoluteUrl('/', site),
    inLanguage: SITE.locale,
    publisher: { '@id': absoluteUrl('/#organization', site) },
  };
}

export function breadcrumbSchema(crumbs: Crumb[], site: URL | string) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: absoluteUrl(c.href, site),
    })),
  };
}

export function webPageSchema(opts: { url: string; title: string; description: string; site: URL | string }) {
  return {
    '@type': 'WebPage',
    '@id': `${opts.url}#webpage`,
    url: opts.url,
    name: opts.title,
    description: opts.description,
    inLanguage: SITE.locale,
    isPartOf: { '@id': absoluteUrl('/#website', opts.site) },
  };
}

export function articleSchema(opts: {
  url: string;
  title: string;
  description: string;
  published: Date;
  updated?: Date;
  author: string;
  image: string;
  site: URL | string;
}) {
  return {
    '@type': 'Article',
    '@id': `${opts.url}#article`,
    headline: opts.title,
    description: opts.description,
    datePublished: opts.published.toISOString(),
    dateModified: (opts.updated ?? opts.published).toISOString(),
    author: { '@type': 'Organization', name: opts.author, url: absoluteUrl('/about/', opts.site) },
    publisher: { '@id': absoluteUrl('/#organization', opts.site) },
    image: opts.image,
    mainEntityOfPage: { '@id': `${opts.url}#webpage` },
  };
}

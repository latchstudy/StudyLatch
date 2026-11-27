import { useEffect } from 'react';
import { SITE } from '../siteConfig';

type Props = { title: string; description: string; path: string; jsonLd?: object[]; noindex?: boolean };

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
}

export default function Seo({ title, description, path, jsonLd = [], noindex = false }: Props) {
  useEffect(() => {
    const full = title.includes(SITE.name) ? title : `${title} | ${SITE.name}`;
    const url = (SITE.url || window.location.origin).replace(/\/$/, '') + path;
    document.title = full;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:site_name', SITE.name);
    setMeta('name', 'twitter:card', 'summary');
    setMeta('name', 'twitter:title', full);
    setMeta('name', 'twitter:description', description);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    const scripts = jsonLd.map((data, i) => {
      const s = document.createElement('script');
      s.type = 'application/ld+json'; s.id = `ld-${i}`; s.text = JSON.stringify(data);
      document.head.appendChild(s); return s;
    });
    return () => { scripts.forEach((s) => s.remove()); };
  }, [title, description, path, noindex, JSON.stringify(jsonLd)]);
  return null;
}

export const breadcrumb = (items: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: (SITE.url || window.location.origin).replace(/\/$/, '') + p })),
});

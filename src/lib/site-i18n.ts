export const siteBusinessPaths = [
  '/',
  '/about/',
  '/contact/',
  '/industries/',
  '/machined-parts/',
  '/quality/',
  '/services/',
  '/services/cnc-machining/',
  '/services/cnc-milling/',
  '/services/cnc-turning/',
  '/services/secondary-processes/',
  '/services/production/',
  '/materials/aluminum-cnc-machining/',
  '/materials/stainless-steel-cnc-machining/',
  '/materials/brass-cnc-machining/',
  '/materials/carbon-alloy-steel-cnc-machining/',
  '/materials/titanium-cnc-machining/',
  '/materials/engineering-plastics-cnc-machining/',
  '/privacy-policy/',
  '/cookie-policy/',
  '/terms-of-use/',
] as const;

const businessPathSet = new Set<string>(siteBusinessPaths);

export function stripChinesePrefix(pathname: string) {
  const stripped = pathname.replace(/^\/zh-cn(?=\/|$)/, '');
  return stripped || '/';
}

export function chinesePath(pathname: string) {
  const source = stripChinesePrefix(pathname);
  return source === '/' ? '/zh-cn/' : `/zh-cn${source}`;
}

export function isBusinessPath(pathname: string) {
  return businessPathSet.has(stripChinesePrefix(pathname));
}

export function siteAlternates(pathname: string) {
  const source = stripChinesePrefix(pathname);
  if (!businessPathSet.has(source)) return [];
  return [
    { locale: 'en-us', href: source },
    { locale: 'zh-cn', href: chinesePath(source) },
  ];
}

// only allow public catalog paths with simple slugs
export function isCatalogPath(path: string) {
  return /^\/(?:website\/(?:settings|heroes\/page\/[\w-]+)|cms\/(?:restaurant|ourfood|experiences|events|offers|farm)|rooms\/[\w-]+|gallery(?:\/\d+)?|bookings\/availability)\/$/.test(path)
}

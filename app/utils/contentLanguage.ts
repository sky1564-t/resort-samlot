// use the inherited page language unless the cms field contains khmer
export function contentLanguage(text?: string | null) {
  return text && /[\u1780-\u17ff\u19e0-\u19ff]/u.test(text) ? 'km' : undefined
}

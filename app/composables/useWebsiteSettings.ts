import { websiteDefaults, type WebsiteSettings } from '~/utils/websiteSettings'

export function useWebsiteSettings() {
  return useState<WebsiteSettings>('public-website-settings', () => ({ ...websiteDefaults, images: {} }))
}

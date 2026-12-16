// website settings utility
// this module defines the default settings for the website and provides types for the settings structure
export const websiteDefaults = {
  site_name: 'Samlot Diamond Resort',
  brand_name: 'Samlot Diamond',
  email: 'info@samlotdiamondresort.com',
  phone: '+855 96 553 3359',
  address: 'Samlot District, Battambang',
  street_address: 'Chamkar Ta Chamnab, near Checkpoint 400, Vireak Chey Village, Samlout Commune, Samlout District, Battambang Province.',
  map_url: '',
  facebook_url: '',
  instagram_url: '',
  telegram_url: '',
  public_hours: '',
  footer_description: 'Mountain sanctuary stays, farm-to-table dining, and orchard moments in the heart of Samlot.',
  footer_copyright: '\u00a9 2026 Samlot Diamond Resort. All rights reserved.',
  seo_title: 'Samlot Diamond Resort | Luxury Mountain Retreat in Battambang',
  seo_description: '',
}

// website settings types
export type WebsiteImageSlot = 'logo' | 'sharing_image'
export type WebsiteSettings = typeof websiteDefaults & {
  images: Partial<Record<WebsiteImageSlot, {
    url: string
    variants: { url: string; width: number; height: number; format: string; bytes: number }[]
  }>>
}

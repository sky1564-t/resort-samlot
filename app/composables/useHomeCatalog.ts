import type { InjectionKey } from 'vue'

type Catalog = ReturnType<typeof catalogReaders>
const homeCatalog: InjectionKey<Catalog> = Symbol('home-catalog')

// use the same public reads for server rendering and browser refreshes
function catalogReaders() {
  const api = useApi()
  return {
    getHomeHero: () => api.getHeroByPage('home'),
    getRooms: api.getRooms,
    getRestaurantItems: api.getRestaurantItems,
    getOffers: api.getOffers,
    getExperiences: api.getExperiences,
  }
}

// handle early failures until the section can display its usual error state
function startRead<T>(read: () => Promise<T>) {
  const result = read()
  void result.catch(() => {})
  return () => result
}

// overlap public homepage reads with settings for this server render only
export function prepareHomeCatalog() {
  if (useRoute().path !== '/' || useCookie('access_token').value) return
  const api = catalogReaders()
  provide(homeCatalog, {
    getHomeHero: startRead(api.getHomeHero),
    getRooms: startRead(api.getRooms),
    getRestaurantItems: startRead(api.getRestaurantItems),
    getOffers: startRead(api.getOffers),
    getExperiences: startRead(api.getExperiences),
  })
}

// keep ordinary requests for other pages and all client-side interactions
export function useHomeCatalog() {
  return inject(homeCatalog, null) ?? catalogReaders()
}

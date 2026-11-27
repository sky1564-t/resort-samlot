// app/composables/useWebsite.ts
export const useWebsite = () => {
  const { getHeroByPage, getHeroes } = useApi()

  const getHomeHero = async () => {
    return await getHeroByPage('home')
  }

  return {
    getHomeHero,
    getHeroByPage,
    getHeroes,
  }
}
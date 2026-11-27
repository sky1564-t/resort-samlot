// app/composables/useGallery.ts
export const useGallery = () => {
  const { getGallery } = useApi()

  const fetchGallery = async (category?: string) => {
    return await getGallery(category)
  }

  return {
    fetchGallery,
  }
}
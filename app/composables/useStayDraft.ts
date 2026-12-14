import type { StaySelection } from '~/types/quote'

// carry the room selection between discovery and checkout without putting room ids in the url.
export function useStayDraft() {
  return useState<StaySelection | null>('stay-reservation-draft', () => null)
}

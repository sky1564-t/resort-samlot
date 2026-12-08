// keep other visible tiles on their posters while two previews are playing.
const maxPreviews = 2
const active = new Set<symbol>()
const waiting = new Map<symbol, () => void>()
let scheduled = false

function startWaitingPreviews() {
  if (scheduled || active.size >= maxPreviews || !waiting.size) return
  scheduled = true
  // let visibility changes for all tiles settle before assigning free slots.
  requestAnimationFrame(() => {
    scheduled = false
    for (const [id, start] of waiting) {
      if (active.size >= maxPreviews) break
      waiting.delete(id)
      active.add(id)
      start()
    }
  })
}

export function requestGalleryPreview(id: symbol, start: () => void) {
  if (active.has(id) || waiting.has(id)) return
  waiting.set(id, start)
  startWaitingPreviews()
}

export function releaseGalleryPreview(id: symbol) {
  waiting.delete(id)
  if (active.delete(id)) startWaitingPreviews()
}

// shared photos use the same sizes on room cards and in the resort collage.
export const roomImageSizes = [
  '(min-width: 1344px) 404px',
  '(min-width: 1024px) calc((100vw - 128px) / 3 - 2px)',
  '(min-width: 768px) calc((100vw - 112px) / 3 - 2px)',
  '(min-width: 640px) calc(100vw - 50px)',
  'calc(100vw - 34px)',
].join(', ')

// share the public palette between tailwind utilities and scoped component styles
const resort = {
  ivory: '#F7F4EC',
  sage: '#EDF2EE',
  surface: '#FFFFFF',
  forest: '#103C30',
  botanical: '#245747',
  brass: '#795621',
  control: '#73867A',
  success: '#206043',
  warning: '#814C12',
  error: '#9D302D',
  mountain: '#0D3442',
  gold: '#C5A46D',
  ink: '#292F29',
  muted: '#52655D',
  line: '#D8DFD9',
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [],
  theme: {
    extend: { colors: { resort } },
  },
  plugins: [
    // publish the palette only inside public surfaces
    ({ addBase }) => addBase({
      '.resort-site, .resort-menu, .resort-lightbox': Object.fromEntries(
        Object.entries(resort).map(([name, color]) => [`--resort-${name}`, color]),
      ),
    }),
  ],
}


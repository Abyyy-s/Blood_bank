/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: '#09090b',       // Deep obsidian base (zinc-950)
        canvas: '#0c0a09',     // Warm stone-950 secondary
        surface: {
          DEFAULT: '#121215',  // Matte container background
          elevated: '#18181b', // Elevated card / modal surface
          hover: '#202024',
          subtle: '#27272a',
        },
        border: {
          subtle: 'rgba(255, 255, 255, 0.07)',
          specular: 'rgba(255, 255, 255, 0.14)',
          active: 'rgba(255, 255, 255, 0.22)',
        },
        crimson: {
          DEFAULT: '#e11d48',  // Apple/Linear precision red/rose
          hover: '#f43f5e',
          deep: '#be123c',
          dark: '#881337',
          glow: 'rgba(225, 29, 72, 0.14)',
          soft: 'rgba(225, 29, 72, 0.08)',
        },
        glass: {
          bg: 'rgba(18, 18, 21, 0.72)',
          border: 'rgba(255, 255, 255, 0.08)',
          'border-hover': 'rgba(255, 255, 255, 0.15)',
        },
      },
      fontFamily: {
        heading: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['DM Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        'xs': '0.375rem',
        'sm': '0.5rem',
        'md': '0.75rem',
        'lg': '1rem',
        'xl': '1.25rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'specular': 'inset 0 1px 1px rgba(255, 255, 255, 0.08), 0 20px 40px -15px rgba(0, 0, 0, 0.7)',
        'elevated': 'inset 0 1px 1px rgba(255, 255, 255, 0.12), 0 25px 50px -12px rgba(0, 0, 0, 0.85)',
        'glow-crimson': '0 0 25px -4px rgba(225, 29, 72, 0.28), 0 0 50px -10px rgba(225, 29, 72, 0.12)',
        'glow-crimson-subtle': '0 0 20px -2px rgba(225, 29, 72, 0.15)',
      },
      letterSpacing: {
        'tighter': '-0.04em',
        'tight': '-0.025em',
      },
    },
  },
  plugins: [],
}

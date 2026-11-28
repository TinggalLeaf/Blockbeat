import { heroui } from '@heroui/react'

export default {
  content: ['./index.html', './src/**/*.{js,jsx}', './node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: { extend: {} },
  plugins: [heroui({ defaultTheme: 'dark' })],
}

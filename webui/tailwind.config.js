import { heroui } from '@heroui/react'

export default {
  // HeroUI 的组件样式靠 tailwind-variants 生成的原子类，必须扫描 theme 包才会被编译出来。
  // theme 可能被提升到顶层，也可能嵌套在 @heroui/* 下面，两种路径都覆盖。
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}',
    './node_modules/@heroui/*/node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: { extend: {} },
  plugins: [heroui({
    defaultTheme: 'dark',
    // Minecraft 原版 UI 全是直角，没有圆角
    layout: { radius: { small: '0px', medium: '0px', large: '0px' } },
    themes: {
      dark: {
        colors: {
          background: '#0b0e0c',
          foreground: '#e9efe9',
          focus: '#55ffff',
          primary: { DEFAULT: '#55ff55', foreground: '#0b1a0b' },
          success: { DEFAULT: '#55ff55', foreground: '#0b1a0b' },
          warning: { DEFAULT: '#ffff55', foreground: '#1a1a0b' },
          danger: { DEFAULT: '#ff5555', foreground: '#1a0b0b' },
        },
      },
    },
  })],
}

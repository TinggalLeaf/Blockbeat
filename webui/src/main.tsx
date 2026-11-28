import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HeroUIProvider } from '@heroui/react'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><HeroUIProvider><div className="dark"><App /></div></HeroUIProvider></StrictMode>,
)

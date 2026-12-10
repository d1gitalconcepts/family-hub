import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { startAutoUpdate } from './utils/autoUpdate'
import { startTvMode } from './utils/tvMode'

// Registered only so phones treat the site as installable; the worker caches nothing.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

if (import.meta.env.PROD) startAutoUpdate()
startTvMode()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

// Apply dark mode at startup so the loading spinner and auth pages render in
// the game's dark palette on Android WebView (and all platforms). The game
// HUD uses its own hardcoded teal/charcoal colors and is unaffected.
document.documentElement.classList.add('dark');

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
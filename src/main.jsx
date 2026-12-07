import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Google Fonts load without blocking the first paint. (Done here instead of an inline
// onload="" attribute so a strict Content-Security-Policy can forbid inline scripts.)
document.querySelectorAll('link[data-fonts]').forEach(link => {
  link.media = 'all'
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
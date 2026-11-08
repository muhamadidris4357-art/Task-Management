import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Global error handler to prevent white screens
window.addEventListener('error', (event) => {
  console.error('[GlobalError]', event.error || event.message)
})

window.addEventListener('unhandledrejection', (event) => {
  console.error('[UnhandledRejection]', event.reason)
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <App />,
)

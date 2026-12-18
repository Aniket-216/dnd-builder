import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { restoreSavedLayout } from './state/bootstrap'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root not found')
}

const startupNotice = restoreSavedLayout()

createRoot(rootElement).render(
  <StrictMode>
    <App startupNotice={startupNotice} />
  </StrictMode>,
)

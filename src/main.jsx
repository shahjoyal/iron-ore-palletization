import { startTranslator } from './i18n/translator'
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/scene-keyframes.css'
import './styles/dashboard.css'

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>)
startTranslator()

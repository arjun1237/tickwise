import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { router } from '@/app/router'
import { startThemeSync } from '@/app/theme'
import '@/styles/theme.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

startThemeSync()

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)

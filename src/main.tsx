import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { queryClient } from '@/app/query-client'
import { router } from '@/app/router'
import { startThemeSync } from '@/app/theme'
import '@/styles/theme.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element in index.html')

startThemeSync()

if (import.meta.env.VITE_DATA_SOURCE === 'simulated') {
  try {
    const { startSimulation } = await import('@/mocks/browser')
    await startSimulation()
  } catch (error) {
    // Service workers can be blocked. The app still opens and its sections show their errors.
    console.error('Could not start the simulated data', error)
  }
}

// Only for apps that preview a link. From here on, each route sets its own title and description.
document.head.querySelectorAll('[data-preview]').forEach((tag) => tag.remove())

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)

import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Each section has its own retry button, so show the error soon
      retry: 1,
    },
  },
})

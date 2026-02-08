'use client'

import { SessionProvider } from 'next-auth/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { useState } from 'react'
import { Toaster } from 'react-hot-toast'

// Create QueryClient factory function
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Cache data for 5 minutes (tasks.md T001.3, T102.1)
        staleTime: 5 * 60 * 1000,
        
        // Retry failed requests with exponential backoff
        retry: 3,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        
        // Disable refetch on window focus (prevent unnecessary API calls)
        refetchOnWindowFocus: false,
      },
      mutations: {
        // Retry mutations once on failure
        retry: 1,
      },
    },
  })
}

// Browser QueryClient singleton
let browserQueryClient: QueryClient | undefined = undefined

function getQueryClient() {
  // Make sure we create a new QueryClient for each server request
  // This ensures we don't share state between different users and requests
  if (typeof window === 'undefined') {
    // Server: always make a new query client
    return makeQueryClient()
  } else {
    // Browser: use singleton pattern to keep the same query client
    if (!browserQueryClient) browserQueryClient = makeQueryClient()
    return browserQueryClient
  }
}

export function Providers({ children }: { children: React.ReactNode }) {
  // Create QueryClient instance with optimized defaults
  // Use lazy initialization to ensure it only runs on client
  const [queryClient] = useState(() => getQueryClient())

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        
        {/* Toast notifications for user feedback */}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 2000,
            style: {
              background: '#1db954', // Spotify green
              color: '#fff',
            },
            success: {
              style: {
                background: '#1db954',
              },
            },
            error: {
              style: {
                background: '#e22134',
              },
            },
          }}
        />
        
        {/* React Query DevTools (development only) */}
        {process.env.NODE_ENV === 'development' && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </QueryClientProvider>
    </SessionProvider>
  )
}

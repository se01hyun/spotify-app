import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

// Middleware to protect routes requiring authentication
export default withAuth(
  function middleware(req) {
    // Allow the request to proceed
    return NextResponse.next()
  },
  {
    callbacks: {
      // Return true if the user is authorized to access the page
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl

        // Public routes that don't require authentication
        const publicRoutes = ['/', '/login', '/error', '/guest', '/join', '/api/auth']

        // Public API routes that guests can access
        const publicApiRoutes = [
          '/api/queue',           // Queue management (GET)
          '/api/search',          // Song search
          '/api/sessions',        // Session operations (join, validate, etc.)
        ]

        // Check if the current path is a public route
        if (publicRoutes.some(route => pathname === route || pathname.startsWith(route + '/'))) {
          return true
        }

        // Check if the current path is a public API route
        if (publicApiRoutes.some(route => pathname.startsWith(route))) {
          return true
        }

        // Allow API auth routes
        if (pathname.startsWith('/api/auth')) {
          return true
        }

        // For all other routes, require a valid token
        return !!token
      },
    },
    pages: {
      signIn: '/login',
      error: '/error',
    },
  }
)

// Configure which routes to protect
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

# API Contracts: Host Authentication & Spotify Integration

This directory contains the API specifications for the host authentication feature.

## Contents

### `api-spec.yaml`
OpenAPI 3.1 specification for all authentication and Spotify integration endpoints.

**Endpoints**:
- `POST /api/auth/signin` - Initiate OAuth flow
- `GET /api/auth/callback/spotify` - OAuth callback handler
- `POST /api/auth/signout` - Sign out current user
- `GET /api/auth/session` - Get current session
- `GET /api/spotify/profile` - Get user profile from Spotify
- `GET /api/spotify/verify-premium` - Verify Premium status
- `GET /api/spotify/devices` - List available Spotify devices

## Usage

### Viewing the Specification
You can view and interact with the API spec using:

1. **Swagger Editor** (online):
   ```
   https://editor.swagger.io/
   ```
   Upload `api-spec.yaml` to visualize and test endpoints.

2. **Swagger UI** (local):
   ```bash
   npx swagger-ui-watcher api-spec.yaml
   ```

3. **VS Code Extension**:
   Install "OpenAPI (Swagger) Editor" extension

### Generating Client Code
Generate TypeScript client:
```bash
npx openapi-typescript api-spec.yaml --output ../types/api.d.ts
```

### Validating Requests
Use the spec for request/response validation in tests:
```bash
npm install -D jest-openapi
```

```typescript
import jestOpenAPI from 'jest-openapi'
jestOpenAPI('./specs/001-host-auth-spotify/contracts/api-spec.yaml')

expect(response).toSatisfyApiSpec()
```

## Authentication

All endpoints (except auth endpoints) require authentication via NextAuth.js session cookie:
- Cookie name: `next-auth.session-token`
- Cookie attributes: `HttpOnly; Secure; SameSite=Lax`

## Error Codes

| Code | Description | Action |
|------|-------------|--------|
| `TOKEN_EXPIRED` | Access token expired | Refresh token automatically |
| `NOT_PREMIUM` | User doesn't have Spotify Premium | Show upgrade prompt |
| `NO_DEVICES_FOUND` | No Spotify devices detected | Show device connection guide |
| `NO_ACTIVE_DEVICE` | Devices found but none active | Show device selector |
| `RATE_LIMIT_EXCEEDED` | Spotify API rate limit hit | Retry with exponential backoff |
| `REFRESH_ACCESS_TOKEN_ERROR` | Token refresh failed | Redirect to sign in |

## Response Examples

### Successful Profile Retrieval
```json
GET /api/spotify/profile

200 OK
{
  "id": "1234567890",
  "display_name": "John Doe",
  "email": "john.doe@example.com",
  "images": [
    {
      "url": "https://i.scdn.co/image/ab67757000003b82...",
      "height": 300,
      "width": 300
    }
  ],
  "product": "premium",
  "is_premium": true,
  "country": "US",
  "spotify_url": "https://open.spotify.com/user/1234567890"
}
```

### Premium Verification (Free Tier)
```json
GET /api/spotify/verify-premium

200 OK
{
  "is_premium": false,
  "product": "free",
  "message": "Spotify Premium is required to host sessions. Please upgrade your account."
}
```

### No Devices Found
```json
GET /api/spotify/devices

404 Not Found
{
  "error": "NO_DEVICES_FOUND",
  "message": "No Spotify devices detected. Please open Spotify on your phone, computer, or speaker.",
  "action": "SHOW_DEVICE_GUIDE"
}
```

## Rate Limiting

Spotify Web API limits:
- **180 requests per minute** per application
- **30 requests per 30 seconds** per user

Our implementation:
- Automatic exponential backoff on 429 responses
- Request queuing for burst traffic
- Caching profile data for 5 minutes

## Testing

### Manual Testing with curl
```bash
# Get current session (requires valid cookie)
curl -X GET http://localhost:3000/api/auth/session \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"

# Get profile
curl -X GET http://localhost:3000/api/spotify/profile \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"

# Verify premium
curl -X GET http://localhost:3000/api/spotify/verify-premium \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"

# Get devices
curl -X GET http://localhost:3000/api/spotify/devices \
  -H "Cookie: next-auth.session-token=YOUR_SESSION_TOKEN"
```

### Automated Testing
See `tests/integration/` for API integration tests using the spec.

## Version History

- **1.0.0** (2026-01-13): Initial API specification for host authentication feature

## Related Documentation

- [Feature Specification](../spec.md)
- [Implementation Plan](../plan.md)
- [Data Model](../data-model.md)
- [Research Document](../research.md)

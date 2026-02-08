# API Contracts: Session Management & Guest Access

**Feature**: 002-session-guest
**Date**: 2026-01-14
**Version**: 1.0.0

## Overview

This directory contains OpenAPI specifications for the Session Management & Guest Access feature.

## Files

| File | Description |
|------|-------------|
| [sessions-api.yaml](./sessions-api.yaml) | Session management endpoints |

## Quick Reference

### Host Endpoints (Authenticated)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/sessions | Create new session |
| GET | /api/sessions | List host's sessions |
| GET | /api/sessions/{id} | Get session details |
| DELETE | /api/sessions/{id} | End session |
| GET | /api/sessions/{id}/participants | Get participant list |
| DELETE | /api/sessions/{id}/participants/{participantId} | Remove guest |

### Guest Endpoints (Public)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/sessions/validate | Validate join code |
| POST | /api/sessions/{id}/join | Join session |
| POST | /api/sessions/{id}/leave | Leave session |

## Authentication

- **Host endpoints**: Require NextAuth.js session (Spotify OAuth)
- **Guest endpoints**: Require `guest_id` header (browser UUID)
- **Validate endpoint**: No authentication required

## Error Codes

| Code | HTTP | Description |
|------|------|-------------|
| SESSION_NOT_FOUND | 404 | Session does not exist |
| SESSION_ENDED | 410 | Session has ended |
| SESSION_FULL | 403 | Session at max capacity (20) |
| INVALID_CODE | 400 | Invalid join code format |
| ALREADY_IN_SESSION | 409 | Guest already in another session |
| NICKNAME_REQUIRED | 400 | Nickname not provided |
| NICKNAME_TOO_SHORT | 400 | Nickname less than 2 characters |
| NICKNAME_TOO_LONG | 400 | Nickname more than 20 characters |
| NOT_HOST | 403 | Action requires host privileges |
| UNAUTHORIZED | 401 | Authentication required |

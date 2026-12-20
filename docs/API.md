# API reference

The Express API defaults to `http://127.0.0.1:5001`. The Vite development server proxies `/api` and `/uploads`. All responses are JSON except uploaded image files. Errors generally return an HTTP error status and an `error` string.

## Workspace

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | `{ "status": "ok" }` when the store responds |
| GET | `/api/workspace` | Collections, profile ID, mode, categories and statuses |

Workspace actions use the configured demonstration profile. There is no authenticated session in this version.

## Reports

| Method | Path | Input |
| --- | --- | --- |
| POST | `/api/reports` | Multipart fields `title`, `description`, `category`, `location`, optional `lat`, `lng`, `severity`, `department`, `aiAnalysis` and up to four `images` |
| POST | `/api/reports/analyze` | Multipart `image` and optional `description` |
| PATCH | `/api/reports/:id/status` | JSON `status`, optional `department`, `assignedTeam`, `remark` |
| POST | `/api/reports/:id/resolution` | Multipart `photos`, `remark`, `assignedTeam`, `department`, optional `wasteRecoveredKg`, `impactFactor`, `factorSource` |

Report creation returns the new report with a string `_id`, image paths, `Pending` status and history. Coordinates are decimal degrees. Status updates return the updated report. Resolution requires at least one photograph. An impact factor requires a recorded weight and source.

AI analysis returns a normalized suggestion with category, severity, description, recommendations, qualitative environmental impact and uncertainty, or an unclear-image response. It returns 503 when the Gemini key is absent and 502 when the service or response fails.

## Community and challenges

| Method | Path | Input |
| --- | --- | --- |
| POST | `/api/community` | Multipart `text` and optional `photo` |
| PATCH | `/api/community/:id/like` | Toggle the workspace profile's like |
| POST | `/api/community/:id/comments` | JSON `text` |
| PATCH | `/api/community/:id/hide` | Hide a post |
| POST | `/api/challenges` | JSON `name`, `description`, `category`, `start`, `end`, `points`, `difficulty`, `instructions` |
| PATCH | `/api/challenges/:id` | Same fields as creation |
| POST | `/api/challenges/:id/join` | No body |
| POST | `/api/challenges/:id/complete` | Multipart `evidence` |
| PATCH | `/api/participations/:id/verify` | JSON `approved` boolean |

## Other actions

| Method | Path | Input |
| --- | --- | --- |
| PATCH | `/api/users/:id` | JSON `name`, `neighbourhood`, `city`, `badges` array |
| POST | `/api/contact` | JSON `text` |
| PATCH | `/api/notifications/read` | Mark workspace notifications read |

## Record shape

Collections use string `_id` values and timestamps. A report includes `title`, `description`, `category`, `location`, optional `lat` and `lng`, `images`, `status`, `reporter`, `history`, and optional `resolution`, `assignedTeam`, `department` and `aiAnalysis`.

The workspace response includes `users`, `reports`, `challenges`, `participations`, `rewards`, `notifications`, `posts`, `messages`, `categories`, `statuses`, `profileId` and `dataMode`. The Mongoose definitions in `backend/src/data.js` are the source of truth for stored fields.

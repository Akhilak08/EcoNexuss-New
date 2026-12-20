# EcoNexus

EcoNexus provides a local environmental reporting workspace with a dedicated Textile Reuse section. The existing civic dashboard remains available.

## Run locally

Install Node.js 22.12 or newer and npm. From the project root, use two PowerShell terminals.

API

```powershell
Set-Location backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
$env:DATA_MODE = 'local'
$env:IMAGE_STORAGE = 'local'
npm start
```

Web

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the URL printed by Vite, normally http://127.0.0.1:5173. Select **Open local workspace** to view the dashboard. Select **Textile Reuse** in the navigation to open the textile workspace. The API uses port 5001 by default.

## Configuration

The backend reads configuration from `backend/.env`. The template is `backend/.env.example`. MongoDB, Gemini and Cloudinary settings remain available in the backend. See [Database setup](docs/DATABASE.md) for configuration details.

Local mode uses the existing workspace profile and stores records in `backend/data`. Images use `backend/uploads` unless Cloudinary is configured.

## Current scope

- Dashboard summary, one status chart, report submission with a map and GPS, optional AI suggestions, report history and rewards
- Textile donation submission, collection, quality review, redistribution, repair and recycling tracking
- Recipient organization review records and size/category matching against available requests
- Textile impact cards and charts calculated from stored donations
- Sign-in and logout are unavailable. The sign-in screen explains this and opens the local workspace.
- The dashboard uses the API's configured workspace profile. It does not establish a logged-in identity.
- Separate reward approval, daily limits, trust scores and duplicate detection are unavailable.
- Existing backend routes remain available for compatibility.

## Textile Reuse

Submit a donation with category, size, quantity, condition, pickup address and optional photo. Select a map point or use GPS to add coordinates. Each submission receives a unique tracking ID.

Open **Workspace workflow** on a donation to schedule collection, mark it collected, record the quality check and review the suggested classification. The suggestion uses the entered condition only. It does not analyze photos or call an AI model. The reviewer can change the classification before saving.

Under **Recipient requests**, add an organization and record its review reference before adding a request. A wearable donation can be routed to a reviewed request with the same category and size and enough remaining quantity. Repairable donations return to classification after a recorded passing inspection. Damaged textiles can be routed to possible recycling or upcycling outputs. Mark the route completed when finished.

Local mode offers **Load sample workflows** for three clearly labeled fictional examples. Samples are stored separately from current records and excluded from current impact figures. Loading them is optional and repeatable.

The workspace uses a local profile and has no authenticated operator identity. Organization review is a recorded manual action, not independent verification. Do not use this local workspace as a public multi-user service without an appropriate identity and permissions system.

See [Textile API](docs/TEXTILES.md) for endpoints, metric definitions and storage details.

## Checks

```powershell
Set-Location frontend
npm run lint
npm run build
Set-Location ../backend
npm test
```

See [Architecture](ARCHITECTURE.md), [API reference](docs/API.md) and [Verification](docs/VERIFICATION.md).

For a combined frontend/API production build and manual private staging setup, see [Deployment preparation](docs/DEPLOYMENT.md). The included Render blueprint is private staging only. No deployment has been performed.

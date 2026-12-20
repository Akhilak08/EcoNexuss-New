# EcoNexus architecture

## Web

The React and Vite app has views at `/login`, `/dashboard` and `/textiles`. The root and unknown paths redirect to the sign-in screen.

| File | Responsibility |
| --- | --- |
| `frontend/src/App.jsx` | Views, summary, report form, report cards and rewards |
| `frontend/src/StatusChart.jsx` | Recharts status chart |
| `frontend/src/ReportMap.jsx` | Leaflet map and location picker |
| `frontend/src/reportStatus.js` | Status grouping and chart colors |
| `frontend/src/app.css` | Responsive design system |
| `frontend/src/Brand.jsx` | EcoNexus mark |
| `frontend/src/WorkspaceHeader.jsx` | Shared dashboard navigation |
| `frontend/src/TextileReuse.jsx` | Donation form, recipient registry and workflow |
| `frontend/src/TextileChart.jsx` | Textile outcome chart |
| `frontend/src/textiles.css` | Responsive textile workspace styles |

The map and chart load on demand. Assigned reports count toward In Progress. Submitted and Under Review count toward Pending.

## API

The Express API and Mongoose models remain in `backend/src`. Vite proxies `/api` and `/uploads` to port 5001. The dashboard reads `/api/workspace` and submits reports to `/api/reports`. Optional image analysis uses `/api/reports/analyze`.

The workspace profile determines report ownership. Authentication and separate reward approval remain unavailable. The existing backend credits report points when status moves to Assigned, In Progress or Resolved.

The textile router in `backend/src/textiles.js` manages donations, recipient organizations and requests. It records workflow history, checks request availability and separates opt-in local samples from current records. See [Textile API](docs/TEXTILES.md).

## Storage

The API supports MongoDB and a local JSON store. Images use local files or Cloudinary. See [Database setup](docs/DATABASE.md) and [API reference](docs/API.md).

## Hosting

With `SERVE_WEB=true`, the Node process serves the built frontend from `frontend/dist` alongside the API. Browser API requests remain relative to the current origin. The optional Render blueprint describes a private staging service using MongoDB and Cloudinary. See [Deployment preparation](docs/DEPLOYMENT.md).

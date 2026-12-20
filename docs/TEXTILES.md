# Textile Reuse

The `/textiles` workspace extends the existing dashboard. Donations move through Submitted, Collection scheduled, Collected, Quality checked, Classified, Routing initiated and Completed. A repair route returns to Classified after a passing inspection. The donation must then be matched and redistributed.

## API

| Method and path | Purpose |
| --- | --- |
| `GET /api/textiles` | Current donations, organizations, requests, options and metrics |
| `GET /api/textiles?sample=true` | Fictional sample records and separate metrics |
| `POST /api/textiles` | Multipart fields `category`, `size`, `quantity`, `condition`, `location`, optional `lat`, `lng`, and optional `photo` |
| `PATCH /api/textiles/:id/workflow` | Advance a donation using an action |
| `POST /api/textiles/organizations` | Add an organization with `name` and `type` for review |
| `PATCH /api/textiles/organizations/:id/review` | Record a manual review with `note` |
| `POST /api/textiles/requests` | Add `organizationId`, `category`, `size` and `quantity` for a reviewed organization |
| `POST /api/textiles/samples` | Load the three labeled examples in local mode |

Workflow actions are `schedule` with a note, `collect`, `quality-check`, `classify` with a classification and optional note, `route` with a route and any required request ID or outputs, `repair-complete` with `wearable: true` and an inspection note, and `complete`.

Routes are redistribution for Wearable, repair for Repairable and recycling for Damaged. Redistribution requires an available reviewed request with matching category and size. Pending routes reserve quantity. Completing a route records fulfilled quantity. Recycling outputs are possibilities selected by the operator.

## Storage and metrics

The existing MongoDB and local JSON adapters store `textileDonations`, `textileOrganizations` and `textileRequests`. Donation records include a unique ID, optional photo references and coordinates, status history, reviewed classification, route and inspection details. Photos use the existing image storage adapter.

Collected counts items that reached Collected. Wearable counts items currently classified Wearable. Redistributed counts items on completed redistribution routes. Recycling counts items on initiated or completed recycling routes. Repaired counts items with a passing inspection. Completed counts donations, and outcome categories may overlap.

## Limitations

Suggestions use the entered condition through a fixed rule. No image model or Gemini textile classifier is integrated. The workspace has no authenticated operator identity. A recorded organization review does not independently establish an organization's legitimacy. Use a properly managed identity and review process before public multi-user use.

Workflow changes are serialized within one API process. Cross-process coordination and transactional MongoDB updates have not been implemented. Local samples are opt-in and excluded from current metrics. Live MongoDB and cloud image storage were not tested for this feature.

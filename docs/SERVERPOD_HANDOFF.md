# Serverpod handoff

## Compatibility

The current backend is Node.js with Express and Mongoose. Serverpod uses Dart endpoints, generated models and a PostgreSQL integration. This repository does not contain a Serverpod server or generated Dart client. The React application cannot run the Express source inside Serverpod unchanged.

The team can retain the Express API alongside a Serverpod service, or port the workflows to a Dart Serverpod server. Keeping Express preserves the existing HTTP contract. A full port requires implementing and testing each endpoint and adapting the React HTTP client to the chosen transport.

Reference documentation

- [How Serverpod works](https://docs.serverpod.dev/how-it-works)
- [Working with endpoints](https://docs.serverpod.dev/concepts/working-with-endpoints/)
- [Database connection](https://docs.serverpod.dev/concepts/database/connection/)

## Local baseline

1. Install Node.js 22.12 or newer.
2. From `backend`, run `npm ci`, copy `.env.example` to `.env`, set `DATA_MODE=local` and run `npm start`.
3. From `frontend`, run `npm ci` and `npm run dev`.
4. Run `npm test` from `backend` and `npm run build` from `frontend`.
5. Review [API reference](API.md) and [Database setup](DATABASE.md) before changing the transport or store.

## Porting work

1. Create a separate Dart Serverpod project using the current official installation guide. Choose a database strategy before defining models.
2. Map the collections in `backend/src/data.js` to Serverpod models and migrations, retaining stable IDs or maintaining an explicit ID mapping.
3. Port report creation, status history, resolution measurements, community interactions, challenges, rewards and notifications from `backend/src/app.js`.
4. Implement a compatible HTTP adapter for the React application or replace its API calls with a suitable client. Compare payloads with the API reference.
5. Port Gemini calls from `backend/src/ai.js` to the server. Configure the service credential in the server environment and test unavailable-service behavior.
6. Choose persistent object storage for photographs. The Node API supports Cloudinary or local files. Migrate existing local files and references when moving the workflows.
7. Complete authentication and role-based access before public use. The current demonstration profile and admin workspace do not provide those capabilities.
8. Run the workflow tests against the new implementation, including persistence and image retrieval. Verify the browser layouts and compare analytics against the same stored records.

## Scope

No deployment was performed. Live MongoDB, Gemini and Cloudinary verification require external services. The archive contains source and configuration templates, excluding local data and uploaded photographs.

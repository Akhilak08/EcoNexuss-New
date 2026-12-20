# Database setup

## Local development

From `backend`, set `DATA_MODE=local` and run `npm start`. The API creates `data/development.json` on first write. A fresh store receives one local workspace profile and no reports, challenges or posts. Existing data is retained. Images are stored separately under `uploads`.

## MongoDB

1. Provision a MongoDB database and obtain its connection string.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `DATA_MODE=mongo` and provide `MONGODB_URI` in the backend environment.
4. Set `DEMO_PROFILE_ID` to the ID of an existing demonstration user if you need workspace mutations.
5. Run `npm start` from `backend`. A missing URI or failed connection stops startup.
6. Request `/api/health` to check the connection. Submit a test report in an isolated database, retrieve it through `/api/workspace`, update its status and restart the API to confirm persistence.

MongoDB mode does not seed users or reports. The local test suite does not establish that a live MongoDB service is available.

## Collections

The definitions in `backend/src/data.js` cover users, reports, challenges, participations, rewards, notifications, posts, messages, textile donations, textile organizations and textile requests. IDs are strings. Report history, resolution details, comments and AI suggestions are embedded values. Photograph paths refer to files stored outside MongoDB.

## Cloud images

Set `IMAGE_STORAGE=cloudinary` in the backend environment and supply `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` from your Cloudinary account. Restart the API, submit a test photograph and confirm its returned URL loads. Reports, resolution evidence, challenge evidence and community photos use the same storage adapter. Local mode remains available without a cloud account.

The integration uses the [Cloudinary Node.js upload SDK](https://cloudinary.com/documentation/node_image_and_video_upload). Existing local image paths are not automatically migrated.

For a migration, preserve IDs and references, copy image objects and rewrite paths as needed. Verify counts and representative records before switching the client to a new data source. Retain a copy of the source data during verification.

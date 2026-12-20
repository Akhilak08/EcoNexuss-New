# EcoNexus deployment preparation

## Current status

The included Render Blueprint describes a private staging service. It does not create a public website. No service has been deployed by this preparation work. The workspace has no authenticated user or operator identity. Public release remains blocked pending separate identity and permissions work and verification by a qualified maintainer.

## Run the production build locally

Install Node.js 24.18.0 and npm. Extract the project and open PowerShell in the directory containing `render.yaml`, `backend` and `frontend`.

```powershell
npm ci --prefix backend
npm ci --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
npm test --prefix backend
```

Start the built site and API together using the local development store.

```powershell
Set-Location backend
$env:DATA_MODE = 'local'
$env:IMAGE_STORAGE = 'local'
$env:SERVE_WEB = 'true'
$env:HOST = '127.0.0.1'
$env:PORT = '5001'
npm start
```

Open [the local app](http://127.0.0.1:5001). Select **Open local workspace**. The health endpoint is [http://127.0.0.1:5001/api/health](http://127.0.0.1:5001/api/health). It should return `{"status":"ok"}`.

Submit a test civic report and a textile donation, then refresh the pages. Local records are written to `backend/data/development.json` and local photos to `backend/uploads`. Restart the process and confirm the records remain visible. Use a separate staging store for test records.

## Hosting layout

The Node service serves the built React frontend and API together. Browser requests use relative `/api` paths. MongoDB Atlas provides persistent records and Cloudinary provides persistent image storage. The Vite development proxy can be changed with `API_URL`. That variable is not needed for the combined production build.

The Blueprint sets `autoDeployTrigger: "off"`. Creating a Blueprint in Render initiates its first deployment when you confirm creation. Private services can incur charges. See [Render private services](https://render.com/docs/private-services) and [Blueprint settings](https://render.com/docs/blueprint-spec).

## MongoDB Atlas setup

1. In Atlas, create or select a dedicated staging cluster.
2. Have the database administrator arrange connectivity from the Render service to the cluster.
3. Select **Connect**, then **Drivers**, and choose the Node.js driver. Copy the connection string and use the staging database name. Atlas explains the connection-string format in its [driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/).
4. Enter the completed string as `MONGODB_URI` in the Render environment form. Set `DATA_MODE` to `mongo`.
5. Set `DEMO_PROFILE_ID` to the string ID of an existing workspace profile in that database. The MongoDB mode does not create a profile automatically. Without one, workspace submissions cannot be attributed.

The API connects before listening. A missing connection string or failed connection prevents startup. The health endpoint checks the database connection. After starting staging, submit a test report and donation, note their IDs, restart the service and confirm the records are still returned. A local test pass does not verify Atlas.

## Cloudinary setup

1. Open the Cloudinary console for the product environment used by staging.
2. Locate the cloud name, API key and API secret in the console settings.
3. In the Render environment form, enter `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. Set `IMAGE_STORAGE` to `cloudinary`.
4. Submit a staging report or donation with a photo. Open the returned image in the workspace and confirm it still loads after a restart. The backend uses the Cloudinary Node SDK and stores the returned image URL with the record.

The health response does not verify Cloudinary uploads. See [Cloudinary Node.js integration](https://cloudinary.com/documentation/node_integration).

## Create private staging manually

1. Put the extracted project contents in a repository. The repository root must contain `render.yaml`, `backend` and `frontend`.
2. In Render, select **New** → **Blueprint**, connect the repository and select the intended branch.
3. Review the private service name, plan and commands. Enter the requested environment values from the previous sections. A private service has no public website URL.
4. Create the Blueprint only when you intend to start staging. Check the service logs for startup results.
5. From the service shell, if available, run `curl http://localhost:10000/api/health`. Use a client on the Render private network for the workflow and restart checks.

The configured build command is

```text
npm ci --prefix backend && npm ci --prefix frontend && npm run build --prefix frontend
```

The start command is `npm start --prefix backend`.

## Environment variables

| Variable | Staging value or purpose |
| --- | --- |
| `NODE_VERSION` | `24.18.0` in the Blueprint |
| `HOST` | `0.0.0.0` for the hosting service |
| `PORT` | `10000` in the Blueprint |
| `SERVE_WEB` | `true` to serve the built frontend |
| `DATA_MODE` | `mongo` |
| `MONGODB_URI` | Atlas connection string |
| `DEMO_PROFILE_ID` | Existing workspace profile ID |
| `IMAGE_STORAGE` | `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `GEMINI_API_KEY` | Optional civic image suggestions |
| `GEMINI_MODEL` | Optional model override |
| `API_URL` | Optional Vite development proxy target |

The optional Gemini variables can be entered in the service's **Environment** tab. Textile classification uses a condition-based rule. Templates are in `backend/.env.example` and `backend/.env.production.example`.

## Verification limits

Local tests cover the health endpoint, civic status and resolution workflows, textile classification and routing, image retrieval, samples and local persistence. The combined frontend/API was also checked in a local browser. See [Verification](VERIFICATION.md).

Live Atlas, Cloudinary, Gemini and Render connections have not been verified. Archive verification compares packaged files with the project sources. A secrets scan was not performed. Public release remains blocked by the missing authenticated identity and permissions system.

<<<<<<< HEAD
# Melodify Research Lab frontend
=======
# MusicAI Research Lab frontend
>>>>>>> origin/dev

Next.js interface for the separate [FastAPI backend](../ai-music-analyzer-be/README.md).
The browser uses same-origin Next.js routes. The server forwards supported
requests to the FastAPI loopback port configured by `MUSICAI_BACKEND_PORT`.
The frontend uses a white theme by default and offers a dark theme in the header.

## Windows setup

Use Node.js 24 LTS and run these commands from the frontend repository.

```powershell
cd frontend
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Copy the example only on a new setup. If FastAPI uses a custom `MUSICAI_PORT`,
set `MUSICAI_BACKEND_PORT` to the same value in `frontend/.env` and restart Next.js.
Start the backend separately with its research dependencies, then open
<http://127.0.0.1:3000>. For production, use `npm.cmd run build` followed by
`npm.cmd start`.

## Research workflow

1. On **Datasets**, save an enabled source with a relative folder and accepted license.
   Select **Import dataset**, then **Validate dataset** or **Prepare dataset**.
2. On **Training**, select the prepared split policy and the maximum number of
   segments. The finished baseline appears in **Models**.
3. On **Analysis**, choose a model, upload an MP3, WAV or FLAC, and preview the
   waveform. Submit it to see predicted instruments, their time ranges, and
   estimated melody notes. Select a time range to seek in the uploaded song.
   Download the results as JSON.
4. On **Experiments**, select persisted model runs to compare validation and test
   micro-F1 and export their metadata and scores as JSON or CSV.

FastAPI exposes its contract at `/openapi.json`. See the
[frontend API mapping](docs/api-contracts.md). The backend saves results
without the uploaded audio. Seeking works with the uploaded song in the same
tab. The current contract has no session authentication, training events,
song media library, stems, chord transcription, or MIDI and notation export.

## Docker

Run the backend on the host or with host networking. On Docker Desktop, use
Linux containers with [host networking enabled](https://docs.docker.com/engine/network/drivers/host/).
The frontend container reaches the backend through loopback.

```powershell
cd frontend
<<<<<<< HEAD
docker build -t melodify-frontend .
docker run --rm --network host --env-file .env melodify-frontend
=======
docker build -t musicai-frontend .
docker run --rm --network host --env-file .env musicai-frontend
>>>>>>> origin/dev
```

## Verification

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:integration
```

The integration test starts the production frontend and a separate FastAPI
process. It uses generated WAV samples and disposable local storage. It expects
the sibling backend with its research virtual environment installed. Customize
the checkout path with `MUSICAI_TEST_BACKEND_ROOT`, or change the default test
ports using `MUSICAI_TEST_FRONTEND_PORT` and `MUSICAI_TEST_BACKEND_PORT`.
Set `MUSICAI_TEST_BROWSER` to a Chrome or Edge executable to also check MP3
upload, rendering, seeking, and the narrow-screen layout in a browser.

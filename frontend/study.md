# Melodify project study guide

## 1. What the project does

- Melodify is a local music analysis and research app. It prepares labeled audio, trains an instrument classifier, and uses a trained model to estimate which instruments appear in a song.
- The backend can also estimate when instruments appear and track the dominant melody. Pitch tracking is a separate signal-processing step.
- The project has two sibling repositories. `ai-music-analyzer-fe/frontend` contains the web app. `ai-music-analyzer-be` contains the API, audio processing, training, and storage.

## 2. Languages and tools

| Area | Tools | What they do |
| --- | --- | --- |
| Frontend | TypeScript, React, JSX in `.tsx` files | Define pages, components, and typed application logic. |
| Web server | Next.js App Router, Node.js, npm | Route pages, run the frontend server, and forward API requests. |
| Styling | CSS, Tailwind CSS, Lucide React | Style the layout, support light and dark themes, and display icons. Most custom styles are in `app/globals.css`. |
| Frontend data and forms | TanStack Query, React Hook Form, Zod | Fetch and cache API data, manage forms, and validate values and responses. |
| Frontend audio and charts | WaveSurfer.js, Recharts | Preview audio waveforms and chart model evaluation scores. |
| Backend | Python 3.14, FastAPI, Uvicorn, Pydantic | Run the API and validate requests, responses, and settings. |
| Audio and machine learning | SoundFile, NumPy, SciPy, scikit-learn | Decode audio, compute features, and fit the current logistic regression models. PyTorch is included in the research dependencies, while the current classifier uses scikit-learn. |
| Storage | JSON, JSONL, SQLite, optional Cloud Firestore | Store metadata and model records, index imported examples, and query prepared segments. |
| Development | npm, uv, ESLint, TypeScript, Node test runner, pytest | Install dependencies, check code, and run tests. |

## 3. Frontend file map

Paths in this section start inside `ai-music-analyzer-fe/frontend`.

| File or folder | What happens there |
| --- | --- |
| `app/layout.tsx` | Sets the browser title and renders the Melodify header, navigation, and theme switch. |
| `app/page.tsx` | Renders the home page and its Analyze, History, and AI Assistant cards. |
| `app/[section]/page.tsx` | Routes Analysis, History, AI Assistant, Training, Models, Experiments, and Settings. |
| `app/datasets/` | Contains the dataset manager and dataset explorer pages. |
| `app/api/` and `lib/*-proxy.ts` | Receive same-origin browser requests and forward supported requests to FastAPI over loopback. |
| `components/classifier-view.tsx` | Handles file selection and preview on Analysis, model training, model listings, and experiment comparisons. |
| `components/sample-audio.tsx` and `components/song-results.tsx` | Render audio playback, instrument scores and time ranges, melody notes, and result export. |
| `components/analysis-library.tsx` | Contains Melo’s static chat preview and the saved-history component. The History route currently shows a placeholder. |
| `components/dataset-view.tsx`, `dataset-jobs.tsx`, and `explorer-view.tsx` | Handle dataset settings, import, preparation and validation, and browsing audio samples. |
| `lib/classifier-api.ts`, `lib/contracts.ts`, and other `lib/` modules | Define API calls, response validation, shared types, and audio limits. |
| `app/globals.css` and `components/workstation-ui.tsx` | Define shared styles, cards, alerts, tables, and waveform banners. |
| `tests/` | Contains unit tests and integration checks. |

## 4. Backend file map

Paths in this section start inside `ai-music-analyzer-be`.

| File or folder | What happens there |
| --- | --- |
| `backend/__main__.py` and `backend/main.py` | Start the local API, initialize services and storage, and check whether startup training is needed. |
| `backend/routes/` | Define the HTTP endpoints for system status, datasets, jobs, models, and analyses. |
| `backend/services/` | Import datasets, browse samples, manage preparation and validation jobs, and report system status. |
| `config/` | Defines environment settings, supported dataset sources, and split policies. |
| `musicai/datasets.py` and `musicai/taxonomy.py` | Read source-specific labels and map them to the app’s instrument classes. |
| `musicai/segments.py` and `musicai/preparation_job.py` | Create and index short labeled audio segments with train, validation, and test splits. |
| `musicai/classifier.py` | Extracts spectral features, trains the baseline, calculates evaluation scores, and predicts instruments. |
| `musicai/pitch.py` | Tracks the dominant pitch and converts it into estimated note events. |
| `musicai/storage.py` and `musicai/firestore.py` | Read and write local records or configured Firestore metadata. |
| `scripts/` | Contains commands for dataset preparation, generating test tones, and migrating metadata to Firestore. |
| `data/`, `artifacts/`, and `tests/` | Hold source audio, generated indexes and records, and backend tests, respectively. |

## 5. How the pieces work together

1. **Import.** Put an extracted dataset under `ai-music-analyzer-be/data/` or the configured `MUSICAI_DATASET_ROOT`. On `/datasets`, select its source, enter the relative folder, enable the source, review and accept its terms, save, and import. Supported sources include IRMAS, Slakh2100, MedleyDB, NSynth, and MAESTRO. Each source expects a specific layout. See the [dataset guide](../../ai-music-analyzer-be/docs/datasets.md).
2. **Prepare.** The backend indexes the source audio and labels. Preparation creates segment records and assigns them to training, validation, or test splits.
3. **Train.** Open `/training` directly and select a prepared configuration. The backend learns one logistic regression per eligible instrument. It needs known examples of both presence and absence for each instrument it learns. The 5,000 synthetic clips are generated test tones for checking the workflow.
4. **Evaluate.** Open `/models` to see registered models or `/experiments` to compare saved runs. Micro-F1 combines precision and recall across known labels. The quality of the evaluation depends on the available labels and how recordings were split.
5. **Preview audio.** On `/analysis`, select or drop an MP3, WAV, or FLAC. The limit is five minutes and 32 MiB. You can preview playback after selecting a file.
6. **Understand the analysis path.** When enabled, the browser sends audio to the Next.js API. Next.js forwards it to FastAPI. The backend produces instrument scores, time ranges, and dominant melody notes, then saves the results. It processes uploaded audio in memory and stores the results without the audio file.

## 6. Current screen behavior

- **Home `/`** links to Analyze, History, and AI Assistant. The top bar also has a dark theme switch.
- **Analysis `/analysis`** allows selecting and previewing audio. **Analyze audio** is temporarily disabled even after selecting a file. The backend analysis endpoint still exists.
- **History `/history`** displays **Need to create**. Saved records are hidden on this page and remain in storage.
- **AI Assistant `/assistant`** shows Melo’s sample conversation. Messaging is disabled and the preview makes no AI or analysis requests.
- **Training `/training`** is available directly even though its top-bar link is hidden. Research pages also include `/datasets`, `/datasets/explorer`, `/models`, `/experiments`, and `/settings`.

## 7. Run and check the project on Windows

**Backend terminal.** From `ai-music-analyzer-be`, use 64-bit Python 3.14 and uv. If using Firestore, follow the backend README for the additional dependency and configuration.

```powershell
uv sync --locked --group research
uv run --locked --group research python -m backend
```

**Frontend terminal.** From `ai-music-analyzer-fe/frontend`, use Node.js 24 and npm.

```powershell
npm.cmd ci
npm.cmd run dev
```

- Open the frontend at `http://127.0.0.1:3000` and check the backend at `http://127.0.0.1:8000/api/system`.
- For a custom backend port, set `MUSICAI_PORT` in the backend and match it with `MUSICAI_BACKEND_PORT` in the frontend. The project keeps these environment variable names under the Melodify brand.
- Frontend checks are `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd test`. The integration suite is `npm.cmd run test:integration`.
- Backend tests run with `uv run --locked --group research pytest -q`.

## 8. Where to read next

1. [Frontend README](../README.md) for setup and project commands.
2. [Backend README](../../ai-music-analyzer-be/README.md) for training, local storage, and Firestore.
3. [Frontend API mapping](../docs/api-contracts.md) and [backend API contracts](../../ai-music-analyzer-be/docs/api-contracts.md) to trace a request from the browser to FastAPI.

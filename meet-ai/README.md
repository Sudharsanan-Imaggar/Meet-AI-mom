# MeetAI — Local meeting transcription and task tracking

MeetAI is a local-first app with a React + Vite frontend, Express API, SQLite persistence, account sign-in, and local OpenAI Whisper speech recognition. No paid API key is required. Audio is transcribed by the Python Whisper package on the same computer.

## Requirements (Windows)

- Node.js 20 LTS or newer
- Python 3.10–3.12 recommended
- FFmpeg installed and available on PATH for formats Whisper cannot decode directly
- Internet for initial npm/Python packages and the first Whisper model download; after setup the model is cached locally

## 1. Install backend dependencies

Open PowerShell in the project root:

```powershell
cd backend
npm install express cors multer better-sqlite3 dotenv
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

If PowerShell blocks activation, use `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal, then activate again. Install FFmpeg if needed and confirm `ffmpeg -version` works.

The default Whisper model is `base`. Its first use downloads the model. For a smaller/faster model, edit `transcribe.py` and change `whisper.load_model("base")` to `"tiny"`. Accuracy and speed depend on the model and hardware.

## 2. Start backend

Keep the backend terminal in `meet-ai/backend`:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`. SQLite is created automatically at `backend/data/meetai.db`.

The backend automatically uses `backend/.venv` when it exists and detects FFmpeg installed through WinGet. For a different Python or FFmpeg installation, set `PYTHON_EXECUTABLE` and/or `FFMPEG_EXECUTABLE` in `backend/.env` to the full executable paths, for example:

```env
PYTHON_EXECUTABLE=C:\path\to\meet-ai\backend\.venv\Scripts\python.exe
FFMPEG_EXECUTABLE=C:\path\to\ffmpeg\bin\ffmpeg.exe
```

## 3. Start frontend

Open a second terminal from the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL Vite prints, usually `http://localhost:5173`.

## Workflow

1. Upload a supported recording and give it a title.
2. The Express backend stores the uploaded audio temporarily and invokes local Whisper.
3. The transcript and meeting record are saved to SQLite.
4. Open a meeting, edit the transcript and save changes.
5. Click **Extract tasks**. Review suggestions; the extractor uses simple keyword rules, not an LLM.
6. Edit the title, assignee and due date, then save individual suggestions or all suggestions.
7. On the upload page, enter a meeting title and choose **Start meeting recording**. Select the meeting tab and enable tab audio, then allow microphone access to include your own voice. Stop the recording to upload the mixed audio for local Whisper transcription.
8. On a meeting page, click **Generate MOM** to create and save Markdown meeting minutes with Gemini, including speakers when labeled, discussion points, decisions, action items, risks, and next steps. Set `GEMINI_API_KEY` in `backend/.env`; optionally set `GEMINI_MODEL` to choose another supported model. MOM generation uses Gemini's background Interactions API for longer transcripts.
9. Use **Download PDF** on the minutes card and choose **Save as PDF** in the browser print dialog.
10. Use Tasks to edit task fields, mark items Pending/Completed, or delete them.

## Accounts

Create an account with a name, email and matching password entries of at least 8 characters. Passwords are stored as salted scrypt hashes, sign-in sessions use HTTP-only cookies, and meeting/task API access requires a valid session and acceptance of the recording disclaimer. Each new session must accept the disclaimer before entering the dashboard. Each account sees only its own meetings and tasks. Existing meetings without an account are assigned to the first account created after this upgrade. This local-first prototype does not provide email verification or password recovery; use a unique password.

## API

- `GET /api/health`
- `POST /api/auth/signup` — JSON `{ "name": "...", "email": "...", "password": "...", "passwordConfirmation": "..." }`
- `POST /api/auth/signin` — JSON `{ "email": "...", "password": "..." }`
- `GET /api/auth/me` — current user and disclaimer acceptance status
- `POST /api/auth/accept-disclaimer` — accept the disclaimer for the current session
- `POST /api/auth/signout`
- `GET /api/dashboard`
- `POST /api/meetings` — multipart form fields `title` and `audio`
- `GET /api/meetings`
- `GET /api/meetings/:id`
- `PUT /api/meetings/:id/transcript` — JSON `{ "transcript": "..." }`
- `POST /api/meetings/:id/generate-mom` — generate and save Gemini Minutes of Meeting from the saved transcript
- `POST /api/meetings/:id/extract-tasks`
- `GET /api/tasks`
- `POST /api/tasks`
- `PUT /api/tasks/:id`
- `DELETE /api/tasks/:id`

## Sample transcript for testing task extraction

You can paste this text into a meeting transcript editor, save it, and click Extract tasks:

> We need to send the revised proposal to the client. I will prepare the slides for Friday's review. Please assign the testing checklist to Maya. The team discussed the new design. We should follow up with the vendor next week.

Rule-based extraction can miss implied work or flag non-action sentences. It does not infer unknown people or dates; review suggestions before saving. Assignees and due dates are left blank unless entered by a user.

## Manual acceptance checklist

- [ ] Backend starts and `http://localhost:5000/api/health` returns `{ "ok": true, "service": "MeetAI API" }`.
- [ ] Frontend opens at `http://localhost:5173`.
- [ ] A real supported audio file produces a transcript.
- [ ] Unsupported extensions and oversized files return helpful errors.
- [ ] Transcript edits survive restarting the backend.
- [ ] Rule-based extraction returns suggestions from the sample transcript.
- [ ] Tasks can be created, assigned, edited, completed and deleted.
- [ ] Dashboard counts reflect the stored database.
- [ ] Meetings and tasks remain after restart.

## Notes and limitations

- Whisper may be slow on CPU. Keep the upload page open until transcription finishes.
- The app's 100 MB upload limit can be changed with `MAX_AUDIO_MB` in `backend/.env`.
- Meeting capture uses `getDisplayMedia` plus microphone access; browser and operating-system support varies, and the user must select a tab or screen and explicitly enable audio sharing. Tab audio and microphone audio are mixed together; microphone-only capture is allowed if the shared tab provides no audio.
- Gemini MOM generation requires a server-side `GEMINI_API_KEY`. The key is never sent to the frontend.
- Audio files are stored in `backend/uploads`; SQLite records are in `backend/data/meetai.db`. Back up both if you need the audio and records.
- This is an educational local prototype, not a production-secured service. Do not expose it directly to the public internet.
- The interface currently uses Google Fonts as a visual enhancement; the app's core workflow does not depend on them.

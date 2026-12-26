# FinTrack

A personal finance app for tracking spending in Indian rupees. Record a payment, see how it changes your budget and export a monthly statement. Recurring bills stay separate from actual expenses until you mark them paid.

![FinTrack dashboard with sample data](docs/dashboard.png)

## What you can do

- **Transactions** — Search by label or amount, filter by inclusive date range, sort, edit and delete. Income and Expense pages show ten records at a time. Download all exports the full list.
- **Dashboard** — Compare total income and expenses, see the five latest transactions and review 30-day spending and 60-day income.
- **Budget** — Set a monthly cap and limits for individual categories. The most recent plan carries forward. Warnings appear at 70%, 90% and 100%.
- **Bills and EMIs** — Create one-time or recurring reminders. Mark paid records an expense for the oldest unpaid installment. It does not transfer money. Later changes to that expense do not rewrite the bill history.
- **Reports** — Choose a month, download an Excel workbook with three sheets or use Print / Save PDF.
- **Account** — Update your photo and name, change your password and save a single-use recovery code. Password changes invalidate existing sessions.
- **Optional services** — Ask FinTrack uses Gemini to interpret typed questions. The server calculates answers from your records. Quick questions work without Gemini. Brevo sends verification codes and selected alerts to verified recipients.

## Stack

| Layer | Tools |
| --- | --- |
| Interface | React 19, Vite, React Router, Tailwind CSS, Recharts |
| API | Node.js, Express 5, JWT, bcryptjs |
| Storage | MongoDB, Mongoose |
| Reports | ExcelJS, SheetJS, browser printing |

## Run locally

Use Node.js 22.12+ or 24 with npm. Use MongoDB Atlas or a MongoDB replica set for the transactional Mark paid operation. Run these PowerShell commands from the repository root. Keep your existing environment files if you already configured FinTrack.

### API

```powershell
Set-Location backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set MONGODB_URI in backend/.env to your database connection string. For a new setup, use the generated random value as JWT_SECRET. Keep that value private and stable. Leave optional settings empty to use FinTrack without external services. Start the API with `npm run dev`.

### Web app

In another terminal, starting at the repository root:

```powershell
Set-Location frontend/expense-tracker
npm ci
npm run dev
```

Open [FinTrack](http://localhost:5173). Create a test account and store the recovery code privately. If using a different port or host, set CLIENT_URL to the exact browser origin and VITE_API_BASE_URL to the API origin without a trailing slash.

## Configuration

| Setting | Location | Purpose |
| --- | --- | --- |
| MONGODB_URI, JWT_SECRET | Backend | Database and authentication |
| PORT, CLIENT_URL | Backend | API port and allowed frontend origin |
| BREVO_API_KEY, BREVO_SENDER_EMAIL | Backend | Transactional email with a verified sender |
| GEMINI_API_KEY | Backend | Typed questions and opt-in budget tips |
| VITE_API_BASE_URL | Frontend | Public API origin, defaults to http://localhost:8000 |

Never commit .env files. Browser settings are public. Typed questions are sent to Google. Keep private information out of questions. Budget tips send spending status and a category threshold flag. Email delivery uses Brevo and includes the recipient and message contents.

## Checks

```powershell
npm --prefix backend test
npm --prefix frontend/expense-tracker run lint
npm --prefix frontend/expense-tracker run build
```

The backend tests use sample records and local HTTP requests. See [review notes](docs/REVIEW.md) for remaining integration checks.

## Deployment

Build the web app from frontend/expense-tracker and serve dist with a single-page fallback to index.html. Set VITE_API_BASE_URL before the build. Run the API as one persistent Node process from backend with `npm start`. Set CLIENT_URL to the HTTPS frontend origin. The alert scanner uses a one-minute interval and requires a running process. A sleeping instance can miss a scheduled alert. The backend Vercel config inherited from the project does not provide a persistent scheduler.

## Credits

FinTrack is maintained by Ankit Kumar Gupta. The original project materials identify [Spendly by Osagani Perera](https://github.com/Osagani31/Spendly) as the starting point. Retain upstream attribution and check the original usage terms before publishing.

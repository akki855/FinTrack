# FinTrack review

The [desktop](dashboard.png) and [mobile](mobile.png) screenshots use sample data.

## Checked

- Frontend production build and ESLint passed.
- Five backend tests passed, including profile preflight and reading back income and expense Excel files.
- Chromium checks covered eight pages with simulated API responses at widths ranging from 320 to 1366 pixels. Both add forms fit at 360 × 640. These checks do not verify live database writes.

## Before publishing

- Start the backend with a test database and the frontend with its actual origin allowed by CLIENT_URL. Register a test account, save its recovery code privately, log out, log back in and verify a profile change survives refresh.
- Add, edit and delete a sample transaction. Compare the dashboard, monthly report and exported amounts. Check month boundaries in Indian time.
- Test budget allocation with a replica set. Keep the backend running for scheduled reminders. Confirm the notification bell, Brevo delivery to your own test address and Gemini responses using your own configuration.
- Confirm the original project's license allows redistribution and keep required attribution. Keep secrets out of Git.

The reviewed version stores compressed new signup photos with the account. Existing upload files should be retained. Recent Transactions still links to Expenses and the button now says Expenses. The financial chart compares income and expenses with balance shown separately in the center.

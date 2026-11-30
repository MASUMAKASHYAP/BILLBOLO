## Start with One Command (Docker)
No secret keys or `.env` files needed. Clone and run:

```bash
git clone https://github.com && cd billbolo && docker compose up --build
```

Then open **`http://localhost:8080`** in **Google Chrome** or **Microsoft Edge**.

# BillBolo — Bolo aur Bill Bharo

A voice-first electricity bill payment assistant designed for parents and grandparents (45+) in Tier 2/3 towns (Assam, UP, Bihar, Maharashtra) who face friction with English apps, 13-digit consumer numbers, and UPI PINs.

## Zero-Secret-Key Quickstart
This repository runs **100% locally with zero API keys, `.env` files, or backend setup**.

### Option 1: Run via Local Server (Recommended)
```bash
git clone https://github.com
cd billbolo
npx serve .
```
Open the local URL shown in your terminal in **Google Chrome** or **Microsoft Edge**.

### Option 2: Direct File Open
Simply double-click `index.html` to open it in Chrome/Edge.

---

## Judge Demo Script (30 Seconds)
1. Click the green **🎤 BOLIYE** button (or click **Simulate Voice** if testing in a quiet room).
2. Say: *"Bijli bill jama karna hai"*
3. When asked, say a consumer number (e.g., *"1042008912345"*).
4. Hear the fetched APDCL bill (`₹840`, due `28th`).
5. Say: *"Haan bhar do"* (or *"Hoi"* in Assamese) to trigger mock UPI Autopay confirmation and voice receipt.
6. **Repeat-User Memory Test:** Refresh the page and click **🎤 BOLIYE** again — BillBolo remembers your consumer number from last month and skips straight to bill confirmation.

# Campus Hiring Evaluation — Full Stack

This repository contains the complete implementation for the Affordmed Campus Hiring Evaluation Full Stack track (Stages 1 to 7).

---

## 📂 Repository Structure

- **`notification-system-design.md`** — Design documentation for Stages 1 to 6.
- **`priority-inbox.js`** — Node.js script implementing the priority inbox scoring algorithm (Stage 6).
- **`notification-app-be/`** — Express.js backend acting as a proxy server to the protected Affordmed API (Stage 7).
- **`notification-app-fe/`** — React Vite frontend with All Notifications and Priority Inbox routing, type filters, and pagination (Stage 7).

---

## ⚡ Setup & How to Run

### 1. Prerequisites
- Node.js (v18+ recommended)
- Access token received from Affordmed

### 2. Configure Environment Variables
Create a `.env` file in the `notification-app-be/` folder:
```env
EVAL_ACCESS_TOKEN=your_bearer_token_here
EVAL_BASE_URL=http://4.224.186.213/evaluation-service
PORT=5000
```

### 3. Run Backend Proxy
```bash
cd notification-app-be
npm install
node server.js
```
The backend will run on `http://localhost:5000`.

### 4. Run Frontend App
```bash
cd notification-app-fe
npm install
npm run dev
```
The frontend will run on `http://localhost:3000`.

### 5. Run Standalone Priority Inbox Script (Stage 6)
```bash
EVAL_ACCESS_TOKEN=your_bearer_token_here node priority-inbox.js
```

---

## 📈 Stage 6 Scoring Algorithm
The notifications are scored and ranked descending using:
$$\text{Priority Score} = (\text{Type Weight} \times 0.6) + (\text{Recency Score} \times 0.4)$$

- **Type Weights:** Placement = 3, Result = 2, Event = 1
- **Recency Score:** Normalized between 0.0 (oldest) and 1.0 (most recent).

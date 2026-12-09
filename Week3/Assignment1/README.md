# Full Stack To-Do Application (Week 3 — Assignment 1)

A full-stack **MERN** To-Do application connecting a JWT-authenticated Express + MongoDB backend with a React + React Router frontend.

## Structure
- `server/` — Express.js REST API, Mongoose `User` & `Task` models, `bcryptjs` password hashing, and JWT middleware
- `client/` — React + Vite + React Router (`/login`, `/register`, `/tasks`, `/profile`) connected to `/api`

## Running Locally

1. **Start Backend (`server/`):**
   ```powershell
   cd c:\SkillNexis\Week3\Assignment1\server
   npm install
   npm run dev
   ```
   *(Uses your MongoDB Atlas URI in `server/.env` with database `week3_todo_app`.)*

2. **Start Frontend (`client/`):**
   ```powershell
   cd c:\SkillNexis\Week3\Assignment1\client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`, register an account, and manage your tasks.

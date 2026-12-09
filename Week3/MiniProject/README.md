# Task Manager Application (Week 3 — Mini Project)

A full-stack **MERN** task tracking web application with JWT user authentication, multi-criteria filtering, Kanban Board & List views, and MongoDB persistence.

## Features
- **Authentication:** User registration & login (`bcryptjs` + JWT), protected routes (`/board`, `/overview`)
- **Task Tracking:** Create, edit, delete, and move tasks across **To Do**, **In Progress**, and **Completed** stages
- **Filtering & Views:** Filter by status, priority, category, search query, and sort order; toggle between **Board View** and **List View**
- **Overview Page:** Live completion progress bar and status/category breakdown

## Run Locally

1. **Start Backend (`server/`):**
   ```powershell
   cd c:\SkillNexis\Week3\MiniProject\server
   npm install
   npm run dev
   ```
   *(Uses your MongoDB Atlas URI in `server/.env` with database `week3_task_manager`.)*

2. **Start Frontend (`client/`):**
   ```powershell
   cd c:\SkillNexis\Week3\MiniProject\client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

# Project Management Dashboard (`SprintBoard` — Week 4 Capstone)

An end-to-end **MERN** Project Management Dashboard featuring multiple boards, customizable lists, rich task cards with **drag-and-drop** persistence, checklists, comments, activity audit logs, and **Role-Based Access Control (RBAC)**.

## Architecture
- `server/` — Express.js REST API, Mongoose models (`User`, `Board`, `List`, `Card`, `Activity`), `bcryptjs` password hashing, JWT authentication, and RBAC permission middleware
- `client/` — React + Vite + React Router (`/login`, `/register`, `/boards`, `/boards/:boardId`) with HTML5 drag-and-drop across lists and within columns

## Role-Based Access Control (RBAC)

| Role | View Boards & Cards | Drag / Create / Edit Cards & Comment | Create / Rename / Reorder / Delete Lists & Invite Team | Delete Board & Remove Members |
| :--- | :---: | :---: | :---: | :---: |
| **Admin** | Yes | Yes | Yes | Yes |
| **Manager** | Yes | Yes | Yes | No |
| **Member** | Yes | Yes | No | No |
| **Viewer** | Yes (Read-Only) | No | No | No |

## Run Locally

1. **Start Backend (`server/`):**
   ```powershell
   cd c:\SkillNexis\Week4\ProjectManagement\server
   npm install
   npm run dev
   ```
   *(Configured with your Week 2 MongoDB Atlas URI using database `week4_project_management`.)*

2. **Start Frontend (`client/`):**
   ```powershell
   cd c:\SkillNexis\Week4\ProjectManagement\client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`, register as an **Admin** (or any role), create a board with starter lists, and test drag-and-drop plus team role invitations.

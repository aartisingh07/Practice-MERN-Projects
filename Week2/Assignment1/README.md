# To-Do List REST API (Week 2 — Assignment 1)

A RESTful To-Do List API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**, packaged with a ready-to-import **Postman** collection.

## Endpoints

| Method | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API health check and endpoint list |
| `GET` | `/api/tasks` | List all tasks (supports `?completed=`, `?priority=`, `?search=`) |
| `GET` | `/api/tasks/:id` | Fetch a single task by MongoDB ID |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` / `PATCH` | `/api/tasks/:id` | Update task fields (`title`, `description`, `completed`, `priority`, `dueDate`) |
| `PATCH` | `/api/tasks/:id/toggle` | Toggle `completed` status |
| `DELETE` | `/api/tasks/:id` | Delete a task by ID |

## Setup & Run

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Configure MongoDB in `.env` (copied from `.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/todo_api
   ```
   *(Replace `MONGO_URI` with your MongoDB Atlas connection string if using Atlas.)*
3. Start the server:
   ```powershell
   npm run dev
   ```
4. Import `postman/To-Do-API.postman_collection.json` into **Postman** and run **Create Task** first — its test script automatically saves `taskId` for the Get, Update, Toggle, and Delete requests.

# Notes App Backend (Week 2 — Mini Project)

A JWT-secured Notes-Taking REST API built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **bcryptjs**, and **JSON Web Tokens (JWT)**.

## Features
- User registration and login with encrypted passwords (`bcryptjs`) and JWT issuance
- All `/api/notes` endpoints protected by `Authorization: Bearer <token>` middleware
- Per-user note isolation (users can only read, update, pin, archive, or delete their own notes)
- Search (`?search=`), category filter (`?category=`), pin/archive filters (`?pinned=`, `?archived=`)

## Endpoints

| Method | Route | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user and receive JWT |
| `POST` | `/api/auth/login` | Public | Login user and receive JWT |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile |
| `GET` | `/api/notes` | JWT | List & filter current user's notes |
| `POST` | `/api/notes` | JWT | Create a new note |
| `GET` | `/api/notes/:id` | JWT | Fetch a single owned note |
| `PUT` / `PATCH` | `/api/notes/:id` | JWT | Update an owned note |
| `PATCH` | `/api/notes/:id/pin` | JWT | Toggle `pinned` flag |
| `PATCH` | `/api/notes/:id/archive` | JWT | Toggle `archived` flag |
| `DELETE` | `/api/notes/:id` | JWT | Delete an owned note |

## Setup & Postman Testing
1. `npm install`
2. Ensure `.env` has your MongoDB Atlas URI (database `notes_app_api`) and `JWT_SECRET`.
3. `npm run dev`
4. Import `postman/Notes-App-API.postman_collection.json` in Postman. Run **Register User** (or **Login User**) first to save `authToken`, then **Create Note** to save `noteId` automatically.

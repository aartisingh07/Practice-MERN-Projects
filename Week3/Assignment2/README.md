# Image Upload Feature (Week 3 — Assignment 2)

A full-stack image upload and preview gallery built with **Express + Multer** on the backend and **React + Vite** on the frontend.

## Endpoints (`server/`)
- `GET /api/images` — List all uploaded image records
- `POST /api/images/upload` — Upload a single image (`image` multipart field, max 5 MB; supports JPEG, PNG, WebP, GIF, AVIF)
- `DELETE /api/images/:id` — Remove an uploaded image from disk and metadata store
- `GET /uploads/:filename` — Static file serving for uploaded images

## Run Locally

1. **Start Backend (`server/`):**
   ```powershell
   cd c:\SkillNexis\Week3\Assignment2\server
   npm install
   npm run dev
   ```
2. **Start Frontend (`client/`):**
   ```powershell
   cd c:\SkillNexis\Week3\Assignment2\client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`, select or drag an image to preview it live before uploading, then view or delete it from the gallery.

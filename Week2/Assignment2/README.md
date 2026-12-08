# User Authentication API (Week 2 — Assignment 2)

A RESTful authentication service built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **bcryptjs**, and **JSON Web Tokens (JWT)**.

## Endpoints

| Method | Route | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Health check and endpoint summary |
| `POST` | `/api/auth/register` | Public | Register a new user, hash password, and return JWT |
| `POST` | `/api/auth/login` | Public | Verify credentials and return JWT |
| `GET` | `/api/auth/me` | Protected (`Bearer <token>`) | Return authenticated user profile |
| `PATCH` | `/api/auth/password` | Protected (`Bearer <token>`) | Verify current password and update password |

## Setup & Testing

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Update `.env` with your MongoDB URI (`MONGO_URI`) and a strong `JWT_SECRET`.
3. Start the server:
   ```powershell
   npm run dev
   ```
4. Import `postman/User-Auth-API.postman_collection.json` into **Postman**. Running **Register User** or **Login User** automatically stores the returned JWT into `{{authToken}}` for the protected requests.

# Mini Store – E-Commerce Web App (Express + MongoDB)

## Run
1. Install Node.js and MongoDB (or use a MongoDB Atlas URI).
2. `cp .env.example .env` and edit values.
3. `npm install && npm start` → http://localhost:3000

Default admin (auto-seeded): `admin@store.com` / `admin123`. Anyone who registers is a normal `user`.

## Features
- Product catalog with search, cart (kept in localStorage), checkout with stock validation
- JWT login, bcrypt passwords, role-based access (admin / user)
- Admin: add/edit/delete products, view all orders, update order status
- User: view own orders and tracking status

## API
| Method | Route | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/products?q= | public |
| POST/PUT/DELETE | /api/products(/:id) | admin |
| POST | /api/orders | user |
| GET | /api/orders | user (own) / admin (all) |
| PUT | /api/orders/:id/status | admin |

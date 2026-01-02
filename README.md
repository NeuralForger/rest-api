# CRUD REST API (Node + Express)

Simple example implementing CRUD endpoints for `items` using Express.

Run:

```bash
npm install
npm run start    # production
# or
npm run dev      # development (needs nodemon)
```

Endpoints:

- `GET /items` — list all items
- `GET /items/:id` — get item by id
- `POST /items` — create item { name: string, data?: any }
- `PUT /items/:id` — update item
- `DELETE /items/:id` — delete item

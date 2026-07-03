# Backend System — Step 1: Foundation

This is the foundation of your NestJS backend: Docker, Prisma (PostgreSQL), and
global security (rate limiting + caching + helmet). Auth, Users, and Mail modules
come in the next steps.

## What's in this step

```
backend-system/
├── docker-compose.yml     # Runs Postgres + Redis + the API together
├── Dockerfile              # How the API container is built
├── .env.example             # Copy to .env and fill in real values
├── prisma/
│   └── schema.prisma        # Database design: User, VerificationCode, RefreshToken, Task
└── src/
    ├── main.ts               # App entry point (helmet, CORS, validation, error filter)
    ├── app.module.ts          # Wires up ThrottlerModule (rate limit) + CacheModule
    ├── config/
    │   └── configuration.ts    # Typed access to environment variables
    ├── prisma/
    │   ├── prisma.service.ts    # Injectable database client
    │   └── prisma.module.ts
    └── common/
        └── filters/
            └── http-exception.filter.ts   # Consistent error JSON responses
```

## How to run it

1. **Copy the env file:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` — at minimum set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` to
   random strings (you can generate one with `openssl rand -hex 32`).

2. **Start Postgres + Redis + the API with Docker:**
   ```bash
   docker compose up --build
   ```
   This will:
   - Start a Postgres container (this is what you'll connect TablePlus to)
   - Start a Redis container
   - Build and run the NestJS API, auto-running `prisma migrate deploy`

3. **Create your first migration** (in a separate terminal, first time only):
   ```bash
   docker compose exec api npx prisma migrate dev --name init
   ```
   This reads `prisma/schema.prisma` and creates the actual tables in Postgres.

4. **Connect TablePlus:**
   - Host: `localhost`
   - Port: `5432`
   - User/Password: whatever you set in `.env` (`DB_USER` / `DB_PASSWORD`)
   - Database: `backend_system`

   You should see the `users`, `verification_codes`, `refresh_tokens`, and `tasks`
   tables once the migration runs.

5. Visit `http://localhost:3000/api` — you won't see much yet (no routes exist
   besides the framework itself), but if it responds without crashing, your
   foundation is working.

## Key concepts explained (for learning)

- **Rate limiting (`ThrottlerModule`)**: Every request is counted per IP. If a
  client exceeds `THROTTLE_LIMIT` requests within `THROTTLE_TTL` seconds, they
  get a `429 Too Many Requests`. This is applied globally via `APP_GUARD` in
  `app.module.ts`, so every route is protected by default — no per-route setup
  needed. We'll add a *stricter* limit specifically on `/auth/login` in Step 2
  to prevent brute-force password guessing.

- **Caching (`CacheModule`)**: An in-memory (later Redis-backed) key-value store
  Nest gives us for free. We'll use it to cache things like "get user profile"
  so we don't hit Postgres on every single request.

- **Prisma**: Instead of writing raw SQL, we define models in `schema.prisma`
  and Prisma generates a fully-typed client (`PrismaService`) we inject into
  our services. `npx prisma studio` also gives you a browser-based DB viewer
  if you want an alternative to TablePlus.

- **Global exception filter**: Ensures that no matter what error happens
  anywhere in the app, the client always gets back a consistent JSON shape
  and we never accidentally leak stack traces or internal details.

## Next: Step 2

Once you've confirmed this runs and you can see the tables in TablePlus, say
"continue" and we'll build the **Auth module**: JWT access/refresh tokens,
login, `JwtAuthGuard`, and the `RolesGuard` that enforces
Admin / Project Manager / Production Worker permissions.

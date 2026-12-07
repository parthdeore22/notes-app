# Notes App

A small full-stack notes app (Nginx + Node.js/Express + PostgreSQL) containerized with Docker Compose and deployed on AWS EC2.

## Run locally

1. Install Docker Desktop.
2. Copy the settings template and set a real database password:
   `Copy-Item .env.example .env`   (then edit `POSTGRES_PASSWORD` in `.env`)
3. Start everything: `docker compose up -d --build`
4. Open http://127.0.0.1/
5. Stop: `docker compose down` (data is kept in a named volume).

Only port 80 is published. The API and database are not reachable from outside the containers.
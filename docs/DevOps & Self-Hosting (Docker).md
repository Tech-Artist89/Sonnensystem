Fokus: Containerisierung und Deployment auf deinem eigenen Server.

5.1 Docker Compose Setup
Du erstellst eine docker-compose.yml, die alle Services verbindet:

YAML

version: '3.8'
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: cosmos_db
    volumes:
      - postgres_data:/var/lib/postgresql/data

  backend:
    build: ./backend
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    depends_on:
      - db

  frontend:
    build: ./frontend
    ports:
      - "80:80"
5.2 Deployment-Strategie
Entwicklung: Auf dem lokalen PC mit docker-compose up.

Production: Git Push auf deinen Server.

Reverse Proxy: Nginx auf deinem Server leitet deine Domain (z.B. space.deine-domain.de) an den Frontend-Container weiter.
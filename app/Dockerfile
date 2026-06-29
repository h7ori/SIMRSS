# syntax=docker/dockerfile:1
# ============================================================
# Dockerfile — SIMRS Backend + Frontend (for local testing)
# ============================================================

FROM node:20-alpine AS base
WORKDIR /app

# Install backend dependencies
COPY backend/package*.json ./backend/
RUN cd backend && npm install --production

# Copy all app files
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# The backend serves the frontend as static files
WORKDIR /app/backend

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

CMD ["node", "server.js"]

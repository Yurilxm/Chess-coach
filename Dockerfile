# Chess Coach - Python (FastAPI) + React (Vite) multi-stage

# ---------- Python Backend ----------
FROM python:3.11-slim AS backend

WORKDIR /app/backend

# System deps for stockfish, chess engines
RUN apt-get update && apt-get install -y --no-install-recommends \
    stockfish \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]


# ---------- Frontend Builder ----------
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci --prefer-offline --no-audit --no-fund

COPY frontend/ .
RUN npm run build


# ---------- Runtime (Nginx serving frontend + proxy to backend) ----------
FROM nginx:alpine AS runtime

# Copy frontend build
COPY --from=frontend-builder /app/frontend/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy backend (will run via supervisor or separate container)
# For simplicity, we'll run backend separately via docker-compose

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
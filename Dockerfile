FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM python:3.13-slim-bookworm AS wheels
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev pkg-config default-libmysqlclient-dev
COPY requirements.txt .
RUN pip wheel -r requirements.txt --wheel-dir /wheels

FROM python:3.13-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libmariadb3 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY isrgrootx1.pem ./isrgrootx1.pem
COPY --from=wheels /wheels /wheels
RUN pip install --no-index /wheels/*.whl && rm -rf /wheels
COPY backend/ backend/
COPY database/migrations/ database/migrations/
COPY --from=web /web/dist client/dist
USER 10001
EXPOSE 8000
CMD ["sh", "-ec", "python -m backend.demo && exec gunicorn --bind 0.0.0.0:8000 --workers 2 backend.showcase:app"]

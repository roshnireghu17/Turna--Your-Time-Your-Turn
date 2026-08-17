# Stage 1: Build & Dependencies
FROM python:3.12-slim AS builder

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    default-libmysqlclient-dev \
    pkg-config \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --user -r requirements.txt

# Stage 2: Production Minimal Image
FROM python:3.12-slim AS runner

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/home/turnauser/.local/bin:$PATH" \
    PORT=8000

# Install runtime dependencies only
RUN apt-get update && apt-get install -y --no-install-recommends \
    default-mysql-client \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for OpenShift compatibility (UID 1001)
RUN groupadd -g 1001 turnauser && \
    useradd -u 1001 -g turnauser -m -s /bin/bash turnauser

# Copy installed python wheels from builder
COPY --from=builder --chown=turnauser:turnauser /root/.local /home/turnauser/.local

# Copy application source code
COPY --chown=turnauser:turnauser . .

# Set permissions
RUN mkdir -p /app/staticfiles /app/media /tmp && \
    chown -R turnauser:turnauser /app /tmp && \
    chmod -R 775 /app /tmp

USER 1001

EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8000/healthz/ || exit 1

CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "3", "--threads", "2", "--timeout", "60", "turna.wsgi:application"]

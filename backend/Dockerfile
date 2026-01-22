# ==========================================
# Stage 1: Base Image with Dependencies
# ==========================================
FROM python:3.11-slim as base

# Set environment variables
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN groupadd -r cosmos && useradd -r -g cosmos cosmos

# Set working directory
WORKDIR /app

# Copy and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ==========================================
# Stage 2: Development Image (Hot-Reload)
# ==========================================
FROM base as development

# Install development dependencies
RUN pip install --no-cache-dir watchfiles

# Copy application code
COPY --chown=cosmos:cosmos ./app ./app

# Create data directory for ephemeris files with correct permissions
RUN mkdir -p /app/data/ephemeris && chown -R cosmos:cosmos /app/data

# Switch to non-root user
USER cosmos

# Expose FastAPI port
EXPOSE 8000

# Start with uvicorn hot-reload enabled
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--reload", \
     "--reload-dir", "/app/app", \
     "--log-level", "info"]

# ==========================================
# Stage 3: Production Image (Optimized)
# ==========================================
FROM base as production

# Copy application code
COPY --chown=cosmos:cosmos ./app ./app

# Create data directory for ephemeris files with correct permissions
RUN mkdir -p /app/data/ephemeris && chown -R cosmos:cosmos /app/data

# Switch to non-root user
USER cosmos

# Expose FastAPI port
EXPOSE 8000

# Start with Gunicorn + Uvicorn workers (production-ready)
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--workers", "4", \
     "--log-level", "info"]

# COSMOS-OS Resource Requirements

## Minimal System Requirements

### Development Environment

| Component | CPU | RAM | Disk | Notes |
|-----------|-----|-----|------|-------|
| PostgreSQL | 0.25 cores | 256 MB | 1 GB | Minimal load |
| FastAPI Backend | 0.5 cores | 512 MB | 500 MB | Hot-reload overhead |
| Nginx Frontend | 0.25 cores | 128 MB | 200 MB | Static files |
| **Total** | **1 core** | **~1 GB** | **~2 GB** | Plus OS overhead |

### Production Environment (Empfohlen)

| Component | CPU | RAM | Disk | Notes |
|-----------|-----|-----|------|-------|
| PostgreSQL | 1 core | 1 GB | 10 GB | Mit Backups |
| FastAPI Backend | 2 cores | 2 GB | 1 GB | 4 Uvicorn workers |
| Nginx Frontend | 0.5 cores | 256 MB | 500 MB | Compressed assets |
| **Total** | **3.5 cores** | **~3.5 GB** | **~12 GB** | Mit 30% Headroom |

## Detaillierte Resource-Analyse

### Database (PostgreSQL 15)

**Baseline (Development)**:
- RAM: 256 MB (shared_buffers: 64MB, effective_cache: 128MB)
- CPU: Minimal (idle: <5%, queries: 10-20%)
- Disk I/O: <10 MB/s
- Storage: ~500 MB (inkl. Logs)

**Production (Optimiert)**:
```yaml
POSTGRES_SHARED_BUFFERS: 256MB      # 25% of RAM
POSTGRES_EFFECTIVE_CACHE_SIZE: 1GB  # 75% of RAM
POSTGRES_MAX_CONNECTIONS: 100
POSTGRES_WORK_MEM: 4MB
```

**Wachstums-Schätzung**:
- Celestial Bodies: ~1 KB/Eintrag
- 10.000 Objekte: ~10 MB Daten
- Indexes: ~2x Datengröße = ~20 MB
- WAL/Logs: ~100 MB/Tag

### Backend (FastAPI)

**Baseline (Development - 1 Worker)**:
- RAM: 150-200 MB (Python 3.11 base)
- CPU: 5-10% idle, 30-50% unter Last
- Startup-Zeit: ~3-5 Sekunden

**Production (4 Uvicorn Workers)**:
- RAM: ~500 MB (125 MB × 4 workers)
- CPU: 1-2 cores empfohlen
- Connections: 100 concurrent (mit Uvicorn)

**Unter Last (100 req/s)**:
- RAM: +200 MB (Caching, Connections)
- CPU: 80-90% (2 cores)
- Response Time: <100ms (ohne DB)

### Frontend (Nginx)

**Baseline**:
- RAM: 50-80 MB (Nginx master + worker)
- CPU: <5% idle, 10-20% serving
- Disk: 150-200 MB (Angular build)

**Production**:
- RAM: 128 MB (mit Gzip, Caching)
- CPU: 0.5 cores (bis 1000 req/s)
- Bandwidth: ~5 MB initial load (compressed)

**Nginx Worker Konfiguration**:
```nginx
worker_processes: auto  # = CPU cores
worker_connections: 1024
```

## Docker Overhead

| Faktor | Overhead | Bemerkung |
|--------|----------|-----------|
| Docker Daemon | ~100 MB RAM | Systemweit |
| Container Metadata | ~50 MB/Container | Minimal |
| Network (Bridge) | ~10 MB | Pro Netzwerk |
| Volume I/O | <5% | Native Performance |

## Ressourcen-Limits (Empfohlen)

### Development (docker-compose.yml ergänzen)

```yaml
services:
  db:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
        reservations:
          cpus: '0.25'
          memory: 256M

  backend:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 768M
        reservations:
          cpus: '0.5'
          memory: 512M

  frontend:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 256M
        reservations:
          cpus: '0.25'
          memory: 128M
```

### Production Limits

```yaml
services:
  db:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 2G
        reservations:
          cpus: '1.0'
          memory: 1G

  backend:
    deploy:
      resources:
        limits:
          cpus: '4.0'
          memory: 4G
        reservations:
          cpus: '2.0'
          memory: 2G

  frontend:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 512M
        reservations:
          cpus: '0.5'
          memory: 256M
```

## Storage Requirements

### Development

```
I:\Entwicklung\SonnensystemV1\
├── postgres_data/          ~500 MB (Volume)
├── backend/                ~50 MB (Code + Cache)
├── frontend/               ~200 MB (node_modules + build)
└── Docker Images           ~1.5 GB (3 Images)
────────────────────────────────────────────
Total:                      ~2.25 GB
```

### Production

```
/opt/cosmos-os/
├── postgres_data/          ~10 GB (mit Backups)
├── backups/                ~5 GB (7 Tage Retention)
├── logs/                   ~1 GB (Rotated)
└── Docker Images           ~1.5 GB
────────────────────────────────────────────
Total:                      ~17.5 GB
Empfohlen:                  25-30 GB (mit Headroom)
```

## Network Bandwidth

### Development (Local)
- Initial Load: ~5 MB (Frontend Assets)
- API Traffic: <1 KB/Request
- DB Traffic: Internal (Bridge Network)

### Production (Internet)
- Initial Load: ~2 MB (Compressed)
- API Traffic: 10-100 KB/Request (mit Daten)
- Estimated: 10 GB/Monat (100 User/Tag)

## Monitoring Empfehlungen

### Resource Alerts (Prometheus/Grafana)

```yaml
Alerts:
  - CPU > 80% für 5 Minuten
  - RAM > 90% für 2 Minuten
  - Disk > 85%
  - Response Time > 500ms
  - Error Rate > 1%
```

### Resource Monitoring Commands

```bash
# Container Stats (Live)
docker stats cosmos-db cosmos-backend cosmos-frontend

# Disk Usage
docker system df
docker volume ls
du -sh /var/lib/docker/volumes/cosmos_postgres_data

# Memory Usage Detail
docker-compose exec backend free -m
docker-compose exec db free -m

# CPU per Process
docker-compose exec backend top -bn1
```

## Skalierungs-Szenarien

### Horizontal Scaling (Mehrere Backend-Instanzen)

```yaml
backend:
  deploy:
    replicas: 3
    # Nginx Load Balancer ergänzen
```

**Resource Impact**:
- RAM: +500 MB pro Replica
- CPU: +0.5 cores pro Replica
- Load Balancer: +100 MB RAM

### Vertical Scaling (Mehr Ressourcen)

| Szenario | DB RAM | Backend Cores | Frontend RAM |
|----------|--------|---------------|--------------|
| 100 User/Tag | 1 GB | 2 cores | 256 MB |
| 1.000 User/Tag | 2 GB | 4 cores | 512 MB |
| 10.000 User/Tag | 4 GB | 8 cores | 1 GB |

## Hardware-Empfehlungen

### Development Machine
- **CPU**: Intel i5/Ryzen 5 oder besser
- **RAM**: 8 GB (4 GB für Docker)
- **Disk**: 20 GB frei (SSD empfohlen)
- **OS**: Windows/Linux/macOS

### Production Server (Single Node)
- **CPU**: 4 cores / 8 threads
- **RAM**: 8 GB
- **Disk**: 50 GB SSD
- **Network**: 100 Mbps+
- **Backup**: Separate Storage (NAS/S3)

### Cloud Provider (Beispiele)

**AWS**:
- t3.medium (2 vCPU, 4 GB RAM): ~$30/Monat
- RDS PostgreSQL (db.t3.small): ~$25/Monat

**DigitalOcean**:
- Droplet (2 vCPU, 4 GB RAM): ~$24/Monat
- Managed PostgreSQL (1 GB): ~$15/Monat

**Hetzner**:
- CX21 (2 vCPU, 4 GB RAM): ~€5/Monat
- Storage Box 100 GB: ~€3/Monat

## Kosten-Schätzung (Self-Hosted)

### Initiale Kosten
- Server/Hardware: €0 (vorhanden)
- Domain: €10-20/Jahr
- SSL-Zertifikat: €0 (Let's Encrypt)

### Laufende Kosten (Strom)
```
Server: 50W × 24h × 30 Tage × €0.30/kWh = €10.80/Monat
```

### Cloud Alternative
```
AWS t3.small + RDS: ~$55/Monat = $660/Jahr
Hetzner CX21: ~€60/Jahr
```

## Performance Benchmarks (Ziele)

| Metrik | Development | Production |
|--------|-------------|------------|
| API Response Time | <200ms | <100ms |
| Page Load Time | <2s | <1s |
| Database Queries | <50ms | <10ms |
| Concurrent Users | 10 | 100+ |
| Uptime | - | 99.5% |

## Optimierungs-Tipps

1. **PostgreSQL**:
   - Shared Buffers: 25% of RAM
   - Effective Cache: 75% of RAM
   - max_connections anpassen

2. **FastAPI**:
   - Uvicorn workers = CPU cores
   - Connection Pooling nutzen
   - Response Caching implementieren

3. **Nginx**:
   - Gzip Compression Level 6
   - Browser Caching (1 Jahr für Assets)
   - HTTP/2 aktivieren

4. **Docker**:
   - Multi-Stage Builds (bereits implementiert)
   - Layer Caching optimal nutzen
   - Image-Größen minimieren

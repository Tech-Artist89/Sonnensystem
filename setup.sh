#!/bin/bash
# ==========================================
# COSMOS-OS Quick Setup Script
# ==========================================

set -e  # Exit on error

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   COSMOS-OS Docker Setup Script       ║${NC}"
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker ist nicht installiert!${NC}"
    echo "Bitte installieren: https://docs.docker.com/get-docker/"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose ist nicht installiert!${NC}"
    echo "Bitte installieren: https://docs.docker.com/compose/install/"
    exit 1
fi

echo -e "${GREEN}✓ Docker gefunden: $(docker --version)${NC}"
echo -e "${GREEN}✓ Docker Compose gefunden: $(docker-compose --version)${NC}"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠ .env Datei nicht gefunden. Kopiere von .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ .env erstellt${NC}"
    echo -e "${YELLOW}⚠ WICHTIG: Bitte .env bearbeiten und Passwörter ändern!${NC}"
    echo ""
fi

# Check if ports are available
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1 ; then
        echo -e "${RED}❌ Port $port ist bereits belegt!${NC}"
        echo "   Bitte stoppen Sie den Dienst oder ändern Sie den Port in docker-compose.yml"
        return 1
    else
        echo -e "${GREEN}✓ Port $port ist frei${NC}"
        return 0
    fi
}

echo "Prüfe Ports..."
PORT_CHECK=0
check_port 80 || PORT_CHECK=1
check_port 8000 || PORT_CHECK=1
check_port 5432 || PORT_CHECK=1

if [ $PORT_CHECK -eq 1 ]; then
    echo ""
    echo -e "${YELLOW}Möchten Sie trotzdem fortfahren? (y/n)${NC}"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        echo "Setup abgebrochen."
        exit 1
    fi
fi

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}Starting Docker services...${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""

# Build and start containers
docker-compose up -d --build

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}Waiting for services to become healthy...${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""

# Wait for database
echo -n "Waiting for database..."
for i in {1..30}; do
    if docker-compose exec -T db pg_isready -U cosmos -d cosmos_db > /dev/null 2>&1; then
        echo -e " ${GREEN}✓${NC}"
        break
    fi
    echo -n "."
    sleep 1
done

# Wait for backend
echo -n "Waiting for backend..."
for i in {1..30}; do
    if curl -f http://localhost:8000/health > /dev/null 2>&1; then
        echo -e " ${GREEN}✓${NC}"
        break
    fi
    echo -n "."
    sleep 1
done

# Wait for frontend
echo -n "Waiting for frontend..."
for i in {1..30}; do
    if curl -f http://localhost > /dev/null 2>&1; then
        echo -e " ${GREEN}✓${NC}"
        break
    fi
    echo -n "."
    sleep 1
done

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ COSMOS-OS ist erfolgreich gestartet!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo -e "Frontend:      ${GREEN}http://localhost${NC}"
echo -e "Backend API:   ${GREEN}http://localhost:8000/api/docs${NC}"
echo -e "Health Check:  ${GREEN}http://localhost:8000/health${NC}"
echo ""
echo "Logs anzeigen:"
echo "  docker-compose logs -f"
echo ""
echo "Services stoppen:"
echo "  docker-compose down"
echo ""
echo -e "${YELLOW}⭐ Viel Erfolg mit COSMOS-OS!${NC}"
echo ""

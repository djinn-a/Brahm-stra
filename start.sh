#!/bin/bash

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PORT=8788

kill_port() {
    local port=$1
    local pids=$(lsof -ti:$port 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo -e "${YELLOW}Port $port is occupied. Killing existing processes...${NC}"
        echo "$pids" | xargs kill -9 2>/dev/null || true
        sleep 1
        echo -e "${GREEN}Port $port cleared${NC}"
    fi
}

echo ""
echo "Step 1: Clearing ports..."
kill_port $PORT
kill_port 5173

if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ]; then
    echo ""
    echo "Step 2: Installing dependencies..."
    npm install
fi

echo ""
echo "Step 3: Building frontend..."
npm run build

echo ""
echo "Step 4: Starting Wrangler..."
echo -e "${GREEN}Server will be available at: http://localhost:$PORT${NC}"
echo ""

npx wrangler pages dev dist --port $PORT

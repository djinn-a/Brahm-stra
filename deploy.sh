#!/bin/bash

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PROJECT_NAME="brahmashtra"
BRANCH="main"

COMMIT_DIRTY=false
if [ "$1" = "--commit-dirty" ] || [ "$1" = "-d" ]; then
    COMMIT_DIRTY=true
fi

if [ ! -f "package.json" ] || [ ! -f "wrangler.toml" ]; then
    echo -e "${RED}Error: Must run from project root directory${NC}"
    exit 1
fi

echo ""
echo "Step 1: Checking dependencies..."
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ]; then
    npm install
else
    echo -e "${GREEN}Dependencies up to date${NC}"
fi

echo ""
echo "Step 2: Building..."
npm run build
if [ $? -ne 0 ]; then
    echo -e "${RED}Build failed${NC}"
    exit 1
fi
echo -e "${GREEN}Build successful${NC}"

echo ""
echo "Step 3: Deploying..."
DEPLOY_CMD="npx wrangler pages deploy dist --project-name $PROJECT_NAME --branch $BRANCH"
if [ "$COMMIT_DIRTY" = true ]; then
    DEPLOY_CMD="$DEPLOY_CMD --commit-dirty=true"
fi

$DEPLOY_CMD

if [ $? -ne 0 ]; then
    echo -e "${RED}Deployment failed${NC}"
    exit 1
fi

DEPLOY_URL="https://$PROJECT_NAME.pages.dev"
echo ""
echo -e "${GREEN}Deployment complete!${NC}"
echo -e "${BLUE}   URL: $DEPLOY_URL${NC}"

#!/bin/bash

# Setup script for Oracle Enterprise Edition Docker environment

echo "=========================================="
echo "Oracle Enterprise Edition Setup"
echo "=========================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "Error: Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if Oracle Enterprise Edition image exists locally
echo "Checking for Oracle Enterprise Edition image locally..."
IMAGE_FOUND=false

# Try common image names/tags
POSSIBLE_IMAGES=(
    "container-registry.oracle.com/database/enterprise:latest"
    "container-registry.oracle.com/database/enterprise"
    "database/enterprise:latest"
    "database/enterprise"
)

for img in "${POSSIBLE_IMAGES[@]}"; do
    if docker images --format "{{.Repository}}:{{.Tag}}" | grep -q "^${img}"; then
        echo "✅ Found local image: ${img}"
        IMAGE_FOUND=true
        # Update docker-compose.yml to use this image if different
        if ! grep -q "${img}" docker-compose.yml 2>/dev/null; then
            echo "   Note: docker-compose.yml uses a different image name. Update it if needed."
        fi
        break
    fi
done

# Also check by repository name (partial match)
if [ "$IMAGE_FOUND" = false ]; then
    if docker images | grep -q "database/enterprise\|oracle.*enterprise"; then
        echo "✅ Found Oracle Enterprise Edition image locally"
        IMAGE_FOUND=true
        echo "   Available images:"
        docker images | grep -E "database/enterprise|oracle.*enterprise" || true
    fi
fi

if [ "$IMAGE_FOUND" = false ]; then
    echo "⚠️  Oracle Enterprise Edition image not found locally"
    echo ""
    echo "Please ensure you have the image downloaded in Docker Desktop."
    echo "You can check available images with: docker images"
    echo ""
    echo "If you need to pull it, use:"
    echo "  docker pull container-registry.oracle.com/database/enterprise:latest"
    echo ""
    read -p "Press Enter to continue anyway (will use image from docker-compose.yml), or Ctrl+C to cancel..."
fi

echo ""
echo "Starting Docker containers..."
docker-compose up -d

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Failed to start containers. Check docker-compose.yml image name."
    echo "Available images:"
    docker images | head -10
    exit 1
fi

echo ""
echo "Waiting for Oracle to initialize (this may take 2-3 minutes)..."
echo "You can monitor progress with: docker-compose logs -f oracle"
echo ""

# Wait for Oracle to be healthy
MAX_WAIT=300  # 5 minutes
ELAPSED=0
while [ $ELAPSED -lt $MAX_WAIT ]; do
    if docker-compose ps oracle 2>/dev/null | grep -q "healthy"; then
        echo "✅ Oracle is ready!"
        break
    fi
    sleep 5
    ELAPSED=$((ELAPSED + 5))
    echo "  Waiting... (${ELAPSED}s)"
done

if [ $ELAPSED -ge $MAX_WAIT ]; then
    echo "⚠️  Oracle is taking longer than expected to start."
    echo "Check logs: docker-compose logs oracle"
    exit 1
fi

echo ""
echo "Running database migrations..."
docker-compose exec -T app npm run db:migrate

echo ""
echo "Seeding sample problems..."
docker-compose exec -T app npm run db:seed

echo ""
echo "=========================================="
echo "✅ Setup complete!"
echo "=========================================="
echo ""
echo "Access the application at: http://localhost:3000"
echo ""
echo "Oracle Connection Details:"
echo "  Host: localhost"
echo "  Port: 1521"
echo "  Service: ORCLPDB1"
echo "  Username: system"
echo "  Password: oracle"
echo ""
echo "To view logs: docker-compose logs -f"
echo "To stop: docker-compose down"
echo ""

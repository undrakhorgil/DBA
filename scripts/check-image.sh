#!/bin/bash

# Quick script to check what Oracle images you have locally
# and help update docker-compose.yml if needed

echo "Checking for Oracle Enterprise Edition images..."
echo ""

IMAGES=$(docker images --format "{{.Repository}}:{{.Tag}}" | grep -iE "enterprise|database" || echo "No matching images found")

if [ -z "$IMAGES" ] || [ "$IMAGES" = "No matching images found" ]; then
    echo "No Oracle Enterprise Edition images found."
    echo ""
    echo "All available images:"
    docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | head -20
else
    echo "Found Oracle-related images:"
    echo "$IMAGES" | while read img; do
        echo "  - $img"
    done
    echo ""
    echo "Current docker-compose.yml uses:"
    grep "image:" docker-compose.yml | grep oracle || grep "image:" docker-compose.yml
    echo ""
    echo "If your image name is different, update docker-compose.yml with the correct image name."
fi

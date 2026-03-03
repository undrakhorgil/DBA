# Oracle Enterprise Edition Docker Setup

## Prerequisites

To use the Oracle Enterprise Edition Docker image, you need:

1. **Oracle Container Registry Account**: 
   - Sign up at https://container-registry.oracle.com/
   - Accept the Oracle Standard Terms and Restrictions

2. **Docker Login**:
   ```bash
   docker login container-registry.oracle.com
   ```
   Enter your Oracle account credentials when prompted.

## Pulling the Image

Once logged in, pull the Enterprise Edition image:

```bash
docker pull container-registry.oracle.com/database/enterprise:latest
```

Or specify a specific version:

```bash
docker pull container-registry.oracle.com/database/enterprise:21.3.0
```

## Starting the Platform

After logging in and pulling the image, start the services:

```bash
docker-compose up -d
```

The Oracle Enterprise Edition container will take 2-3 minutes to fully initialize.

## Connection Details

- **Host**: localhost
- **Port**: 1521
- **Service Name**: ORCLPDB1
- **Username**: system
- **Password**: oracle (default, change in production)
- **Connection String**: `localhost:1521/ORCLPDB1`

## Enterprise Edition Features

Oracle Enterprise Edition includes:
- Advanced performance features
- Partitioning
- Advanced compression
- Real Application Clusters (RAC) support
- Advanced security features
- And more enterprise-grade capabilities

## Troubleshooting

If you encounter authentication errors:
1. Ensure you're logged into the Oracle Container Registry
2. Verify your account has access to Enterprise Edition images
3. Check that you've accepted the license terms

If the container fails to start:
- Check Docker logs: `docker-compose logs oracle`
- Ensure you have sufficient memory (recommended: 4GB+)
- Verify shared memory is properly configured

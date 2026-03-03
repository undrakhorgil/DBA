# Oracle Enterprise Edition Docker Setup Guide

## Quick Start

**Note**: This setup uses your locally downloaded Oracle Enterprise Edition image. Ensure you have the image in Docker Desktop before proceeding.

### 1. Check Your Local Image (Optional)

```bash
npm run docker:check-image
```

This will show what Oracle Enterprise Edition images you have locally. If your image has a different name/tag than what's in `docker-compose.yml`, update the `image:` line accordingly.

### 2. Start the Platform

**Option A: Using the setup script (recommended)**
```bash
npm run docker:setup
```

The setup script will:
- Check if your Oracle image exists locally
- Start the containers
- Wait for Oracle to be healthy
- Run migrations and seed sample problems

**Option B: Manual setup**
```bash
# Start containers (uses local image)
docker-compose up -d

# Wait for Oracle to be healthy (2-3 minutes)
docker-compose logs -f oracle

# In another terminal, run migrations
docker-compose exec app npm run db:migrate

# Seed sample problems
docker-compose exec app npm run db:seed
```

### 4. Access the Application

Open http://localhost:3000 in your browser.

## Configuration

### Oracle Enterprise Edition Settings

The `docker-compose.yml` is configured with:

- **Image**: `container-registry.oracle.com/database/enterprise:latest`
- **Container Database (CDB)**: ORCLCDB
- **Pluggable Database (PDB)**: ORCLPDB1
- **Default Password**: oracle
- **Port**: 1521 (SQL*Net), 5500 (EM Express)
- **Shared Memory**: 2GB (required for Oracle)

### Environment Variables

You can customize these in `docker-compose.yml`:

```yaml
environment:
  ORACLE_SID: ORCLCDB          # Container database SID
  ORACLE_PDB: ORCLPDB1          # Pluggable database name
  ORACLE_PWD: oracle            # Database password
  # Optional memory settings:
  # ORACLE_MEMORY_TARGET: 2G
  # ORACLE_MEMORY_PERCENTAGE: 40
```

### Connection String Format

```
host:port/service_name
```

Example: `localhost:1521/ORCLPDB1`

## Enterprise Edition Features

Oracle Enterprise Edition provides:

- ✅ Advanced performance optimization
- ✅ Partitioning capabilities
- ✅ Advanced compression
- ✅ Real Application Clusters (RAC) support
- ✅ Advanced security features
- ✅ Data Guard
- ✅ Advanced Analytics
- ✅ And more enterprise-grade capabilities

## Troubleshooting

### Container Won't Start

1. **Check Docker logs**:
   ```bash
   docker-compose logs oracle
   ```

2. **Verify memory**:
   - Enterprise Edition requires at least 2GB RAM
   - Check: `docker stats`

3. **Check shared memory**:
   - Ensure Docker has sufficient shared memory
   - Default: 2GB (configured in docker-compose.yml)

### Image Not Found Errors

1. **Check if image exists locally**:
   ```bash
   npm run docker:check-image
   # or
   docker images | grep enterprise
   ```

2. **Update docker-compose.yml**:
   If your image has a different name/tag, update the `image:` line in `docker-compose.yml` to match your local image name.

3. **If you need to pull the image** (only if not already downloaded):
   ```bash
   docker login container-registry.oracle.com
   docker pull container-registry.oracle.com/database/enterprise:latest
   ```

### Connection Issues

1. **Wait for Oracle to fully start**:
   - First startup: 2-3 minutes
   - Check health status: `docker-compose ps`

2. **Verify connection string**:
   - Format: `host:port/service_name`
   - Default: `localhost:1521/ORCLPDB1`

3. **Test connection**:
   ```bash
   docker-compose exec oracle sqlplus system/oracle@ORCLPDB1
   ```

### Performance Issues

1. **Increase memory allocation**:
   ```yaml
   environment:
     ORACLE_MEMORY_TARGET: 4G
   ```

2. **Adjust shared memory**:
   ```yaml
   shm_size: '4gb'
   ```

## Useful Commands

```bash
# View logs
docker-compose logs -f oracle

# Check container status
docker-compose ps

# Execute SQL in Oracle
docker-compose exec oracle sqlplus system/oracle@ORCLPDB1

# Stop containers
docker-compose down

# Stop and remove volumes (⚠️ deletes data)
docker-compose down -v

# Restart Oracle
docker-compose restart oracle
```

## Production Considerations

For production deployments:

1. **Change default password**:
   ```yaml
   environment:
     ORACLE_PWD: your-secure-password
   ```

2. **Use secrets management**:
   - Don't hardcode passwords
   - Use Docker secrets or environment files

3. **Configure backups**:
   - Set up RMAN backups
   - Configure Data Guard if needed

4. **Resource limits**:
   - Set appropriate memory limits
   - Configure CPU limits

5. **Network security**:
   - Use internal Docker networks
   - Restrict port exposure

## Support

For Oracle Enterprise Edition support:
- Oracle Documentation: https://docs.oracle.com/en/database/
- Oracle Support: https://support.oracle.com/

FROM node:18-alpine

# Install Oracle Instant Client dependencies
RUN apk add --no-cache libaio libnsl libc6-compat curl unzip

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy application files
COPY . .

# Set Oracle environment variables
ENV LD_LIBRARY_PATH=/opt/oracle/instantclient
ENV ORACLE_HOME=/opt/oracle/instantclient

# Expose port
EXPOSE 3000

# Start the application
CMD ["npm", "run", "dev"]

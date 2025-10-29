# Use Node.js 18 LTS
FROM node:18-slim

# Create app directory
WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY server.js ./
COPY public ./public

# Expose port (Cloud Run will set PORT env variable)
EXPOSE 8080

# Start the server
CMD [ "node", "server.js" ]


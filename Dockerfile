# --- Base image ---
FROM node:20-alpine

# Prisma's query engine needs OpenSSL — Alpine doesn't include it by default
RUN apk add --no-cache openssl

WORKDIR /app

# Install dependencies first (better Docker layer caching)
COPY package*.json ./
# Retry/timeout config makes npm resilient to flaky network connections
RUN npm config set fetch-retries 5 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm install

# Copy the rest of the source
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "run", "start:dev"]
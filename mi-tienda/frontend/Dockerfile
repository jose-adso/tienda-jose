# Stage 1: Build
FROM node:18-alpine AS builder
WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Stage 2: Run
FROM nginx:alpine

# Copy built app
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Create non-root user
RUN addgroup -g 1001 -S nginx-custom
RUN adduser -S nginx-custom -u 1001

# Change ownership
RUN chown -R nginx-custom:nginx-custom /usr/share/nginx/html
RUN chown -R nginx-custom:nginx-custom /etc/nginx/conf.d

USER nginx-custom

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

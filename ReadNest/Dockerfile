# Stage 1: Build React + TypeScript application
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files for reproducible install
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy TypeScript, Vite, and application files
COPY tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts index.html ./
COPY public ./public
COPY src ./src

# Bake public client environment variables at build time
ARG VITE_API_BASE_URL=http://localhost:3000
ARG VITE_RAZORPAY_KEY=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_RAZORPAY_KEY=$VITE_RAZORPAY_KEY

# Typecheck and build production bundle into dist/
RUN npm run build


# Stage 2: Serve static bundle with Nginx
FROM nginx:alpine AS production

# Remove default Nginx content and config
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf

# Copy custom SPA Nginx config and built assets
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]

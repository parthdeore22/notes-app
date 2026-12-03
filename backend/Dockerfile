FROM node:26-alpine

ENV NODE_ENV=production
WORKDIR /app

# 1. Dependency files first: this layer is reused until package*.json changes
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# 2. Source code last: it changes most often
COPY src ./src

# 3. Run as the unprivileged "node" user that the base image provides
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]
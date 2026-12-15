FROM node:20-alpine
WORKDIR /app
COPY backend ./backend
RUN cd backend && npm ci && npm run build
EXPOSE 4000
WORKDIR /app/backend
CMD ["node", "dist/index.js"]
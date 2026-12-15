FROM node:20-alpine
WORKDIR /app
COPY backend ./backend
RUN cd backend && npm ci && npm run build
EXPOSE 4000
CMD ["npm", "start", "--prefix", "backend"]
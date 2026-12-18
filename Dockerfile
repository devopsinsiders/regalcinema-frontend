FROM node:20-alpine AS build

WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .

ARG VITE_AUTH_API=https://regalcinema-auth.devopsinsiders.com
ARG VITE_CATALOG_API=https://regalcinema-catalog.devopsinsiders.com
ARG VITE_WALLET_API=https://regalcinema-wallet.devopsinsiders.com
ARG VITE_BOOKING_API=https://regalcinema-booking.devopsinsiders.com

ENV VITE_AUTH_API=$VITE_AUTH_API
ENV VITE_CATALOG_API=$VITE_CATALOG_API
ENV VITE_WALLET_API=$VITE_WALLET_API
ENV VITE_BOOKING_API=$VITE_BOOKING_API

RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

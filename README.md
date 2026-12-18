# 🎬 RegalCinema Frontend

Web application for **RegalCinema — Vintage Singleplex**, built with **React**, **Vite**, and **Tailwind CSS**, and served via **Nginx** in production.

## ✨ Features

- 🎭 Vintage singleplex UI with maroon-and-gold theme
- 🍿 Movie & showtime browsing backed by `catalog-service`
- 💺 Interactive 150-seat auditorium map with real-time 7-minute seat locking (`booking-service`)
- 💳 Integrated Regal Wallet top-up and one-tap ticket checkout (`wallet-service`)
- 🎟️ Gate pass QR code ticket view & cancellation support (`qrcode.react`)

## ⚙️ Build-Time / Environment Configuration

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_AUTH_API` | Auth service base URL | `https://regalcinema-auth.devopsinsiders.com` |
| `VITE_CATALOG_API` | Catalog service base URL | `https://regalcinema-catalog.devopsinsiders.com` |
| `VITE_WALLET_API` | Wallet service base URL | `https://regalcinema-wallet.devopsinsiders.com` |
| `VITE_BOOKING_API` | Booking service base URL | `https://regalcinema-booking.devopsinsiders.com` |

## 🚀 Running Locally & with Docker

### 🐳 Docker (Nginx)
```bash
docker build \
  --build-arg VITE_AUTH_API="https://regalcinema-auth.devopsinsiders.com" \
  --build-arg VITE_CATALOG_API="https://regalcinema-catalog.devopsinsiders.com" \
  --build-arg VITE_WALLET_API="https://regalcinema-wallet.devopsinsiders.com" \
  --build-arg VITE_BOOKING_API="https://regalcinema-booking.devopsinsiders.com" \
  -t regalcinema-frontend .
docker run -p 8080:80 regalcinema-frontend
```

### 💻 Local Development
```bash
npm install
npm run dev
```

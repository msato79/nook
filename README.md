Nook Prototype

Minimal prototype to try onboarding and recommendations against the provided API.

Setup

1. Create `.env` (optional):

```
API_BASE=https://kl4hylidcs3k4fazx4aojk2wpe0fbksa.lambda-url.ap-northeast-1.on.aws
PORT=3000
```

2. Install deps and run:

```
npm install
npm run dev
```

Then open http://localhost:3000.

Scripts

- npm run dev — start server
- npm start — start server

Notes

- Static files are served from `public/`.
- API requests go through the local proxy under `/api/*`.





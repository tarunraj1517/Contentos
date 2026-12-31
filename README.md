# ContentOS — Phase 1 Foundation Monorepo

**One video. Multiple content. One workspace.**

Evolved from Reelscribe with a clean 3-app architecture:
- `apps/web` — Next.js App Router Hybrid UI (Light Public Website + Dark Creator Workspace & Advanced Clip Editor).
- `apps/api` — Refactored Express + MongoDB backend with `Project` model, Email/Password + OTP + Google Auth, durable MongoDB-backed Async Job Queue, unified India (Razorpay) + International (Stripe) billing, and strict Admin RBAC. Standalone Transcript page is retired (`410 Gone`), while internal speech recognition remains intact for AI Studio and Auto Captions.
- `apps/worker` — Cleaned & consolidated EC2 FFmpeg/AI render worker (`ec2-updated` + support services + `queuePoller.js` with `MAX_CONCURRENT_JOBS` and heartbeat leasing).

## Security & Repo Hygiene
- `.env` files, `cookies.txt`, `.part` fragments, and `.save` files from the old EC2 folder were excluded.
- Copy `apps/api/.env.example` -> `apps/api/.env` and `apps/worker/.env.example` -> `apps/worker/.env` on your servers.
- Rotate any API keys or cookies that existed in the old `EC2.zip` if it was shared outside your private machine.

## Quick Local Verification
```bash
# Run Phase 1 automated backend tests (Node 18+ built-in test runner)
npm run test:api
```

## Deployment Targets
1. **Frontend (`apps/web`)**: Deploy to Vercel, set `NEXT_PUBLIC_API_URL` to your API domain.
2. **API (`apps/api`)**: Deploy to Render, run `npm install`, start with `node server.js`.
3. **Render Worker (`apps/worker`)**: Deploy on AWS EC2 with PM2:
   - `pm2 start server.js --name contentos-render`
   - `pm2 start queuePoller.js --name contentos-queue-worker`
   - `pm2 save`

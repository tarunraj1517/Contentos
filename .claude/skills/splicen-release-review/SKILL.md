---
name: splicen-release-review
description: Pre-release code review and safety gate for Splicen (splicen.in). Runs syntax checks, secret scans, and regression tests before deploying to Vercel, Render, or EC2.
---

# Splicen Release Review

## Architecture Snapshot
- **Web**: `apps/web` (Next.js App Router on Vercel, `https://www.splicen.in`).
- **API**: `apps/api` (Express + MongoDB Atlas `/splicen` DB on Render, Razorpay + Stripe billing, Resend `noreply@splicen.in`).
- **Worker**: `apps/worker` (AWS EC2 `ap-south-1` managed via PM2: `contentos-render` + `contentos-poller`, AWS S3 `splicen-media-ap-tarun`, `yt-dlp` with Deno + `cookies.txt`).

## Procedure
1. Run `bash scripts/release-check.sh` and confirm exit code `0`.
2. Inspect `git diff --stat` and verify:
   - No `.env`, `cookies.txt`, or raw credentials are tracked or staged.
   - Auth/admin/billing/ownership checks in `apps/api/routes/` remain intact.
   - No `apps/web/app/twitter-image.tsx` re-export or client-component `metadata` exports were introduced.
3. Summarize findings by severity and **stop before pushing or deploying** until the user approves.

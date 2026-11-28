# NoorVows — Self-Serve Luxury Wedding Invitation Studio

A complete **zero-dependency Node.js 22 + SQLite** web platform where customers can:
1. Browse **4 luxury interactive wedding invitation themes** (Sage Garden, Royal Maroon & Gold, Blush Rose & Ivory, Midnight Emerald)
2. Customize every detail in a **real-time split-screen studio** with live interactive phone preview (3D embossed double doors, parting royal curtains, glittery scratch-to-reveal heart + confetti, Save to Calendar, music, photos, countdown, timeline, Google Maps, dress code, pre-wedding events, bilingual English/Hindi toggle, and working RSVP)
3. Pay online via **Razorpay** or **Cashfree** (with automatic server-side verification) and **instantly unlock their custom shareable WhatsApp link** (`/i/your-names`) + **private Couple RSVP & Quick-Edit Dashboard** (`/manage/your-names?token=...`).

## Quick Start (Local)

Requires **Node.js 22.5+** (uses built-in `node:sqlite`, zero `npm install` required!).

```bash
node src/server.js
```

Open:
- Storefront: `http://localhost:3000/`
- Self-Serve Builder: `http://localhost:3000/create`
- Owner Admin Panel: `http://localhost:3000/admin` (default password: `admin123`)

## Going Live with Real Payments (Razorpay or Cashfree)

1. Open `/admin` and log in (`admin123`, then change your password).
2. Under **Pricing, Branding & Payment Gateway Settings**:
   - Set your brand name and selling price (e.g., `₹499` or `₹999`).
   - Select **Razorpay** (or **Cashfree**) as the active payment gateway.
   - Paste your `Key ID` and `Key Secret` from the Razorpay/Cashfree dashboard and click **Save Settings**.
3. Deploy the folder to **Render.com** (uses `render.yaml` automatically), **Railway**, or any Node.js 22 VPS!

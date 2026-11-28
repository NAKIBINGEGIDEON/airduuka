# Airduuka ✈️🛍️

Online shop that sells products from **Taobao, Pinduoduo and 1688 (China)** to customers in **Uganda**.

- Prices shown in **UGX**, calculated automatically: `origin price × exchange rate × 1.5` (50% markup, configurable)
- Separate **Shipping & clearance** fee (air freight per kg + Uganda import duty/VAT), charged at cost
- Other currencies (KES, TZS, RWF, SSP, CDF, USD, EUR, GBP), picked automatically by the visitor's country
- English, Luganda and Kiswahili
- Pay with **MTN Mobile Money, Airtel Money or card** (Flutterwave), or **book** with a 30% deposit
- Product **import** from Taobao / Pinduoduo links with **automatic translation**
- **Auto-posting** of every new product to Facebook, Instagram, WhatsApp, TikTok and Telegram, with captions written by AI (Claude)
- Daily **"Deal of the day"** auto-promotion and AI **campaign ideas** for the Ugandan calendar
- On-site **community** feed (reviews, questions, new arrivals), WhatsApp subscriber list, reseller sign-up
- Seller **dashboard**: import, prices & profit, orders & tracking, social log

Everything works in **demo mode** without any keys: payments are simulated and social posts are logged as "simulated".
See **[SETUP.md](SETUP.md)** to switch each part on.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev                  # http://localhost:3000  (admin password locally: airduuka-admin)
```

## Tech

Next.js 15 (App Router) · TypeScript · Tailwind CSS · Supabase (optional, via REST) · Flutterwave · Anthropic Claude API · Vercel Cron.

| Folder | What's inside |
|---|---|
| `app/` | Pages (shop, product, cart, checkout, order tracking, community, admin) and API routes |
| `lib/pricing.ts` | Markup, shipping & clearance rules |
| `lib/fx.ts` | Live exchange rates (refreshed every 6 h) |
| `lib/importers.ts` | Taobao / Pinduoduo / 1688 import |
| `lib/translate.ts`, `lib/ai.ts` | Translation and AI copywriting |
| `lib/social.ts` | Auto-posting to social networks |
| `lib/payments.ts` | Flutterwave (MTN MoMo, Airtel Money, card) |
| `lib/db.ts` | Storage: Supabase in production, local JSON file in development |

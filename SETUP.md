# Airduuka setup guide

Do these in order. Each step is independent, so the site keeps working while you set up the rest.
All keys go in **Vercel → your project → Settings → Environment Variables**, then **Deployments → Redeploy**.

## 1. Put the site online (free) — 5 minutes
1. Go to https://vercel.com/new and pick the **airduuka** GitHub repository → **Import**.
2. Before clicking Deploy, open **Environment Variables** and add:
   - `ADMIN_PASSWORD` = a strong password (the seller dashboard stays locked without it)
   - `CRON_SECRET` = any long random text
3. Click **Deploy**. Your shop is live at `https://airduuka.vercel.app` (or similar). The dashboard is at `/admin`.

## 2. Database (needed before real customers) — Supabase, free
Without it, orders are stored in temporary memory on Vercel and **can disappear**.
1. Create a project at https://supabase.com (region: Europe or South Africa is closest to Uganda).
2. **SQL Editor** → paste `supabase/schema.sql` → Run.
3. **Project Settings → API**: copy the Project URL and the `service_role` key into
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Redeploy.

## 3. Payments — Flutterwave (MTN MoMo, Airtel Money, Visa/Mastercard)
1. Sign up at https://flutterwave.com/ug and complete business verification (needs business registration documents from URSB and a Ugandan bank account or mobile money number for payouts).
2. **Settings → API Keys**: copy `FLW_SECRET_KEY` and `FLW_PUBLIC_KEY`.
3. **Settings → Webhooks**: URL `https://YOUR-SITE/api/payments/webhook`, choose a secret hash and put the same text in `FLW_WEBHOOK_HASH`.
4. Test with Flutterwave **test keys** first (available right after sign-up, before verification), then switch to live keys.
   In test mode, use Flutterwave's published test card / test mobile-money numbers from their docs ("Testing helpers").
5. Automated check of the whole payment flow (no keys needed, uses a stand-in Flutterwave): `npm run build && npm run test:payments`.

## 4. AI marketer + translation — Claude
1. Create a key at https://console.anthropic.com → `ANTHROPIC_API_KEY`.
2. This turns on: Chinese → English/Luganda/Swahili translation on import, AI captions for every social post,
   the daily "Deal of the day" captions, and **Admin → AI marketing → Generate campaigns**.
   Each product import costs well under 1 US cent.
   (Alternative for translation only: `GOOGLE_TRANSLATE_API_KEY`.)

## 5. Taobao / Pinduoduo import
**Photos:** in Admin → Import, upload photos straight from your phone (save them from the Taobao / Pinduoduo app with long-press → Save image), or paste image links.
With Supabase set up, every photo is copied to your own storage (bucket `product-images`, created by `schema.sql`), so it never disappears when the seller changes the listing, and Instagram/TikTok accept it.
Product photos belong to the sellers who took them. Using them to resell the same item is common practice, but taking your own photos when goods arrive in Kampala is safest and looks more trustworthy.

Taobao and Pinduoduo do not give foreign shops an official API, and they block servers. So products come in through **your** phone or browser, where you are logged in. Admin → **➕ Add product** has two quick ways:
- **On the phone (app):** take 1–3 screenshots of the product page (title, price, colours/sizes) and upload them in box 2. Claude reads the title, the price you'd really pay (Pinduoduo group price, Taobao after-discount price), colours and sizes into the form. Add the original photos (long-press → 保存图片) in box 4, paste the Share link in box 1, check, press **Publish**. Needs `ANTHROPIC_API_KEY`.
- **On a computer (browser):** drag the **Send to Airduuka** button from that page to your bookmarks bar once. On any Taobao, Tmall, 1688 or Pinduoduo (mobile.yangkeduo.com) product page, click it: Airduuka opens with title, price, photos, colours and sizes filled in (Claude double-checks the price). Check and press **Publish**.
On Publish everything else is automatic: Chinese colour/size names are translated, the title and description are translated into English, Luganda and Swahili, the UGX price is ¥ × today's rate + markup (shipping separate), and it is posted to your social pages. A colour that costs more can be written like `Black ¥35`.
Test: `npm run build && npm run test:quickadd` (uses a fake Claude and fake shop pages).
- **Later (automatic):** subscribe to a data provider (e.g. TMAPI, Onebound, OTCommerce, or a "Taobao" API on RapidAPI),
  set `IMPORT_API_BASE` and `IMPORT_API_KEY`, and adjust `mapProviderItem()` in `lib/importers.ts` to the provider's format.
  The daily job then also re-checks origin prices so your UGX prices follow China prices.

## 6. Social auto-posting
Create the business pages first (Facebook Page "Airduuka", Instagram Business account linked to it, TikTok Business, WhatsApp Business number).
- **Facebook + Instagram:** create an app at https://developers.facebook.com, get a long-lived Page access token with
  `pages_manage_posts`, `instagram_content_publish` → `META_PAGE_ID`, `META_PAGE_ACCESS_TOKEN`, `META_IG_USER_ID`.
- **WhatsApp:** WhatsApp Cloud API (same Meta app) → `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`.
  Create an approved message template named `new_product` with an image header and two body variables (text, link).
  Messages go to people who subscribed on the website footer.
- **TikTok:** apply for the Content Posting API at https://developers.tiktok.com → `TIKTOK_ACCESS_TOKEN` (needs TikTok's app review).
- **Telegram (easiest):** create a bot with @BotFather, add it as admin to your channel → `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`.

Channels without keys are skipped and shown as "simulated" in Admin → AI marketing, so you can see the captions anyway.
Instagram and TikTok need real photos (JPG/PNG), so use real product images when importing.

## 7. Prices and fees (optional, defaults shown)
| Variable | Default | Meaning |
|---|---|---|
| `MARKUP_PERCENT` | 50 | Added to the China price (shipping excluded) |
| `SHIPPING_UGX_PER_KG` | 45000 | Air freight China → Kampala |
| `SHIPPING_MIN_UGX` | 15000 | Minimum freight per item |
| `CLEARANCE_PERCENT` | 50 | Uganda duty + VAT + fees, as % of (item cost + freight) |
| `BOOKING_DEPOSIT_PERCENT` | 30 | Deposit when a customer books |

Single products can also get a fixed price in Admin → Products.

## 8. Christmas theme
From 20 November to 6 January the site shows a Christmas look on its own: a red banner with the order-by date, snowfall, a Christmas hero, a "Christmas Deals" section with a countdown and gift links. After 6 January it switches off without you doing anything.
To force it, set `SEASON=christmas` (always on) or `SEASON=off` (always off) in Vercel, then redeploy. The order-by date (7 December) is in `lib/season.ts`.

## 8b. Customer emails (tracking updates) — Resend, free
Customers who type an email at checkout get an email when they order, when they pay, at every tracking step
(ordered from China, at China warehouse, on the way, customs, in Kampala, out for delivery, delivered) and a
reminder every 3 days if they owe a balance on goods that have arrived. Until you add a key, emails are only
logged (“simulated”) in **Admin → Money & reports**, so you can see what would have been sent.
1. Sign up at https://resend.com (free: 3,000 emails a month) → **API Keys** → create one → `RESEND_API_KEY`.
2. **Domains** → add your domain (e.g. airduuka.com) and add the DNS records it shows. Then set
   `RESEND_FROM` to e.g. `Airduuka <orders@airduuka.com>`. (Without your own domain Resend only delivers to your own address.)
3. Redeploy. If you already ran `supabase/schema.sql`, run it again: it adds the `shipments`, `expenses` and `notifications` tables.

## Running the business (Admin)
- **Dashboard → Today's to-do**: what needs doing now (orders to buy, orders not in a cargo batch, balances to collect).
- **Stock & buying**: the buying list of everything customers paid for, with links to Taobao/Pinduoduo. Optional Kampala stock counts.
- **Orders → open an order**: change the tracking step (emails the customer), record cash/MoMo payments taken outside the site, save the supplier order number and real cost, print a receipt, WhatsApp the customer.
- **Cargo & tracking**: put orders into a cargo batch with the air waybill number and ETA. Moving the batch moves every order in it and emails every customer.
- **Customers**: everyone who ordered, how much they spent and owe, repeat buyers.
- **Money & reports**: balances owed, monthly profit & loss, best sellers, expenses, email log, Excel (CSV) downloads.

## 9. Your own domain (later)
Buy `airduuka.com` or `airduuka.co.ug`, then Vercel → Settings → Domains → Add. Set `NEXT_PUBLIC_SITE_URL` to it.

## 10. Before launch
- Social page links (Facebook, Instagram, TikTok) live in `config.social` in `lib/config.ts`, or set `NEXT_PUBLIC_FACEBOOK_URL` / `NEXT_PUBLIC_INSTAGRAM_URL` / `NEXT_PUBLIC_TIKTOK_URL` on Vercel. An empty one is hidden.
- Ask a native speaker to check the Luganda and Swahili text in `lib/i18n.ts`.
- Replace the sample products (free Pexels stock photos) with real imports: Admin → Products → “Remove sample products”.

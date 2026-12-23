# VÉLA Influencer Partner Program

*Last updated: 2026-12-23*

## 1. How It Works (Live Architecture)

1. **Creator landing page:** `https://velaforcrew.com/p/<code>`
   - Dedicated cold-lead landing page modeled on `/subscribe`.
   - Leads with **30 days free — $0 due today** (an extra 2 weeks on top of the standard 14-day trial) and highlights the Founding Crew effective monthly cost (**$8.33/month**, billed yearly at $99.99/yr vs. $149.99/yr).
   - Remembers the creator's code for **30 days** in the visitor's browser (`localStorage`, falling back to `sessionStorage`).
   - Routes checkout to the existing 30-day free trial RevenueCat Web Purchase Link (`https://pay.rev.cat/ftulroaepgrgnadt/?utm_content=<CODE>`).
2. **Payment tracking (zero extra RevenueCat webhook slots):**
   - RevenueCat sends events to the existing `p1-rc-lifecycle-webhook` Edge Function on the **Véla** app Supabase project (`zajrtrwhqjsyfyskyftp`).
   - That function forwards a copy (non-blocking, fail-open) to `https://velaforcrew.com/api/partners/revenuecat-webhook` using `PARTNER_LEDGER_WEBHOOK_URL` and `PARTNER_LEDGER_WEBHOOK_SECRET` (matched against `REVENUECAT_PARTNER_WEBHOOK_SECRET` in Vercel).
   - The website receiver validates the creator, enforces the creator's payout window, calculates net revenue (using RevenueCat's `takehome_percentage`, or **95.3%** default after 4.7% Stripe + card fees), applies the creator's negotiated `commission_rate`, and writes to the **vela-website** Supabase project (`creators` and `creator_ledger_events`).
3. **Private live Partner Dashboard:** `https://velaforcrew.com/partner/<secret-token>`
   - Real-money-only ledger: every dollar shown is real paid commission (**Ready to Pay Out**, **Pending (30-day buffer)**, **Total Paid Out**).
   - Shows **Active Trials** as an accurate count (automatically dropping converted and canceled trials).
   - Lists individual rows only for real paid/financial events (`INITIAL_PURCHASE`, `RENEWAL`, `REFUND`, `PAYOUT`, `ADJUSTMENT`), with anonymized `Crew #xxxxxx` IDs, plan names, search, sort, and tabs (**All**, **Pending**, **Ready**, **Paid History**).
   - No real customer names, emails, or raw UIDs are exposed.

### Key Files
- `src/lib/pay/creators.ts` — public creator registry (`code`, `displayName`, optional `offerHeadline`).
- `src/app/p/[code]/page.tsx` — dedicated 30-day partner landing page.
- `src/lib/pay/attribution.ts` — 30-day attribution persistence.
- `src/lib/pay/checkout-url.ts` — routes registered creator codes to the 30-day trial checkout link.
- `src/lib/pay/creator-ledger.ts` — commission math, anonymized IDs, plan labels, payout summary.
- `src/app/api/partners/revenuecat-webhook/route.ts` — idempotent RevenueCat receiver.
- `src/components/pay/PartnerActivityTable.tsx` — filterable/sortable paid ledger table.
- `src/app/partner/[token]/page.tsx` — private live Partner Dashboard.
- `supabase/migrations/0010_creator_commission_ledger.sql` — `creators` and `creator_ledger_events` tables.
- `supabase/migrations/0011_creator_ledger_trial_started.sql` — adds `TRIAL_STARTED`.
- `supabase/migrations/0012_creator_ledger_trial_canceled.sql` — adds `TRIAL_CANCELED`.

### Demo Links (for internal testing)
- Landing page: `https://velaforcrew.com/p/foundingexample`
- Partner Dashboard: `https://velaforcrew.com/partner/demo-partner-preview-2026`

---

## 2. Ready-to-Send Creator Offer & Pitch Sheet

> **VÉLA Creator Partner Program — Founding Cohort**
>
> **The Deal (Zero Risk, High Upside)**
> - **Your Audience Gets:** An exclusive **30-day free trial** (2 extra weeks on top of our standard 14-day trial — zero charge until they decide to stay).
> - **You Earn:** **[XX]% of net subscription revenue** (negotiated per partner) on every paid subscriber you refer, for their **first 12 months** (including renewals).
> - **Transparency:** You get your own live partner link showing active trials, paid subscribers, renewals, pending balance, and payout history in real time.
> - **Payouts:** Paid monthly via Wise or bank transfer once your cleared balance reaches **$50** (with a standard 30-day refund buffer).
>
> **How to Maximize Your Earnings**
> - **Always point people to your personal link first:** Followers who skip your link won't get the extra 2 weeks free, and we can't track them to your account.
> - **Suggested 1-line call-to-action:** *"Don't just search the App Store — tap my link below first to unlock 30 days free, then download VÉLA and sign in."*
> - **Put your short link everywhere:** Bio, pinned comment, video description, and story link stickers.
>
> **Simple House Rules**
> - Commissions are calculated on net revenue received (after payment processing fees and taxes).
> - Refunded or disputed payments are automatically deducted from the pending/ready balance.
> - No self-referrals, paid search ads bidding on "VÉLA," or posting codes on public coupon sites.
> - Either side can end the partnership at any time (any already-earned, cleared commissions are still paid out in full).

---

## 3. Adding a New Creator (Checklist)

1. **Add their display name and short code** in `src/lib/pay/creators.ts`, then commit & push to `main`:
   ```ts
   {
     code: "CAPTAINALEX",
     displayName: "Captain Alex",
   },
   ```
2. **Add their database record** in the **vela-website** Supabase **SQL Editor** (replace the code, name, negotiated rate as a decimal e.g. `0.25` for 25%, and a long random secret token):
   ```sql
   INSERT INTO creators (code, display_name, commission_rate, dashboard_token)
   VALUES ('CAPTAINALEX', 'Captain Alex', 0.25, 'replace-with-random-secret-token');
   ```
3. **Send them their two links:**
   - Public link to share: `https://velaforcrew.com/p/captainalex`
   - Private dashboard link (keep secret): `https://velaforcrew.com/partner/<secret-token>`

---

## 4. Recording a Monthly Payout

Once you send a creator's payout (e.g. via Wise or bank transfer), run this in the **vela-website** Supabase **SQL Editor** to mark their cleared entries as paid and add a payout row to their history:

```sql
-- 1. Check total ready to pay out for a creator:
SELECT COALESCE(SUM(commission_cents), 0) AS ready_cents
FROM creator_ledger_events
WHERE creator_code = 'CAPTAINALEX'
  AND event_type IN ('INITIAL_PURCHASE', 'RENEWAL', 'REFUND', 'ADJUSTMENT')
  AND paid_at IS NULL
  AND available_at <= now();

-- 2. After sending the transfer, mark cleared entries as paid and log the payout:
UPDATE creator_ledger_events
SET paid_at = now()
WHERE creator_code = 'CAPTAINALEX'
  AND event_type IN ('INITIAL_PURCHASE', 'RENEWAL', 'REFUND', 'ADJUSTMENT')
  AND paid_at IS NULL
  AND available_at <= now();

INSERT INTO creator_ledger_events
  (creator_code, event_type, gross_cents, net_cents, commission_rate, commission_cents, available_at, paid_at, note)
VALUES
  ('CAPTAINALEX', 'PAYOUT', 0, 0, 0, -5000, now(), now(), 'Wise transfer');
```

*(Replace `-5000` with the negative amount in cents that you paid out — e.g. `-7525` for $75.25.)*

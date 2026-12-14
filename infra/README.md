# Yatra registration backend (AWS)

Backend for `/jaipur-yatra` and `/jaipur-yatra/admin`. One CloudFormation stack (SAM transform):

```
Website (Vercel) ──► API Gateway HTTP API ──► Lambda (Node 22, infra/src) ──► DynamoDB (1 table)
                                                     └─► WhatsApp Cloud API / Amazon SNS SMS
```

- **Counselee** signs up with mobile + password, books seats for their family, pays by UPI QR (and enters the UTR) or in cash to their counsellor.
- **Counsellor** (admin) ticks the booking on the dashboard when the money is received → the booking is marked verified and the counselee gets a WhatsApp/SMS confirmation. Counsellors also edit the itinerary, prices and lists shown on the page, make other people counsellors, and reset passwords.

No npm install is needed: the Lambda only uses Node's `crypto` and the AWS SDK that ships with the runtime.

## Deploy

Needs the AWS CLI, logged in (`aws login` / `aws configure`), and Git Bash on Windows.

```bash
cd infra
cp params.example.env params.env      # set JwtSecret (openssl rand -hex 32) and AdminMobiles
./deploy.sh                           # region ap-south-1 (Mumbai) by default; STACK / AWS_REGION to override
```

The script prints the API URL. Put it in the website's environment (Vercel → Settings → Environment Variables, and `.env` for local dev):

```
VITE_YATRA_API_URL=https://xxxx.execute-api.ap-south-1.amazonaws.com
```

then redeploy the site. Until it is set, the page shows a "Register on WhatsApp" button in place of the form.

**First counsellor:** any mobile listed in `AdminMobiles` becomes a counsellor when it signs up (or on next login). From then on counsellors can promote others from the **Accounts** tab.

## Confirmation messages — which to use

| | WhatsApp Cloud API (**recommended**) | SMS via Amazon SNS |
|---|---|---|
| Setup | Meta Business account + a phone number not already on WhatsApp + one approved template | TRAI DLT registration (entity, sender ID/header, content template) on a telecom DLT portal, then SNS origination setup |
| Time to go live | ~1–3 days | ~1–2 weeks |
| Cost (India) | ~₹0.15 per utility message | ~₹0.20 per SMS + DLT fees |

**Always available, zero setup:** after ticking a booking, the dashboard shows *"Send confirmation from my WhatsApp"*, which opens WhatsApp on the counsellor's phone with the message pre-typed. This works from day one and is the fallback if the API isn't configured or a send fails — every booking shows whether the automatic message went out.

### WhatsApp Cloud API setup
1. [developers.facebook.com](https://developers.facebook.com) → create an app → add **WhatsApp**. Add and verify the business phone number.
2. In WhatsApp Manager create a **Utility** template named `yatra_payment_confirmed`, language English. The code sends **{{1}} name, {{2}} yatra name, {{3}} amount, {{4}} number of people**, in that order. Example:
   > Hare Krishna {{1}}! Your payment for {{2}} is received: Rs {{3}} for {{4}} people. Your seat is confirmed. — ISKCON Bhusawal
3. Business Settings → System users → create one, give it the WhatsApp app, generate a **permanent token** with `whatsapp_business_messaging`.
4. Put the token and the **Phone number ID** in `params.env`, set `NotifyChannel=whatsapp`, run `./deploy.sh` again.

### SMS setup (only if you want SMS too)
Register on a DLT portal (Jio, Airtel, Vodafone-Idea or BSNL), get a sender ID and approve a content template whose text matches `SmsTemplate` in `template.yaml` exactly. Move the SNS account out of the SMS sandbox, then set `SmsSenderId`, `DltEntityId`, `DltTemplateId` and `NotifyChannel=sms` (or `both`).

## API

| Method | Path | Who |
|---|---|---|
| POST | `/auth/signup` `{name, mobile, password, city}` | anyone |
| POST | `/auth/login` `{mobile, password}` | anyone (locks 15 min after 5 wrong tries) |
| GET | `/me` | logged in |
| GET | `/counsellors` | anyone |
| GET | `/yatras/{id}` | anyone — `config: null` until a counsellor saves it (the site falls back to `src/data/jaipurYatra.js`) |
| PUT | `/yatras/{id}` `{config}` | counsellor |
| GET / PUT | `/yatras/{id}/booking` `{people[], paymentMode, utr, counsellor, note}` | logged in (locked once verified) |
| GET | `/admin/yatras/{id}/bookings` | counsellor |
| POST | `/admin/yatras/{id}/bookings` `{mobile, name, city, people, counsellor, paymentMode, utr, note, paid, amountReceived, notify}`: register a devotee who has no account or is not logged in | counsellor |
| POST | `/admin/yatras/{id}/bookings/{mobile}/verify` `{verified, amountReceived, notify}` | counsellor |
| POST | `/admin/users/{mobile}/role` `{role}` · `/admin/users/{mobile}/password` `{password}` | counsellor |

Prices are always recomputed on the server from the saved config: free up to `freeMaxAge`, child price up to `childMaxAge`, adult above.

## Data (one DynamoDB table, `pk` + `sk`)

| pk | sk | holds |
|---|---|---|
| `USER#<mobile>` | `PROFILE` | name, city, role, scrypt password hash |
| `USER#<mobile>` | `BOOKING#<yatraId>` | people, amount, payment mode, UTR, status, who verified, message results |
| `YATRA#<yatraId>` | `CONFIG` | everything shown on the page (dates, prices, itinerary, lists) |

On-demand billing, point-in-time recovery on, and the table is **retained** if the stack is deleted. For a future yatra, add a new page with a new `YATRA_ID`; the backend needs no change.

## Cost
For a few hundred devotees this stays within the AWS free tier or a few rupees a month (Lambda + HTTP API + on-demand DynamoDB). Messages are the only real cost.

## Notes
- Secrets (`JwtSecret`, `WhatsAppToken`) end up as Lambda environment variables, visible to anyone with Lambda console access in the account. Changing `JwtSecret` logs everyone out.
- Listing bookings scans the table — fine for thousands of records; add a GSI if this ever grows much larger.

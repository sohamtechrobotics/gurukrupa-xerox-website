# Notification & OTP Provider Comparison
**Gurukrupa Xerox & Soham Multiservices — Website 2.0**

Per project rules, **no paid subscriptions or provider purchases have been made**. The Website 2.0 database (`notification_templates`, `notification_logs`) and Edge Functions (`send-notification`, `request-mobile-otp`, `verify-mobile-otp`) are built with a **provider-independent adapter architecture** so you can plug in any provider later via Supabase Edge Function Secrets.

---

## 1. WhatsApp Business API Options

| Criteria | Official Meta WhatsApp Cloud API (Direct) | AiSensy / Interakt / Wati (BSPs) |
| :--- | :--- | :--- |
| **Platform / Monthly Fee** | **₹0 / month** (hosted by Meta) | **₹999 – ₹2,500+ / month** depending on plan |
| **Per-Message Cost (India)** | Pay Meta directly per template conversation (~₹0.12–₹0.15 utility, ~₹0.12–₹0.25 auth OTP; first 1,000 service conversations/month free when customer initiates) | Meta conversation fee + small BSP markup or wallet minimum |
| **Setup Requirements** | Meta Business Account, Business Verification (GST/Udyam/PAN), dedicated phone number **not** on regular WhatsApp App, pre-approved templates | Same Meta verification + dedicated number, guided onboarding UI & shared inbox |
| **Reliability & Official Status** | **100% Official** (direct Graph API) | **100% Official** (built on Meta Cloud API) |
| **Technical Integration** | Direct `POST https://graph.facebook.com/v21.0/{PHONE_NUMBER_ID}/messages` from Supabase Edge Function (`WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`) | Simple REST webhook call from `send-notification` Edge Function (`BSP_API_KEY`) |
| **Best Fit For** | Lowest ongoing cost for a single shop once verified | Fastest no-code template management + team WhatsApp inbox |

> **Never use** unofficial WhatsApp Web automation libraries (`whatsapp-web.js`, `baileys`, etc.) — they violate WhatsApp Terms of Service and risk permanently banning your shop phone number.

---

## 2. SMS OTP Options (For Mobile Verification & Historical Order Linking)

| Provider | Typical Cost (India) | Setup Requirements | Notes |
| :--- | :--- | :--- | :--- |
| **MSG91 / Fast2SMS** | ~₹0.15 – ₹0.25 / SMS | **TRAI DLT registration** (~₹5,900/year across Airtel/Jio/Vodafone portals + approved sender ID & OTP template) | Standard in India; requires DLT compliance |
| **Meta WhatsApp Authentication Template** | ~₹0.12 – ₹0.25 / OTP | Meta Business Verification (no TRAI DLT required) | Often cheaper & simpler than SMS DLT for small Indian businesses |

---

## 3. Transactional Email Services (Free Tiers Available)

| Provider | Free Tier | Setup Requirements | Integration |
| :--- | :--- | :--- | :--- |
| **Supabase Built-in Auth Email** | Included (rate-limited for dev) | Already active | Handles signup verification & password reset out of the box |
| **Resend** | **3,000 emails/month free** (100/day) | Custom domain DNS (SPF/DKIM) for production sending | Single `POST https://api.resend.com/emails` (`RESEND_API_KEY`) |
| **Brevo (Sendinblue)** | **300 emails/day free** | Domain verification recommended | Single REST API (`BREVO_API_KEY`) |

---

## 4. Recommended Path (Zero Purchase Required Today)

1. **Today (₹0/month):**
   - Use **Supabase Auth Email** for customer registration verification and password reset.
   - Use **`in_app` notifications** in `notification_logs` so customers see live order updates inside **Customer Dashboard → Notifications**.
   - Keep **WhatsApp notifications** queued/logged cleanly (`SKIPPED_PROVIDER_UNCONFIGURED` when no secret is set, `SKIPPED_NO_CONSENT` if customer didn't opt in) so order creation is never blocked.
2. **When Ready to Go Live with WhatsApp & Mobile OTP:**
   - Recommended lowest-cost choice: **Official Meta WhatsApp Cloud API** (₹0 monthly fee, ~₹0.12–₹0.25 per utility/OTP message, requires Udyam/GST verification + a dedicated SIM/number).
   - Set `WHATSAPP_CLOUD_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in Supabase Edge Function Secrets and approve the 7 templates from `notification_templates` in Meta Business Manager—no code rewrite required.

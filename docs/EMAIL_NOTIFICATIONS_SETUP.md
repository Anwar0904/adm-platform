# ADM lead email notifications

Email delivery uses the existing server-side Resend transport. Notifications are disabled unless `EMAIL_NOTIFICATIONS_ENABLED=true`; missing or invalid configuration suppresses delivery, and inquiry persistence remains independent of provider availability.

## Environment variables

Configure these in the Vercel environment settings, scoped to the intended deployment. Keep every key out of `NEXT_PUBLIC_*` variables and source control.

| Variable | Required use | Notes |
| --- | --- | --- |
| `RESEND_API_KEY` | When enabled | Resend API key with sending permission for the verified sender domain. Server-only. |
| `EMAIL_FROM` | When enabled | Verified sender, e.g. `Arazi Digital Media <leads@verified-domain>`. |
| `EMAIL_REPLY_TO` | Optional | A valid mailbox monitored by the team. |
| `ADMIN_NOTIFICATION_EMAIL` | Live admin notification recipient | Must be one syntactically valid address. |
| `EMAIL_NOTIFICATIONS_ENABLED` | Required to activate | Exact value `true` enables sending; unset/false suppresses all messages. |
| `EMAIL_PREVIEW_TEST_INBOX` | Preview only | Explicit safe test mailbox. Every Preview admin and customer message is routed here, regardless of submitted address. If absent or invalid, Preview sends nothing. |
| `CRON_SECRET` | Retry worker | Vercel Cron bearer secret. Never use a public or shared value. |
| `RESEND_WEBHOOK_SECRET` | Delivery receipts | Optional until the Resend `email.delivered` webhook is configured. Server-only `whsec_...` value. |

Authentication email keeps using its current `AUTH_EMAIL_*` configuration. The lead notification settings do not change registration, verification, or password reset behavior.

## Safe rollout

1. In Resend, add the approved sending domain and copy the exact DNS records shown for that domain. The domain verification flow provides its sending authentication records, including SPF and DKIM. Add records only after the domain/DNS owner approves them; this repository change does not alter DNS. Confirm Resend reports the domain verified before proceeding. Resend notes that DMARC is not created automatically, so have the domain owner review the organization's existing DMARC policy before sending. See [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction) and [Resend deliverability guidance](https://resend.com/guides/email/deliverability/why-emails-go-to-spam).
2. Set `RESEND_API_KEY`, `EMAIL_FROM`, and `EMAIL_NOTIFICATIONS_ENABLED=false` in the isolated Preview environment. Set `EMAIL_PREVIEW_TEST_INBOX` to an owner-controlled test mailbox and `ADMIN_NOTIFICATION_EMAIL` to a test-safe address. Set `EMAIL_REPLY_TO` only if that mailbox is monitored.
3. Configure a strong `CRON_SECRET` in Preview. Deploy with Vercel protection enabled. Submit synthetic contact and consultation requests and verify both lead persistence and that all mail is delivered only to the configured test inbox. Confirm status in the authenticated Leads/Consultations screen.
4. To record delivery receipts, create a Resend webhook pointing to `/api/webhooks/resend`, select `email.delivered`, and set its signing secret as `RESEND_WEBHOOK_SECRET`. The endpoint verifies Svix signatures and timestamps against the raw request body. Resend documents webhook signing and raw-body verification [here](https://resend.com/changelog/managing-webhooks-via-api).
5. For Production activation, the owner must independently approve the sender identity, administrator inbox, verified domain, permitted customer acknowledgement behavior, and send enablement. The Production values and records are owner-operated; do not copy Preview values or enable sending before approval.

## Delivery behavior

Each persisted lead stores separate administrator and customer notification states: `pending`, `sending`, `accepted`, `delivered`, `failed`, or `suppressed`. `accepted` means Resend accepted the request; only a verified `email.delivered` webhook advances it to `delivered`. Provider responses and message bodies are not logged. Each message has a deterministic provider idempotency key derived from lead ID and message type. Temporary provider/network failures retry at most three times with bounded delays (one and five minutes); permanent failures stop immediately. The protected scheduled worker scans due records and recovers expired send leases. Vercel Cron is configured daily at 09:00 UTC so it is compatible with Hobby cadence; owners on a plan supporting more frequent schedules can adjust it after deployment review. Resend's documented Hobby schedule limit is once per day; see [Vercel Cron guidance](https://vercel.com/changelog/cron-jobs-now-support-100-per-project-on-every-plan).

Administrators with existing `lead.read` permission can see notification states in the protected admin Leads/Consultations view. No new permission is granted. Customer acknowledgements never echo submitted message content and do not promise a response time or confirm an appointment.

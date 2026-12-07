# NextGen Partner Web Portal (Retailer & Distributor)

White-label React + TypeScript + Vite web portal and Capacitor Android shell for Retailers, Distributors, and Tenant Staff.

## Features
- Dynamic white-label branding (`GET /v1/tenants/branding/current` / `?tenant=<id>`)
- Retailer & Distributor login, role-based dashboards
- Mobile Recharge, DTH Recharge, BBPS Bill Pay, DMT Money Transfer with upfront Commission Preview & Idempotency Key
- Printable Transaction Receipt, History search/filters, Pending status check, CSV export
- Wallet Passbook (immutable ledger) & Fund Request submission
- Distributor Network panel: Onboard Retailers, Wallet Balance Transfer, Approve/Reject Fund Requests
- Capacitor Android wrapper + Firebase Cloud Messaging (FCM) push notifications for Retailers

## Development
```bash
npm install
npm run dev
```

## Capacitor Android Build
```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
Place your Firebase `google-services.json` inside `android/app/` for live FCM push notifications.

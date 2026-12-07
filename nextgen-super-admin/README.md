# NextGen Super Admin

React + Vite + TypeScript console for platform Super Admins only.

## Run

```bash
cp .env.example .env
npm install
npm run dev
```

Opens at http://localhost:5173

API base: `http://localhost:8080/api` (proxied in Vite for `/api` too).

Login uses tenant `nextgen-super-admin` and rejects non-`SUPER_ADMIN` roles.

## Pages Implemented
- **Dashboard:** Live platform overview (active tenants, today volume, wallet pool, pending fund requests)
- **Tenants:** List, create white-label tenants (with optional initial distributor), suspend/activate, manage subscription plan
- **Users & Wallets:** Filter/create users, reset password, lock/activate, direct wallet top-up
- **Fund Requests:** Approve or reject pending wallet load requests
- **Providers & Services:** Adapter registry (`DEMO_MOCK`, `HTTP_WEBHOOK`), AES-GCM encrypted credentials, service toggles
- **Commission:** Create, edit, and delete commission slab profiles per tenant
- **Reports & Audit:** Filterable transaction analytics, CSV export, and audit log viewer

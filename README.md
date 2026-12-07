# NextGen Web (Super Admin Console + Partner Portal)

Contains both React + TypeScript + Vite web applications:
- `nextgen-super-admin/` — Platform Super Admin Console (port `5173`)
- `nextgen-web-portal/` — White-Label Retailer & Distributor Portal (port `5174`)

## Quick Start
```bash
# Super Admin Console
cd nextgen-super-admin && npm install && npm run dev

# Retailer & Distributor Web Portal
cd nextgen-web-portal && npm install && npm run dev
```

## Production Build
```bash
npm run build:all
```

## Vercel Deployment (2 Projects from Same Repo)
Both apps include `vercel.json` for SPA route rewrites.
1. **Super Admin Project:**
   - **Root Directory:** `nextgen-super-admin`
   - **Env Vars:** `VITE_API_BASE_URL=https://api.yourdomain.com/api`, `VITE_SUPER_ADMIN_TENANT_ID=nextgen-super-admin`
2. **Partner Portal Project (Retailer & Distributor):**
   - **Root Directory:** `nextgen-web-portal`
   - **Env Vars:** `VITE_API_BASE_URL=https://api.yourdomain.com/api`, `VITE_DEFAULT_TENANT_ID=demo-tenant`

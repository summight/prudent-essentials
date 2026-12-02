# Prudent Essentials

Run `npm ci` and `npm run dev` locally. Run `npm run build` for a production build.

For Vercel, import the GitHub repository, select Vite, and use `dist` as the output directory. A commercial Vercel plan is required for the sales site.

The cart prepares order requests for WhatsApp or email. Direct checkout, Paystack, and inventory require a production backend integration.

The owner dashboard is at `/admin`. The Vercel project needs a private Blob store
connected as `BLOB_READ_WRITE_TOKEN` and a strong server-only
`PRUDENT_ADMIN_PASSWORD`. The dashboard uses UTC dates. Visits are anonymous
browser-tab sessions, and users can open orders through WhatsApp or email.
Match the order reference in a received message before confirming the enquiry.

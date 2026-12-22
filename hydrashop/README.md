# HydraShop 2.0

An original, fictional botanical e-commerce demo by Bhoomi Patel, developed as a software engineering portfolio project inspired by a college team project. No original team code or real customer data is used.

## Architecture
- Responsive storefront: HTML, CSS and JavaScript.
- API: Cloudflare Worker, with JSON endpoints for state, inventory, checkout and reset.
- Persistent SQLite-compatible Cloudflare D1 tables for inventory, orders and order items.
- Platform authentication: stable signed-in user identity scopes all records; same-origin checks protect writes.
- Server-calculated prices, validated quantities and atomic checkout with a nonnegative-stock constraint.
- Generated fictional product imagery; no real orders, payments or shipments.

## Build and test
Requires Node 22+ for the SQLite-backed API test adapter.
```sh
npm run build
npm test
npm run validate
```

The source manifest declares the D1 binding; the schema migration is in drizzle/. The deployment platform provides identity and database access. Local tests exercise the API with a SQLite adapter, not a hosted D1 instance. The private demo inventory starts fresh after the browser-local prototype; past simulated orders are not imported.

## Portfolio context

This independent rebuild was created with AI-assisted development for my professional portfolio, inspired by the original college team project in which I contributed the shop page and relational schema. The generated storefront photography and the demo products are fictional. This code sample does not include the original team's code, live database records, customer information or deployment credentials.

To deploy on your own infrastructure, configure a D1 database binding named DB, apply the SQL migration, and provide trusted platform authentication. The included hosted example relies on its hosting platform to verify the identity header; do not trust a client-supplied identity header on another host. The current hosted demo is owner-private. The public code and tests are available here for review.

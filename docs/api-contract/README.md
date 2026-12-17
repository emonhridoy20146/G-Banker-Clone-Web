# Analysis and API contract (copy)

These files are a copy of the design documents kept in the API project (`g-banker-clone-api`, folders `docs/`
and `catalog/`). The API project is the source of truth: when the contract changes there, the copy here is
refreshed. Do not edit these files in this repository.

Read in this order to build the frontend:

1. [02-page-inventory.md](02-page-inventory.md) — every screen: route, exact labels, fields (`Label → jsonKey`), grid columns, buttons.
2. [04-api-contract.md](04-api-contract.md) — conventions, auth, endpoints per screen, lookups, menu and permissions, reports, processes.
3. [catalog/pages.json](catalog/pages.json) — menu / permission catalog (keys, labels, routes). The sidebar itself comes from `GET /auth/menu`.
4. [catalog/reports.json](catalog/reports.json) and [05-reports-catalog.md](05-reports-catalog.md) — report list and parameter forms (also served by `GET /reports`).
5. [01-system-analysis.md](01-system-analysis.md) — workflows and UI conventions; [03-data-model.md](03-data-model.md) — data model, for background.

Branding: the product name is a placeholder ("MicroFin Banker", from `GET /auth/me → organization.appTitle`);
never use the reference vendor's name or logo.

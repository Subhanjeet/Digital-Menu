# 🍽️ ASPORD — Digital Restaurant Menu

A responsive digital menu for restaurants with a customer-facing menu and a separate admin dashboard. Browse dishes, search and filter the menu, view item details, and manage menu items from the admin portal.

<p align="center">
  <a href="https://subhanjeet-digital-menu.vercel.app/"><strong>🌐 Live Customer Menu</strong></a>
  &nbsp; · &nbsp;
  <a href="https://subhanjeet-admin-digital-menu.vercel.app/"><strong>🛠️ Admin Dashboard</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL">
</p>

---

## ✨ What it does

ASPORD Digital Menu provides two interfaces backed by a shared menu API:

- **Customer menu:** browse available dishes, search by name or description, filter by category and dietary preference, and open a detail view for each dish.
- **Admin dashboard:** view menu metrics, search and filter all dishes, add new items, edit existing items, change availability, and delete items.
- **Fallback mode:** the customer and admin frontends include local menu data so the menu can still be displayed when the API is unreachable. Database-backed changes require a working backend and MySQL connection.
- **Live refresh:** the frontends periodically refresh menu data and notify other open tabs when admin changes are made.

## 🔗 Live applications

| Application | URL |
|---|---|
| Customer menu | https://subhanjeet-digital-menu.vercel.app/ |
| Admin dashboard | https://subhanjeet-admin-digital-menu.vercel.app/ |

> The admin frontend and API must be deployed with compatible API URLs and CORS settings. See the deployment notes below.

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Customer frontend | HTML, CSS, Vanilla JavaScript (ES modules) |
| Admin frontend | HTML, CSS, Vanilla JavaScript (ES modules) |
| Backend | Node.js, Express |
| Database | MySQL 8+ with mysql2 |
| Other libraries | dotenv, cors, Lucide icons |
| Deployment | Vercel (frontend/admin) and a Node.js host for the API |

## ✅ Features

### Customer menu
- Responsive dish grid with locally stored dish images
- Search by dish title and description
- Category navigation and Veg / Non-Veg filtering
- Dish detail modal
- Shows only dishes marked as available
- Local fallback data when the API cannot be reached
- Automatic refresh while the page is open

### Admin dashboard
- Dashboard counts for total, available, and chef-special dishes
- Search, category, and dietary filters
- Create and edit menu items
- Toggle item availability
- Delete items with a confirmation step
- Admin API key support for write requests
- Local cache and cross-tab refresh notifications

### Backend and data
- MySQL connection pool
- Menu and category read endpoints
- Protected menu write endpoints
- Input validation for menu item data
- API health endpoint with database connection status
- Cached menu data and fallback data for database read outages

## 🗂️ Project layout

```text
Digital-Menu/
├── admin/
│   ├── index.html
│   ├── package.json
│   ├── js/
│   │   ├── admin.js
│   │   ├── api.js
│   │   ├── fallbackData.js
│   │   └── utils.js
│   └── styles/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── data/
│   │   └── fallbackData.js
│   ├── database/
│   │   └── schema.sql
│   ├── routes/
│   │   └── menu.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── images/
│   ├── icons/
│   ├── styles/
│   ├── js/
│   └── index.html
├── package.json
└── README.md
```

## 🚀 Run locally

### Requirements

- Node.js 18 or newer
- npm
- MySQL 8+ for persistent database-backed menu management (optional for viewing the fallback menu)

### 1. Clone the repository

```bash
git clone https://github.com/Subhanjeet/Digital-Menu.git
cd Digital-Menu
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create `backend/.env` using the example file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Update `backend/.env` with your own values:

```env
NODE_ENV=development
PORT=5000

CORS_ORIGINS=http://localhost:3000,http://localhost:3001,http://localhost:5000,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:5000

# Keep empty for local development. Set a strong secret for production.
ADMIN_API_KEY=

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=menu_db
```

Do not commit your real `.env` file or share your admin key.

### 4. Set up MySQL (optional for fallback-only use)

Start MySQL, then run the schema from the repository root:

```bash
mysql -u root -p < backend/database/schema.sql
```

Or open `backend/database/schema.sql` in MySQL Workbench or phpMyAdmin and execute it. **Note:** the schema currently drops and recreates the `menu_items` and `categories` tables. Back up any existing data before running it against a database you need to keep.

### 5. Start the backend

From the repository root:

```bash
npm run backend
```

The API starts on `http://localhost:5000` by default. You can also run it directly:

```bash
cd backend
npm install
npm run dev
```

### 6. Serve the customer frontend

In a second terminal, from the repository root:

```bash
npx serve frontend -l 3000
```

Open http://localhost:3000.

### 7. Serve the admin dashboard

In a third terminal, from the repository root:

```bash
npx serve admin -l 3001
```

Open http://localhost:3001.

The root `npm run frontend` and `npm run admin` scripts call each app's own npm scripts. If those scripts are not present in your checkout, use the `npx serve` commands above.

## ⚙️ API configuration

Both frontends use `resolveApiBaseUrl()` from their local `js/utils.js` module to determine the backend URL. For local development the backend default is port `5000`. When hosting the frontends and API on separate domains, configure the API base URL in the frontend utility and add the exact deployed frontend origins to the backend `CORS_ORIGINS` environment variable.

The backend serves static files from `frontend/` at its root and `admin/` under `/admin` when deployed as a single Node.js application.

## 🔌 API endpoints

All endpoints are mounted under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/status` | Backend and MySQL health status |
| `GET` | `/api/categories` | List active categories |
| `GET` | `/api/menu` | List menu items |
| `GET` | `/api/menu/:id` | Get one item by ID |
| `POST` | `/api/menu` | Create a menu item |
| `PUT` | `/api/menu/:id` | Update a menu item |
| `PATCH` | `/api/menu/:id/availability` | Change availability |
| `DELETE` | `/api/menu/:id` | Delete a menu item |

### Query parameters

`GET /api/menu` supports:

| Parameter | Example | Description |
|---|---|---|
| `category` | `?category=starters` | Filter by category slug or ID |
| `search` | `?search=paneer` | Search title and description |
| `dietFilter` | `?dietFilter=veg` | Use `veg` or `non-veg` |
| `includeUnavailable` | `?includeUnavailable=true` | Include unavailable items (admin data view) |

### Example requests

Get the API health:

```bash
curl http://localhost:5000/api/status
```

Get all available menu items:

```bash
curl http://localhost:5000/api/menu
```

Filter vegetarian dishes:

```bash
curl "http://localhost:5000/api/menu?dietFilter=veg"
```

## 🔐 Admin API security

The backend protects all menu write routes (`POST`, `PUT`, `PATCH`, and `DELETE`) with the `ADMIN_API_KEY` setting.

- In local development, an empty key allows write requests without authentication.
- In production, set a strong, private `ADMIN_API_KEY`. Without it, write endpoints return `503` and remain disabled.
- The admin page asks for the key after an unauthorized response and keeps it in the current browser session.
- Requests send the key in the `X-Admin-Key` header.

Never put the key in public frontend source code or commit it to Git.

## ☁️ Deployment notes

### Option 1: Unified Vercel deployment (Recommended)

Deploy the **repository root** (`.` — leave **Root Directory** empty) as a single Vercel project. The included `vercel.json` and `api/index.js` serve all three parts on the same origin:

- Customer menu: `/`
- Admin dashboard: `/admin/` (automatically redirects `/admin` → `/admin/`)
- Express API: `/api/*`

Set these environment variables in Vercel Project Settings:

- **Persistent storage (choose one):**
  - **Vercel KV / Upstash Redis (easiest):** Add Upstash Redis from Vercel's **Storage** tab — Vercel automatically sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
  - **MySQL:** Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
- **Admin security:** Set `ADMIN_API_KEY` (required in production — without it, `POST`/`PUT`/`PATCH`/`DELETE` return `503`).

> **Important:** Without MySQL or Vercel KV / Upstash Redis, serverless functions run in temporary per-instance memory mode (`storage: "memory"`), so edits won't persist across Vercel instances or customer devices. Check `/api/status` to confirm `storage` is `"mysql"` or `"kv"`.

### Option 2: Separate deployments

If you deploy `frontend/` and `admin/` as separate Vercel projects:

- Customer ↔ Admin links automatically fall back between `subhanjeet-digital-menu.vercel.app` and `subhanjeet-admin-digital-menu.vercel.app`.
- To point to a custom API or alternate domain without editing JavaScript, set the `<meta>` tags (`api-base-url`, `admin-url`, `customer-url`) in `frontend/index.html` and `admin/index.html`, or define `window.__MENU_CONFIG__`.
- Both Vercel origins are allowed by default in backend CORS; override or extend via `CORS_ORIGINS`.

## 🧪 Quick verification

After starting the backend, check:

```bash
curl http://localhost:5000/api/status
curl http://localhost:5000/api/categories
curl http://localhost:5000/api/menu
```

Expected: JSON responses with a `data` field and `error: null`. The status endpoint also reports whether MySQL is connected. With MySQL unavailable, read endpoints can use fallback data; persistent admin writes require MySQL and the configured admin key in production.

## 🛣️ Possible next improvements

- Restaurant-specific menu and branding configuration
- QR code generation for table-level menu access
- Order and cart workflow
- Multi-language menu support
- Automated API and UI tests

## 📄 License

The repository currently does not include a dedicated license file. Contact the repository owner before reusing the code as an open-source package.

---

<p align="center">
  Built with 🍽️ by <a href="https://github.com/Subhanjeet">Subhanjeet</a>
</p>


# 🍽️ Interactive Static & Dynamic Menu System

A modern, responsive, and animated Menu System built with **HTML5, Vanilla CSS3, JavaScript (ES6 Modules)**, **Node.js/Express**, and **MySQL Database**.

Designed with a clean **Navy & Orange theme** (`#14356A` primary deep navy and `#FF6600` vibrant accent orange), this application features real-time search, category filtering, responsive grid design, micro-animations, detail modals, and a dual-folder architecture (`frontend/` and `backend/`).

---

## 🎨 Theme & Color Palette

The visual design is directly inspired by the specified brand color `#14356A` and harmonious palette:

| Color Role | Hex Code | Visual Application |
| :--- | :--- | :--- |
| **Primary Theme** | `#14356A` | Sticky Header, Hero Banner, Main Brand Buttons |
| **Primary Dark** | `#0D2348` | Gradient accents, Footer, Backdrop overlays |
| **Vibrant Accent** | `#FF6600` | Chef Special Badges, Active States, Hover Highlights |
| **Slate Blue** | `#3B719F` | Sub-headers, Tag backgrounds, Secondary links |
| **Cool Neutral Gray**| `#E2E8F0` / `#64748B` | Borders, Card dividers, Muted text |
| **Background Surface**| `#F8FAFC` / `#FFFFFF` | Main page canvas & white card surfaces |

---

## 📁 Optimized Project Structure

The codebase is organized into two primary folders to ensure high readability and maintainability:

```text
Menu-System/
├── backend/                  # Node.js & Express API Backend
│   ├── config/
│   │   └── db.js             # MySQL connection pool & status handler
│   ├── database/
│   │   └── schema.sql        # Database creation, schema DDL & sample data
│   ├── routes/
│   │   └── menu.js           # REST API endpoints (/api/categories, /api/menu)
│   ├── .env.example          # Environment variables template
│   ├── package.json          # Node dependencies (Express, MySQL2, CORS, Dotenv)
│   └── server.js             # Express server entry point
│
├── frontend/                 # Client-side UI Web Application
│   ├── index.html            # Main semantic HTML5 structure & layout
│   ├── styles/               # Modular CSS Design System
│   │   ├── variables.css     # CSS Custom Properties, theme colors, 8px grid
│   │   ├── layout.css        # Sticky Header, Hero banner, Search, Nav tabs
│   │   ├── components.css    # Cards, Badges, Modals, Spinners, Animations
│   │   └── main.css          # Main stylesheet entry point
│   └── js/                   # Modular JavaScript Logic
│       ├── api.js            # API client fetcher with fallback support
│       └── app.js            # UI controller, filtering, search, modal handlers
│
└── README.md                 # Comprehensive project documentation
```

---

## ✨ Features

1. **Responsive Card Grid Layout**: Fluid multi-column layout using CSS Grid adapted for desktop, tablet, and mobile devices.
2. **Dynamic Category Navigation**: Instant filter by categories (Starters, Main Courses, Desserts, Signature Beverages).
3. **Real-time Debounced Search**: Live search across dish titles, descriptions, and ingredients.
4. **Detail Modal Popup**: Clickable cards open a rich modal view displaying prep time, calorie count, ratings, and pricing.
5. **Smooth UI Micro-Animations**: CSS Keyframe entry animations, hover elevation, and smooth modal transitions.
6. **Graceful Fallback Mode**: If MySQL server is offline during initial frontend testing, the system seamlessly serves pre-loaded structured data.

---

## 🗄️ Database Setup (MySQL)

### Step 1: Install & Start MySQL
Ensure MySQL Server (8.0+) is installed and running on your local machine (default port `3306`).

### Step 2: Import Database Schema
Run the provided DDL script to create the `menu_db` database, tables, and insert sample data:

**Option A: Using MySQL Command Line**
```bash
mysql -u root -p < backend/database/schema.sql
```

**Option B: Using MySQL Workbench / phpMyAdmin**
1. Open MySQL Workbench / phpMyAdmin.
2. Open `backend/database/schema.sql`.
3. Execute the script to generate `menu_db`, `categories`, and `menu_items`.

---

## 🚀 Running the Project

### 1. Backend Server Setup
Navigate to the `backend/` directory:

```bash
cd backend
npm install
```

Create `.env` file from template:
```bash
cp .env.example .env
```
Update `.env` with your local MySQL credentials:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=menu_db
```

Start the Express API backend:
```bash
npm run dev
# or: npm start
```
The API server will listen on `http://localhost:5000`.

### 2. Frontend Launch
You can serve the `frontend/` directory using any static file server (or VS Code Live Server extension):

```bash
# Example using npx serve or python http.server
npx serve frontend
```
Or simply open `frontend/index.html` directly in your web browser.

---

## 📡 API Endpoints Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Health check endpoint returning API and MySQL connection status |
| `GET` | `/api/categories` | Retrieve all active menu categories |
| `GET` | `/api/menu` | Retrieve menu items. Accepts `?category=slug` and `?search=query` |
| `GET` | `/api/menu/:id` | Retrieve single item details by ID |

---

## 💡 Code Readability & Maintainability

- **Modular CSS**: Separated into design tokens (`variables.css`), responsive scaffolding (`layout.css`), and UI components (`components.css`).
- **ES6 JavaScript Modules**: Decoupled API data-fetching layer (`api.js`) from DOM manipulation and event handlers (`app.js`).
- **Safe Input & Error Handling**: Strict parameter checks, parameterization against SQL injection, and zero exposed stack traces.

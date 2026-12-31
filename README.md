# 🍽️ ASPORD Digital Menu
 
A digital menu for restaurants. Customers can look through dishes on their phone or computer, and the restaurant owner can manage the menu from an admin page.
 
**👀 Preview:** https://subhanjeet-digitalmenu.vercel.app/
 
> ⚠️ **This link is only a preview.** Use it to see the design. To use the project properly, [run it on your own computer](#-run-it-locally). [Why?](#-why-is-the-online-link-only-a-preview)
 
---
 
## ✨ Features
 
### 🧑‍🍳 For customers
- See all available dishes with photos and prices
- Search for a dish by name or description
- Filter by category, Veg or Non-Veg
- Tap a dish to see more details
 
### 🛠️ For the restaurant owner (Admin page)
- Add, edit and delete dishes
- Mark a dish as available or not available
- Search and filter the full menu
- See how many dishes are total, available and chef special
 
---
 
## 🧰 Built With
 
| Part | What is used |
|---|---|
| Customer and admin pages | HTML, CSS, JavaScript |
| Server | Node.js, Express |
| Database | MySQL (Upstash Redis also works) |
| Hosting (preview) | Vercel |
 
---
 
## 🏗️ Architecture
 
Two simple web pages talk to one server, and the server talks to the storage.
 
```text
Customer page ──┐                              ┌──► MySQL (first choice)
                ├──►  Express server (/api) ───┼──► Upstash Redis (if no MySQL)
Admin page ─────┘                              └──► Server memory (last option)
```
 
| Part | Folder | Job |
|---|---|---|
| Customer page | `frontend/` | Shows the menu to customers |
| Admin page | `admin/` | Lets the owner manage dishes |
| Server | `backend/` | Reads, adds, edits and deletes dishes |
| Vercel connector | `api/` | Runs the server on Vercel |
 
### How data moves
1. A page asks the server for the menu.
2. The server reads it from storage and keeps a short copy (cache) to answer faster.
3. When the owner changes a dish, the server checks the admin key (if one is set) and then saves the change.
4. If the server cannot be reached, the pages show a built-in backup menu.
 
### Where it runs
- **On your computer:** one server on port `5000` gives you both pages and the API.
- **On Vercel:** the pages are served as normal files, and only `/api` requests go to the server.
 
---
 
## 🚀 Run It Locally
 
### You need
- [Node.js](https://nodejs.org/) 18.11 or newer
- [MySQL](https://dev.mysql.com/downloads/) 8 or newer (needed to save your changes)
 
### 1. Download the project
```bash
git clone https://github.com/Subhanjeet/Digital-Menu.git
cd Digital-Menu
```
 
### 2. Install the packages
```bash
npm install --prefix backend
```
 
### 3. Create the settings file
 
**Windows (PowerShell)**
```powershell
Copy-Item backend/.env.example backend/.env
```
 
**Mac / Linux**
```bash
cp backend/.env.example backend/.env
```
 
Open `backend/.env` and put your MySQL password in `DB_PASSWORD`.
 
### 4. Set up the database
```bash
mysql -u root -p -e "source backend/database/schema.sql"
```
 
> ⚠️ This command deletes the old `menu_items` and `categories` tables and creates new ones. Run it only for the first setup, or when you want to reset the menu.
 
### 5. Start the project
```bash
npm run backend
```
 
### 6. Open it in your browser
 
| Page | Address |
|---|---|
| Customer menu | http://localhost:5000 |
| Admin page | http://localhost:5000/admin/ |
 
That's it! One command runs everything. 🎉
 
---
 
## ❓ Why Is the Online Link Only a Preview?
 
| Reason | What it means |
|---|---|
| **Saving needs a database** | The code does not come with an online database. Unless one is connected on Vercel, changes stay in temporary memory and can disappear at any time. |
| **Admin changes are protected** | Online, adding, editing and deleting need a secret admin key. This key is private, so visitors cannot change the menu. |
| **The server only trusts listed addresses** | The preview address is not in the server's default allowed list. Unless it is added in Vercel settings, the server blocks changes with an `Origin not allowed` error. |
 
On your own computer, you have your own MySQL database, you don't need an admin key by default, and `localhost:5000` is already allowed. So everything works and your changes stay saved.
 
---
 
## 📁 Folder Structure
 
```text
Digital-Menu/
├── frontend/     # Customer menu page
├── admin/        # Admin page
├── backend/      # Server and database setup
├── api/          # Connects the server to Vercel
└── vercel.json   # Vercel settings
```
 
---
 
## 👨‍💻 Author
 
Made by [**Subhanjeet**](https://github.com/Subhanjeet)
 

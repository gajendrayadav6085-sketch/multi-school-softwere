# Apna School Admin — Windows `.exe` Installer Builder

This folder compiles a real native Windows installer (`Apna-School-Admin-Setup-1.0.0.exe`) that:
- Automatically creates an **Apna School Admin** shortcut icon on the **Windows Desktop** and **Start Menu**.
- Opens straight to **`/school-login.html`** (direct **School Admin Login** only — NO public landing page, NO Super Admin option).
- Requires School Admin login every time the software opens.

## How to build the `.exe` on Windows

1. Install **Node.js (LTS)** on your Windows PC.
2. Open **Command Prompt / PowerShell** inside this `desktop-app` folder and run:

```bash
npm install
npm run dist
```

3. Your finished installer will be inside:
```
desktop-app/dist/Apna-School-Admin-Setup-1.0.0.exe
```

4. Upload that `.exe` file anywhere (Google Drive direct download, GitHub Releases, or your hosting) and paste the link into **Super Admin > Windows Software > Custom Windows Installer (.exe) Link**.

*(Optional: Before building, update `SCHOOL_LOGIN_URL` in `main.js` if you connect your own custom domain.)*

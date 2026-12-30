# Karda — Smart QR & NFC Digital Business Card Platform

Bilingual (**English & French**) Web + Mobile (PWA) commercial digital business card platform powered by **Python Flask**, **MongoDB**, and **React + Tailwind CSS**.

## Running Locally (Windows)

1. **Make sure MongoDB is running** (in Command Prompt as Administrator):
   ```cmd
   net start MongoDB
   ```

2. **Start Both Backend & Frontend with One Command:**
   ```cmd
   cd /d "e:\Projects\NFC card"
   start.bat
   ```
   *(You can also double-click `start.bat` in File Explorer. Press `Ctrl + C` to stop both servers.)*
   - **Web App:** `http://127.0.0.1:5173`
   - **Flask API:** `http://127.0.0.1:5001`

3. **Run Automated Backend Tests:**
   ```cmd
   cd /d "e:\Projects\NFC card\backend"
   ..\.venv\Scripts\pytest.exe -v
   ```

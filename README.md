# Job Portal UI & AI Career Dashboard

A zero-build, static **Personal Job Management Portal & AI Career Dashboard** for **Nishant Raj** that connects:
- **Live Job Feed:** `https://raw.githubusercontent.com/thenishantraj/job-sniper-agent/main/jobs_feed.json`
- **1-Click Tailored 1-Page PDF Compiler:** `https://ats-resume-forge.onrender.com/api/tailor-resume`

---

## Features
- **Live Feed & Auto-Refresh:** Pulls directly from `jobs_feed.json` with relative timestamps (`Posted X hours ago`), source badges, and match scores.
- **Full Filtering:** Time (`1h`, `6h`, `24h`, `2d`, `5d`, `10d`, `All`), Category (`Software/SDE`, `AI/ML`, `Data/Analyst`, `Testing/QA`, `Technical Support`), Source (`Workday`, `Telegram Channels`, `Indeed`, `Direct ATS`), and instant search.
- **Application Tracker & Sync:** Tabs for `All New`, `Applied` (with timestamp), `Saved/Bookmarked`, and `Hidden`, plus **Export / Import JSON** backup across devices.
- **1-Click Official Apply + Tailored PDF:** Opens the resolved official `apply_url` or calls `ATS_Resume_Forge` to download `Nishant_Raj_<Company>_<Role>.pdf`.

---

## Deploy to GitHub & Netlify (Free)

### 1. Push `Job_Portal_UI` to GitHub
```powershell
cd "c:\Users\nisha\Downloads\ALL project and my cv\Job_Portal_UI"
git init
git add .
git commit -m "Initial commit: Personal Job Portal & AI Career Dashboard"
git branch -M main
git remote add origin https://github.com/thenishantraj/job-portal-ui.git
git push -u origin main
```

### 2. Deploy Live on Netlify
1. Go to [app.netlify.com](https://app.netlify.com/) → **Add new site → Import an existing project**.
2. Connect **GitHub** and select **`thenishantraj/job-portal-ui`**.
3. Leave **Build command** blank and **Publish directory** as `.` (or blank) → click **Deploy site**.
4. Once live, open your Netlify URL, click **API Settings**, and enter your `FORGE_API_SECRET` (saved securely in your browser `localStorage`).

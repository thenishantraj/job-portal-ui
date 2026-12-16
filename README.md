<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=26&duration=3200&pause=1000&color=818CF8&center=true&vCenter=true&width=820&lines=Career+Command+Center+%E2%80%94+Job+Portal+UI;Live+Job+Discovery+%2B+1-Click+Tailored+1-Page+PDF;Zero-Build+Static+Dashboard+Hosted+on+Netlify+Edge+CDN" alt="Typing SVG" />

<br/>

[![Live Dashboard](https://img.shields.io/badge/LIVE_PORTAL-nishant--job--portal.netlify.app-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://nishant-job-portal.netlify.app/)
[![ATS Resume API](https://img.shields.io/badge/POWERED_BY-ATS_Resume_Forge-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://ats-resume-forge.onrender.com/)
[![Telegram Bot](https://img.shields.io/badge/ALERTS-@nishant__sniper__bot-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/nishant_sniper_bot)
[![UI Design](https://img.shields.io/badge/UI-Tailwind_Glassmorphism-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](#key-capabilities--technical-highlights)
[![Hosting](https://img.shields.io/badge/HOSTING-%240%2FMonth_CDN-10B981?style=for-the-badge)](#real-world-impact)

<br/>

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![JavaScript](https://img.shields.io/badge/ES6_JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Netlify](https://img.shields.io/badge/Netlify_Edge-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)

</div>

---

## Project Vision

Discovering relevant jobs is only half the battle—candidates also need a fast, distraction-free command center to filter fresh openings, inspect full eligibility criteria, generate a role-specific 1-page resume, and track every application. **Job Portal UI (Career Command Center)** serves as the unified frontend of the autonomous career ecosystem, transforming live multi-portal discovery feeds into an instant **1-click apply and 1-click PDF resume tailoring workflow** hosted at **$0/month** on Netlify Edge CDN.

---

## Key Capabilities & Technical Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📡 Live Auto-Syncing Job Feed</h3>
      <ul>
        <li><b>Real-Time Feed Ingestion:</b> Synchronizes automatically with the latest 500 matched openings from <b>Job Sniper Agent</b> with cache-busting manual refresh.</li>
        <li><b>Rich Job Cards:</b> Displays company, role, location, relative &amp; exact timestamp, origin portal badge (Workday, Indeed, Telegram, Direct ATS), and Match Score.</li>
        <li><b>Live KPI Telemetry:</b> Instant counters for Total Jobs in Feed, New Today (24h), Applied, and Saved / Bookmarked openings.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔍 Multi-Dimensional Filtering</h3>
      <ul>
        <li><b>Time Window Filter:</b> Narrow down openings across Last 1h, 6h, 24h, 2 Days, 5 Days, 10 Days, or All Time.</li>
        <li><b>Role Category Classifier:</b> Automatically groups jobs into <b>Software / SDE</b>, <b>AI / ML</b>, <b>Data / Analyst</b>, <b>Testing / QA</b>, and <b>Technical Support</b>.</li>
        <li><b>Source &amp; Instant Search:</b> Filter by Workday, Telegram Channels, Indeed, or Direct ATS, plus real-time search across titles, companies, locations, and skills.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📄 1-Click Official Apply &amp; Tailored PDF</h3>
      <ul>
        <li><b>Full JD Detail Drawer:</b> Opens complete job descriptions and resolved eligibility details without leaving the dashboard.</li>
        <li><b>Direct Official Apply:</b> Routes straight to the 2-hop verified official company or ATS application page.</li>
        <li><b>On-Demand Resume Tailoring:</b> Dispatches the JD to <b>ATS Resume Forge</b> and downloads a custom 1-page XeLaTeX PDF (<code>Nishant_Raj_Company_Role.pdf</code>) in one click.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📊 Application Tracker &amp; Portability</h3>
      <ul>
        <li><b>Status Management Tabs:</b> Organize workflow across <b>All New</b>, <b>Applied</b>, <b>Saved / Bookmarked</b>, and <b>Hidden</b> tabs.</li>
        <li><b>Exact ISO Timestamps:</b> Records the precise date and time every application is submitted.</li>
        <li><b>Cross-Device JSON Backup:</b> One-click Export &amp; Import of full application history alongside Dark/Light glassmorphic theme persistence.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Ecosystem Architecture

```mermaid
flowchart LR
    A["Job Sniper Agent<br/>GitHub Actions • 30-Min Cycle"] -->|Publishes Top 500 Matches| B["Live JSON Feed<br/>GitHub Raw CDN"]
    B -->|Auto-Sync & Filter| C["Career Command Center<br/>Netlify Static UI"]
    C -->|Inspect Full JD| D["1-Click Official Apply<br/>Verified ATS / Career Portal"]
    C -->|POST Job Title & JD| E["ATS Resume Forge API<br/>Render Docker + Tectonic"]
    E -->|Stream Compiled PDF| F["1-Page Tailored Resume<br/>Instant Browser Download"]
    C -->|Persist Status| G["Application Tracker<br/>Timestamps + JSON Backup"]
```

---

## Real-World Impact

- **Sub-150ms Global Edge Delivery:** Zero-build static architecture loads instantaneously from Netlify Edge with zero backend server maintenance.
- **Unified Candidate Workflow:** Bridges automated job discovery, full JD inspection, tailored 1-page LaTeX resume generation, and application tracking in a single screen.
- **Proven in Production:** Actively tracks live Indian fresher and analyst applications (including IQVIA, EXL, HCLTech, and Accenture openings) with portable JSON history.

---

## Live Ecosystem Cross-Links

| Component | Purpose | Live Endpoint / Repository |
| :--- | :--- | :--- |
| **Career Command Center (UI)** | Interactive job dashboard, filters &amp; tracker | [nishant-job-portal.netlify.app](https://nishant-job-portal.netlify.app/) |
| **ATS Resume Forge (API)** | On-demand 1-page LaTeX resume compiler | [ats-resume-forge.onrender.com](https://ats-resume-forge.onrender.com/) |
| **Telegram Alert Bot** | Real-time mobile push notifications | `@nishant_sniper_bot` |
| **Repo 1 — Job Sniper Agent** | Multi-portal discovery &amp; 2-hop resolver | [github.com/thenishantraj/job-sniper-agent](https://github.com/thenishantraj/job-sniper-agent) |
| **Repo 2 — ATS Resume Forge** | FastAPI + Gemini + Tectonic PDF engine | [github.com/thenishantraj/ats-resume-forge](https://github.com/thenishantraj/ats-resume-forge) |
| **Repo 3 — Job Portal UI** | Zero-build Netlify dashboard frontend | [github.com/thenishantraj/job-portal-ui](https://github.com/thenishantraj/job-portal-ui) |

---

<div align="center">

### Developed By Nishant Raj

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Nishant_Raj-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/nishant-raj-82972b208/)
[![GitHub](https://img.shields.io/badge/GitHub-thenishantraj-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/thenishantraj)
[![Email](https://img.shields.io/badge/Email-nishantraj6581%40gmail.com-EA4335?style=for-the-badge&logo=gmail&logoColor=white)](mailto:nishantraj6581@gmail.com)

</div>

<div align="center">

# 🛡️ GeoShield AI
### *AI-Powered Road Hazard Reporter & Community Alert System*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Leaflet](https://img.shields.io/badge/Leaflet.js-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Docker](https://img.shields.io/badge/Docker-nginx:alpine-2496ED?logo=docker&logoColor=white)](https://hub.docker.com/_/nginx)
[![Deployed on Cloud Run](https://img.shields.io/badge/Deploy-Google%20Cloud%20Run-4285F4?logo=googlecloud&logoColor=white)](https://cloud.google.com/run)

> **GeoShield AI** is a real-time, community-driven road hazard reporting platform that leverages AI-assisted image classification to identify, map, and report dangerous road conditions — empowering citizens and alerting the right authorities instantly.

</div>

---

## 🎯 Project Overview

GeoShield AI was built as a Capstone Project to solve one of the most under-addressed urban challenges: **dangerous road conditions that go unreported for days or weeks**, causing accidents, vehicle damage, and traffic chaos.

The platform allows users (or autonomous AI drones/sentinels) to:
- 📸 **Upload a photo** of a road hazard
- 🤖 **Let the AI classify it** — pothole, waterlogging, fallen tree, broken signal
- 🗺️ **Pin it on an interactive map** with GPS coordinates
- 📋 **Auto-generate an official alert** for the correct municipal authority
- 🚗 **Visualize blocked roads** and smart detour routes in real time
- 👥 **Share with the community** via a live hazard feed

---

## 🌊 App Workflow

The following diagram illustrates the end-to-end flow of how a hazard report is processed:

![GeoShield AI Workflow](assets/workflow.png)

| Step | Module | Description |
|------|--------|-------------|
| 1️⃣ | **Input** | User uploads a hazard image OR selects a preset demo type |
| 2️⃣ | **AI Scanner** | Classifies hazard, assigns severity, generates description & detour text |
| 3️⃣ | **Map Engine** | Plots animated marker, draws blocked segment (🔴) & detour route (🟢) |
| 4️⃣ | **Authority Draft** | Auto-generates an official alert draft for the right government department |
| 5️⃣ | **Community Feed** | Hazard card added to live feed; community can upvote or mark as resolved |

---

## 🏗️ Tech Stack & Architecture

![GeoShield AI Architecture](assets/architecture.png)

### Frontend
| Technology | Purpose |
|------------|---------|
| **HTML5** | Semantic markup & app shell |
| **CSS3 / Glassmorphism** | Dark/light theme, animations, glassmorphism UI |
| **Vanilla JavaScript (ES6+)** | Core app logic, state management, DOM manipulation |
| **Leaflet.js v1.9.4** | Interactive OpenStreetMap rendering & map controls |
| **Font Awesome 6.4** | Icon system throughout the UI |
| **Google Fonts** | Outfit & Plus Jakarta Sans typography |

### Deployment
| Technology | Purpose |
|------------|---------|
| **Docker (nginx:alpine)** | Containerised static server |
| **nginx** | Serves static files with gzip compression & caching |
| **Google Cloud Run** | Serverless container deployment, auto-scales to zero |

---

## ✨ Features

### 🗺️ Interactive Hazard Map
- OpenStreetMap base tiles via Leaflet.js
- Custom animated **SVG/CSS markers** with severity-based color coding:
  - 🔴 **Critical** — pulsing red ring animation
  - 🟠 **Moderate** — amber marker
  - 🔵 **Low** — calm blue marker
- Click any marker to fly the map to that location and open the detail panel

### 🤖 AI-Assisted Classification
- **Preset demos**: Select Pothole, Fallen Tree, Waterlogging, or Broken Signal
- **Custom upload**: Upload your own image and the AI guesses the type from filename heuristics
- Multi-step animated scan progress bar simulating real AI pipeline

### 🚗 Smart Detour Routing
- Draws a **dashed red polyline** over the blocked road segment
- Draws a **solid green polyline** for the recommended detour
- Map auto-zooms to fit both routes in view

### 📋 Authority Alert Generator
- Maps each hazard type to the correct authority:
  - `pothole` → San Francisco Dept. of Public Works (SFDPW)
  - `waterlogging` → SF Public Utilities Commission (SFPUC)
  - `fallen_tree` → Urban Forestry Division
  - `broken_signal` → Municipal Transportation Agency (SFMTA)
- Generates a downloadable plain-text official report

### 📊 Real-time Stats Dashboard
- Header badges showing live counts: **Total Hazards / Critical / Moderate / Resolved**
- Updates automatically as new reports are filed or resolved

### 👥 Community Feed
- Hazard cards with severity badges, time stamps, and reporter name
- Click a card to select & fly to the corresponding map marker
- One-click **Mark as Resolved** to remove a hazard from the active map

### 🌙 Dark / Light Theme
- Persistent theme preference via `localStorage`
- Full dark & light CSS theme with CSS custom properties

### 💾 Offline-first Persistence
- All reports stored in browser `localStorage`
- App works fully offline after initial load (no backend required)

---

## 📁 Project Structure

```
GeoShield-AI/
├── index.html          # App shell & all UI markup
├── style.css           # Full design system (1400+ lines, dark/light themes)
├── app.js              # Core application logic (868 lines)
├── assets/
│   ├── pothole.png         # Preset hazard image
│   ├── waterlogging.png    # Preset hazard image
│   ├── fallen_tree.png     # Preset hazard image
│   ├── broken_signal.png   # Preset hazard image
│   ├── workflow.png        # App workflow diagram (README)
│   └── architecture.png    # Tech stack diagram (README)
├── Dockerfile          # Docker build config (nginx:alpine)
├── nginx.conf          # Custom nginx server config
├── .dockerignore       # Docker build exclusions
└── README.md           # This file
```

---

## 🚀 Getting Started

### Option 1 — Run Locally (No Install Required)

```bash
# Clone the repository
git clone https://github.com/VishalSuresh0607/GeoShield-AI.git
cd GeoShield-AI

# Serve with npx (Node.js required)
npx serve . --listen 3000
```

Then open **http://localhost:3000** in your browser.

### Option 2 — Run with Python

```bash
# Python 3
python -m http.server 3000
```

### Option 3 — Docker

```bash
# Build the image
docker build -t geoshield-ai .

# Run the container
docker run -p 8080:8080 geoshield-ai
```

Open **http://localhost:8080**

### Option 4 — Deploy to Google Cloud Run

```bash
# Build & push to Google Container Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/geoshield-ai

# Deploy to Cloud Run
gcloud run deploy geoshield-ai \
  --image gcr.io/YOUR_PROJECT_ID/geoshield-ai \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

---

## 🖥️ Usage Guide

1. **Open the app** in your browser
2. **Select a preset hazard** from the sidebar (Pothole, Flood, Fallen Tree, Broken Signal) **OR** upload your own image
3. Watch the **AI scanner animate** and classify the hazard
4. The hazard **marker appears on the map** with the correct severity color
5. **Blocked road** (red dashed line) and **detour route** (green line) are rendered
6. View the full **hazard details** in the right-side drawer
7. Copy the **authority alert draft** and send it to the relevant department
8. Switch to the **Community Feed** tab to see all active hazards
9. Click **Mark as Resolved** once the issue is fixed

---

## 🎨 Design System

The app uses a comprehensive CSS custom property system:

```css
/* Severity Colors */
--color-critical: #ff3366;   /* Red  — life-threatening */
--color-moderate: #ff9f43;   /* Amber — traffic disruption */
--color-low:      #54a0ff;   /* Blue — minor inconvenience */
--color-success:  #2ecc71;   /* Green — resolved / detour */

/* Brand Colors */
--color-primary:   #6c63ff;  /* Violet — brand */
--color-secondary: #ff6584;  /* Pink — accent */
```

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙌 Author

**Vishal Suresh**  
Capstone Project — AI Road Hazard Reporter  
[![GitHub](https://img.shields.io/badge/GitHub-VishalSuresh0607-181717?logo=github)](https://github.com/VishalSuresh0607)

---

<div align="center">
  <i>Built with ❤️ to make roads safer for everyone.</i>
</div>

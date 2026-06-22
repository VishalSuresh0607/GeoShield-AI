/* ==========================================================================
   GeoShield AI - Core Application Logic
   ========================================================================== */

// --- Constants & Config ---
const DEFAULT_COORDS = [37.7785, -122.4130]; // San Francisco Civic Center
const PRESET_HAZARDS = {
  pothole: {
    title: "Deep Pothole",
    type: "pothole",
    severity: "critical",
    desc: "A massive, deep pothole has opened up in the center lane. Drivers are swerving sharply into adjacent lanes, posing an immediate collision threat. Inner steel structure of the road is exposed.",
    detourText: "Bypass Market St block: turn right at 8th St, left at Mission St, then left at 6th St. Adds +2 minutes.",
    coords: [37.7795, -122.4110],
    blockedSegment: [
      [37.7802, -122.4118],
      [37.7788, -122.4102]
    ],
    detourSegment: [
      [37.7802, -122.4118], // start detour
      [37.7793, -122.4128], // go up 8th St
      [37.7770, -122.4095], // turn down Mission St
      [37.7788, -122.4102]  // rejoin
    ],
    authority: "San Francisco Department of Public Works (SFDPW)"
  },
  fallen_tree: {
    title: "Fallen Tree Blocking Lane",
    type: "fallen_tree",
    severity: "moderate",
    desc: "A large eucalyptus branch has snapped and is completely blocking the right lane. Pedestrians are walking onto the road to bypass it.",
    detourText: "Bypass Oak St lane block: Merge safely into the left lane. Slow down to 15mph. No major detour required.",
    coords: [37.7745, -122.4200],
    blockedSegment: [
      [37.7747, -122.4208],
      [37.7743, -122.4192]
    ],
    detourSegment: [
      [37.7747, -122.4208],
      [37.7748, -122.4208],
      [37.7744, -122.4192]
    ],
    authority: "San Francisco Urban Forestry Division"
  },
  waterlogging: {
    title: "Severe Road Flooding",
    type: "waterlogging",
    severity: "moderate",
    desc: "Localized flash flooding has covered Harrison St. Water depth is roughly 8-12 inches, making it dangerous for low-clearance vehicles and sedans. Clogged storm drain suspected.",
    detourText: "Avoid Harrison St flooding: Detour onto Bryant St via 5th St, rejoin Harrison St at 4th St. Adds +3 minutes.",
    coords: [37.7760, -122.4070],
    blockedSegment: [
      [37.7768, -122.4080],
      [37.7752, -122.4060]
    ],
    detourSegment: [
      [37.7768, -122.4080],
      [37.7758, -122.4092], // down 5th
      [37.7742, -122.4071], // along Bryant
      [37.7752, -122.4060]  // up 4th to Harrison
    ],
    authority: "San Francisco Public Utilities Commission (SFPUC)"
  },
  broken_signal: {
    title: "Dead Traffic Signal",
    type: "broken_signal",
    severity: "low",
    desc: "The traffic signals at Van Ness & Geary intersection are completely dark. Drivers are confused; traffic flow is heavily disrupted. Treats as an all-way stop sign for now.",
    detourText: "Intersection signal failure. Use Franklin St or Gough St as alternative north-south routes. Slow down and proceed with extreme caution.",
    coords: [37.7845, -122.4218],
    blockedSegment: [
      [37.7850, -122.4225],
      [37.7840, -122.4211]
    ],
    detourSegment: [
      [37.7855, -122.4230], // divert early
      [37.7865, -122.4210],
      [37.7835, -122.4200]
    ],
    authority: "Municipal Transportation Agency (SFMTA)"
  }
};

// --- App State ---
let map = null;
let hazardsList = [];
let activeMarkers = {};
let activeDetourLines = [];
let selectedPinLocation = null; // Stored if user clicks map to report
let activeReportInCreation = null;
let customPinMarker = null;

// --- Initialize App ---
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMap();
  loadHazards();
  setupEventListeners();
  updateStats();
  
  // Show tour modal on first visit
  if (!localStorage.getItem("geoshield_tour_completed")) {
    document.getElementById("tour-modal").classList.remove("hidden");
  }
});

// --- Theme Management ---
function initTheme() {
  const isLight = localStorage.getItem("theme") === "light";
  if (isLight) {
    document.body.classList.remove("dark-theme");
    document.body.classList.add("light-theme");
    updateThemeIcon(true);
  } else {
    updateThemeIcon(false);
  }
}

function updateThemeIcon(isLight) {
  const icon = document.querySelector("#theme-toggle i");
  if (isLight) {
    icon.className = "fa-solid fa-moon";
  } else {
    icon.className = "fa-solid fa-sun";
  }
}

function toggleTheme() {
  const isDark = document.body.classList.contains("dark-theme");
  if (isDark) {
    document.body.classList.remove("dark-theme");
    document.body.classList.add("light-theme");
    localStorage.setItem("theme", "light");
    updateThemeIcon(true);
  } else {
    document.body.classList.remove("light-theme");
    document.body.classList.add("dark-theme");
    localStorage.setItem("theme", "dark");
    updateThemeIcon(false);
  }
}

// --- Map Initialization ---
function initMap() {
  map = L.map("map-container", {
    zoomControl: false
  }).setView(DEFAULT_COORDS, 14);

  // Add zoom control at bottom-right
  L.control.zoom({ position: "bottomright" }).addTo(map);

  // Add beautiful standard OSM tiles
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  // Handle map click for adding reports
  map.on("click", (e) => {
    // If we click the map, set a coordinates pin for report
    setNewReportCoordinates(e.latlng.lat, e.latlng.lng);
  });
}

// --- Load Hazards from Storage / Presets ---
function loadHazards() {
  const saved = localStorage.getItem("geoshield_hazards");
  if (saved) {
    hazardsList = JSON.parse(saved);
  } else {
    // Pre-populate with preset hazards
    hazardsList = Object.keys(PRESET_HAZARDS).map((key, index) => {
      const p = PRESET_HAZARDS[key];
      return {
        id: "preset_" + key,
        title: p.title,
        type: p.type,
        severity: p.severity,
        desc: p.desc,
        detourText: p.detourText,
        lat: p.coords[0],
        lng: p.coords[1],
        blockedSegment: p.blockedSegment,
        detourSegment: p.detourSegment,
        authority: p.authority,
        reportedTime: new Date(Date.now() - (index * 4 * 3600000)).toISOString(), // spread over past hours
        reporter: "AI Sentinel Drone",
        resolved: false
      };
    });
    saveHazardsToStorage();
  }
  
  renderAllMarkers();
  renderCommunityFeed();
}

function saveHazardsToStorage() {
  localStorage.setItem("geoshield_hazards", JSON.stringify(hazardsList));
}

// --- Map Markers Rendering ---
function renderAllMarkers() {
  // Clear existing markers
  for (let key in activeMarkers) {
    map.removeLayer(activeMarkers[key]);
  }
  activeMarkers = {};

  hazardsList.forEach((hazard) => {
    if (hazard.resolved) return; // don't draw resolved items
    
    // Choose marker color based on severity
    let markerColor = "#ff3366"; // critical
    if (hazard.severity === "moderate") markerColor = "#ff9f43";
    if (hazard.severity === "low") markerColor = "#54a0ff";

    // Create a pulse effect for critical items
    const pulseHtml = hazard.severity === "critical" ? '<div class="pin-pulse"></div>' : '';

    const iconHtml = `
      <div class="custom-marker" style="--marker-color: ${markerColor}">
        ${pulseHtml}
        <div class="pin-dot">
          <i class="${getIconClass(hazard.type)}"></i>
        </div>
      </div>
    `;

    // Define custom marker CSS in JS to inject
    const customIcon = L.divIcon({
      html: iconHtml,
      className: "custom-leaflet-icon",
      iconSize: [40, 40],
      iconAnchor: [20, 40]
    });

    const marker = L.marker([hazard.lat, hazard.lng], { icon: customIcon }).addTo(map);
    
    // Attach click events
    marker.on("click", () => {
      selectHazard(hazard.id);
    });

    activeMarkers[hazard.id] = marker;
  });
}

function getIconClass(type) {
  switch (type) {
    case "pothole": return "fa-solid fa-road-spikes";
    case "fallen_tree": return "fa-solid fa-tree";
    case "waterlogging": return "fa-solid fa-droplet";
    case "broken_signal": return "fa-solid fa-traffic-light";
    default: return "fa-solid fa-triangle-exclamation";
  }
}

// --- Selecting a Hazard (Show Details and Detours) ---
function selectHazard(hazardId, bypassFlyTo = false) {
  const hazard = hazardsList.find(h => h.id === hazardId);
  if (!hazard) return;

  // 1. Center Map on Marker
  if (!bypassFlyTo) {
    map.flyTo([hazard.lat, hazard.lng], 15, { duration: 1.2 });
  }

  // 2. Clear old detours
  clearDetours();

  // 3. Render detours if they exist
  if (hazard.blockedSegment && hazard.blockedSegment.length > 0) {
    const redLine = L.polyline(hazard.blockedSegment, {
      color: "var(--color-critical)",
      weight: 6,
      opacity: 0.85,
      dashArray: "8, 8"
    }).addTo(map);
    activeDetourLines.push(redLine);
  }

  if (hazard.detourSegment && hazard.detourSegment.length > 0) {
    const greenLine = L.polyline(hazard.detourSegment, {
      color: "var(--color-success)",
      weight: 6,
      opacity: 0.9,
      glow: true
    }).addTo(map);
    activeDetourLines.push(greenLine);

    // Zoom out map slightly to fit both routes
    const group = new L.featureGroup(activeDetourLines);
    map.fitBounds(group.getBounds().pad(0.3));
  }

  // 4. Fill Drawer Details
  const panel = document.getElementById("selected-hazard-panel");
  
  // Set image preview (use local preset assets if matches type, else fallback placeholder)
  const imgEl = document.getElementById("detail-img");
  imgEl.src = `assets/${hazard.type}.png`;
  
  // Setup elements
  const badgeEl = document.getElementById("detail-badge");
  badgeEl.className = `badge ${hazard.severity}`;
  badgeEl.textContent = hazard.severity;

  document.getElementById("detail-title").textContent = hazard.title;
  
  const timeFormatted = new Date(hazard.reportedTime).toLocaleString([], {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
  });
  document.getElementById("detail-time").textContent = timeFormatted;
  document.getElementById("detail-desc").textContent = hazard.desc;
  document.getElementById("detail-detour").textContent = hazard.detourText;

  // Store active ID on resolved button
  document.getElementById("btn-detail-resolved").dataset.id = hazard.id;
  document.getElementById("btn-detail-report-download").dataset.id = hazard.id;

  panel.classList.remove("hidden");

  // Highlight list item in Tab 2 if it's open
  document.querySelectorAll(".hazard-feed-card").forEach(c => {
    c.classList.remove("selected");
    if (c.dataset.id === hazardId) {
      c.classList.add("selected");
      c.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
}

function clearDetours() {
  activeDetourLines.forEach(line => map.removeLayer(line));
  activeDetourLines = [];
}

// --- Coordinates Helper for Reporting ---
function setNewReportCoordinates(lat, lng) {
  selectedPinLocation = { lat, lng };
  
  // Remove existing temp marker
  if (customPinMarker) {
    map.removeLayer(customPinMarker);
  }

  const customIcon = L.divIcon({
    html: `
      <div class="custom-marker pulse-blue" style="--marker-color: var(--color-primary)">
        <div class="pin-dot">
          <i class="fa-solid fa-crosshairs"></i>
        </div>
      </div>
    `,
    className: "custom-leaflet-icon",
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });

  customPinMarker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
  
  // Update form inputs if they are visible
  const coordText = document.getElementById("res-coordinates");
  if (coordText) {
    coordText.textContent = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
  
  // Update indicator text
  const indicator = document.getElementById("map-mode-indicator");
  indicator.className = "map-mode-tag pin-mode-active";
  indicator.querySelector(".indicator-text").textContent = "Location Marked";

  // Prompt the user to upload or continue
  if (activeReportInCreation) {
    activeReportInCreation.lat = lat;
    activeReportInCreation.lng = lng;
    // Recalculate AI coordinates
    updateAuthorityDraft(activeReportInCreation);
  }
}

// --- AI simulated scanner ---
function triggerPresetScan(presetType) {
  const preset = PRESET_HAZARDS[presetType];
  if (!preset) return;

  const demoImgPath = `assets/${presetType}.png`;
  
  // Set default coordinates if not pinned by user yet
  let lat = preset.coords[0];
  let lng = preset.coords[1];
  
  if (selectedPinLocation) {
    lat = selectedPinLocation.lat;
    lng = selectedPinLocation.lng;
  } else {
    // Pin it on map
    setNewReportCoordinates(lat, lng);
  }

  // Pre-populate creation data
  activeReportInCreation = {
    id: "rep_" + Date.now(),
    title: preset.title,
    type: presetType,
    severity: preset.severity,
    desc: preset.desc,
    detourText: preset.detourText,
    lat: lat,
    lng: lng,
    blockedSegment: preset.blockedSegment,
    detourSegment: preset.detourSegment,
    authority: preset.authority,
    reportedTime: new Date().toISOString(),
    reporter: "Community User (AI Assist)",
    resolved: false
  };

  runScannerFlow(demoImgPath, activeReportInCreation);
}

function triggerCustomFileUpload(file) {
  const reader = new FileReader();
  reader.onload = function(event) {
    const dataUrl = event.target.result;
    
    // Choose coordinates randomly near center, or user selected pin
    let lat = DEFAULT_COORDS[0] + (Math.random() - 0.5) * 0.015;
    let lng = DEFAULT_COORDS[1] + (Math.random() - 0.5) * 0.015;

    if (selectedPinLocation) {
      lat = selectedPinLocation.lat;
      lng = selectedPinLocation.lng;
    } else {
      setNewReportCoordinates(lat, lng);
    }

    // Smart heuristic guess: if file name contains certain keys, classify it
    let guessedType = "pothole";
    let fileName = file.name.toLowerCase();
    if (fileName.includes("tree") || fileName.includes("branch") || fileName.includes("wood")) {
      guessedType = "fallen_tree";
    } else if (fileName.includes("water") || fileName.includes("flood") || fileName.includes("rain") || fileName.includes("pool")) {
      guessedType = "waterlogging";
    } else if (fileName.includes("light") || fileName.includes("signal") || fileName.includes("traffic")) {
      guessedType = "broken_signal";
    }

    const template = PRESET_HAZARDS[guessedType];

    activeReportInCreation = {
      id: "rep_" + Date.now(),
      title: "AI Detected " + template.title,
      type: guessedType,
      severity: template.severity,
      desc: "Custom reported hazard: " + template.desc,
      detourText: template.detourText,
      lat: lat,
      lng: lng,
      blockedSegment: template.blockedSegment.map(pt => [pt[0] + (lat - template.coords[0]), pt[1] + (lng - template.coords[1])]), // offset paths
      detourSegment: template.detourSegment.map(pt => [pt[0] + (lat - template.coords[0]), pt[1] + (lng - template.coords[1])]),
      authority: template.authority,
      reportedTime: new Date().toISOString(),
      reporter: "Community User (Uploaded)",
      resolved: false
    };

    runScannerFlow(dataUrl, activeReportInCreation);
  };
  reader.readAsDataURL(file);
}

function runScannerFlow(imageSrc, reportData) {
  // Hide main upload content & results content
  document.getElementById("drop-zone").classList.add("hidden");
  document.querySelector(".sidebar-section").classList.add("hidden");
  document.getElementById("result-panel").classList.add("hidden");
  
  // Show scanner panel
  const scannerPanel = document.getElementById("scanner-panel");
  scannerPanel.classList.remove("hidden");
  
  // Set image preview
  document.getElementById("scanned-image-preview").src = imageSrc;

  // Reset steps
  const steps = document.querySelectorAll(".scan-steps li");
  steps.forEach(li => {
    li.className = "pending";
    li.querySelector("i").className = "fa-regular fa-circle";
  });

  // Animate steps sequentially
  const stepDelays = [600, 1400, 2200, 3000, 3800];
  const stepIds = ["step-upload", "step-hazard", "step-severity", "step-detour", "step-authority"];

  stepIds.forEach((id, index) => {
    // Set to active when started
    setTimeout(() => {
      const currentStep = document.getElementById(id);
      currentStep.className = "active";
      currentStep.querySelector("i").className = "fa-solid fa-spinner fa-spin";
    }, index === 0 ? 0 : stepDelays[index - 1]);

    // Set to completed when finished
    setTimeout(() => {
      const currentStep = document.getElementById(id);
      currentStep.className = "completed";
      currentStep.querySelector("i").className = "fa-solid fa-circle-check";
      
      // If we finished the last step, transition to results
      if (index === stepIds.length - 1) {
        setTimeout(() => {
          showScanResult(reportData);
        }, 500);
      }
    }, stepDelays[index]);
  });
}

function showScanResult(report) {
  document.getElementById("scanner-panel").classList.add("hidden");
  const resultPanel = document.getElementById("result-panel");
  resultPanel.classList.remove("hidden");

  // Populate data
  document.getElementById("res-hazard-type").textContent = report.title;
  
  const sevBadge = document.getElementById("res-severity-badge");
  sevBadge.className = `badge ${report.severity}`;
  sevBadge.textContent = report.severity;

  document.getElementById("res-coordinates").textContent = `${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}`;
  document.getElementById("report-description").value = report.desc;
  document.getElementById("detour-description-text").textContent = report.detourText;

  updateAuthorityDraft(report);
}

function updateAuthorityDraft(report) {
  const content = `TO: ${report.authority}
DATE: ${new Date(report.reportedTime).toLocaleDateString()}
SUBJECT: URGENT: Road Hazard Report - ${report.title.toUpperCase()}

Dear Public Works & Safety Officer,

We are writing to report an active road hazard identified by GeoShield AI community sentinel:

- Hazard Category: ${report.title}
- Estimated Severity Level: ${report.severity.toUpperCase()}
- Location Coordinates: Latitude ${report.lat.toFixed(6)}, Longitude ${report.lng.toFixed(6)}
- Details: ${document.getElementById("report-description").value}
- Detour Status: Detour routes computed & pushed to community map channels.

Please deploy local assistance crews to investigate and clear this obstruction immediately to minimize road risk.

Sincerely,
GeoShield AI System`;

  document.getElementById("authority-report-text").value = content;
}

// --- Submit Report & Store ---
function submitReport() {
  if (!activeReportInCreation) return;

  // Capture user edits from forms
  activeReportInCreation.desc = document.getElementById("report-description").value;
  activeReportInCreation.reportedTime = new Date().toISOString();

  // Push to main list
  hazardsList.unshift(activeReportInCreation);
  saveHazardsToStorage();

  // Clear states
  activeReportInCreation = null;
  selectedPinLocation = null;
  if (customPinMarker) {
    map.removeLayer(customPinMarker);
    customPinMarker = null;
  }

  // Update layout back to normal
  resetReportForms();

  // Render elements
  renderAllMarkers();
  renderCommunityFeed();
  updateStats();

  // Select newly created hazard & focus on map
  const newHazard = hazardsList[0];
  selectHazard(newHazard.id);
  
  // Show Feed Tab to see the contribution
  switchTab("list-tab");
}

function resetReportForms() {
  document.getElementById("result-panel").classList.add("hidden");
  document.getElementById("drop-zone").classList.remove("hidden");
  document.querySelector(".sidebar-section").classList.remove("hidden");
  
  // Reset indicator
  const indicator = document.getElementById("map-mode-indicator");
  indicator.className = "map-mode-tag pin-mode-inactive";
  indicator.querySelector(".indicator-text").textContent = "Select Mode";
}

// --- Community Feed Rendering ---
function renderCommunityFeed() {
  const container = document.getElementById("hazard-list");
  container.innerHTML = "";

  const filterType = document.getElementById("filter-hazard-type").value;
  const filterSev = document.getElementById("filter-severity").value;

  const filtered = hazardsList.filter(h => {
    const matchType = filterType === "all" || h.type === filterType;
    const matchSev = filterSev === "all" || h.severity === filterSev;
    return matchType && matchSev;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-feed">
        <i class="fa-solid fa-folder-open"></i>
        <p>No reports matching filters found.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(h => {
    const card = document.createElement("div");
    card.className = `hazard-feed-card ${h.resolved ? 'resolved' : ''}`;
    card.dataset.id = h.id;

    let sevBadge = `<span class="badge ${h.severity}">${h.severity}</span>`;
    if (h.resolved) {
      sevBadge = `<span class="badge success">Resolved</span>`;
    }

    card.innerHTML = `
      <div class="feed-card-thumb" style="background-image: url('assets/${h.type}.png')"></div>
      <div class="feed-card-info">
        <div class="feed-card-header">
          <h4 class="feed-card-title">${h.title}</h4>
          ${sevBadge}
        </div>
        <p class="feed-card-desc">${h.desc}</p>
        <div class="feed-card-footer">
          <span><i class="fa-regular fa-clock"></i> ${formatTimeAgo(h.reportedTime)}</span>
          <span class="text-glow">${h.lat.toFixed(4)}, ${h.lng.toFixed(4)}</span>
        </div>
      </div>
    `;

    card.addEventListener("click", () => {
      selectHazard(h.id);
    });

    container.appendChild(card);
  });
}

function formatTimeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(dateStr).toLocaleDateString();
}

// --- Statistics Management ---
function updateStats() {
  const total = hazardsList.filter(h => !h.resolved).length;
  const critical = hazardsList.filter(h => h.severity === "critical" && !h.resolved).length;
  const moderate = hazardsList.filter(h => h.severity === "moderate" && !h.resolved).length;
  const resolved = hazardsList.filter(h => h.resolved).length;

  document.querySelector("#stat-total .stat-value").textContent = total;
  document.querySelector("#stat-critical .stat-value").textContent = critical;
  document.querySelector("#stat-moderate .stat-value").textContent = moderate;
  document.querySelector("#stat-resolved .stat-value").textContent = resolved;
}

// --- Toggle Resolved ---
function markResolved(hazardId) {
  const hazard = hazardsList.find(h => h.id === hazardId);
  if (!hazard) return;

  hazard.resolved = true;
  saveHazardsToStorage();

  // Reset UI
  clearDetours();
  document.getElementById("selected-hazard-panel").classList.add("hidden");
  
  renderAllMarkers();
  renderCommunityFeed();
  updateStats();
}

// --- Export Report as File ---
function downloadAuthorityReport(hazardId) {
  const hazard = hazardsList.find(h => h.id === hazardId);
  if (!hazard) return;

  const content = `TO: ${hazard.authority}
DATE: ${new Date(hazard.reportedTime).toLocaleDateString()}
SUBJECT: URGENT: Road Hazard Report - ${hazard.title.toUpperCase()}

Dear Public Works & Safety Officer,

We are writing to report an active road hazard identified by GeoShield AI community sentinel:

- Hazard Category: ${hazard.title}
- Estimated Severity Level: ${hazard.severity.toUpperCase()}
- Location Coordinates: Latitude ${hazard.lat.toFixed(6)}, Longitude ${hazard.lng.toFixed(6)}
- Details: ${hazard.desc}
- Detour Status: ${hazard.detourText}

Please deploy local assistance crews to investigate and clear this obstruction immediately to minimize road risk.

Sincerely,
GeoShield AI System`;

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `road_hazard_report_${hazard.type}_${Date.now()}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// --- Tab Controller ---
function switchTab(tabId) {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.dataset.tab === tabId) btn.classList.add("active");
  });

  document.querySelectorAll(".tab-content").forEach(c => {
    c.classList.remove("active");
  });
  document.getElementById(tabId).classList.add("active");
}

// --- General Event Listeners ---
function setupEventListeners() {
  // Theme Toggle
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);

  // Tab Buttons
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Preset Cards click
  document.querySelectorAll(".preset-card").forEach(card => {
    card.addEventListener("click", () => {
      triggerPresetScan(card.dataset.type);
    });
  });

  // Drag over dropzone
  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");

  dropZone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      triggerCustomFileUpload(e.target.files[0]);
    }
  });

  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
      triggerCustomFileUpload(e.dataTransfer.files[0]);
    }
  });

  // Cancel report Creation
  document.getElementById("btn-cancel-report").addEventListener("click", () => {
    resetReportForms();
    if (customPinMarker) {
      map.removeLayer(customPinMarker);
      customPinMarker = null;
    }
    selectedPinLocation = null;
  });

  // Authority Report accordion toggle
  const draftToggle = document.getElementById("draft-header-toggle");
  const draftContent = document.getElementById("draft-body-content");
  draftToggle.addEventListener("click", () => {
    draftToggle.classList.toggle("open");
    draftContent.classList.toggle("hidden");
  });

  // Copy Draft button
  document.getElementById("btn-copy-draft").addEventListener("click", () => {
    const reportText = document.getElementById("authority-report-text");
    reportText.select();
    navigator.clipboard.writeText(reportText.value);
    const copyBtn = document.getElementById("btn-copy-draft");
    const original = copyBtn.innerHTML;
    copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
    setTimeout(() => { copyBtn.innerHTML = original; }, 1500);
  });

  // Submit Report
  document.getElementById("btn-submit-report").addEventListener("click", submitReport);

  // Community Feed filter listener
  document.getElementById("filter-hazard-type").addEventListener("change", renderCommunityFeed);
  document.getElementById("filter-severity").addEventListener("change", renderCommunityFeed);

  // Selected details drawer interactions
  document.getElementById("close-detail-panel").addEventListener("click", () => {
    document.getElementById("selected-hazard-panel").classList.add("hidden");
    clearDetours();
    document.querySelectorAll(".hazard-feed-card").forEach(c => c.classList.remove("selected"));
  });

  document.getElementById("btn-detail-resolved").addEventListener("click", (e) => {
    markResolved(e.currentTarget.dataset.id);
  });

  document.getElementById("btn-detail-report-download").addEventListener("click", (e) => {
    downloadAuthorityReport(e.currentTarget.dataset.id);
  });

  // Tour modal triggers
  document.getElementById("btn-quick-tour").addEventListener("click", () => {
    document.getElementById("tour-modal").classList.remove("hidden");
  });
  
  document.getElementById("close-tour-modal").addEventListener("click", () => {
    document.getElementById("tour-modal").classList.add("hidden");
    localStorage.setItem("geoshield_tour_completed", "true");
  });

  document.getElementById("btn-close-tour").addEventListener("click", () => {
    document.getElementById("tour-modal").classList.add("hidden");
    localStorage.setItem("geoshield_tour_completed", "true");
  });
}

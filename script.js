/**
 * Smart Campus Navigation System - Shared Data Store & Utilities
 * ==============================================================
 * Manages campus configuration, default sample locations, the campus
 * walking-path network graph, LocalStorage persistence, search helpers,
 * and shared UI interactions (mobile nav, toast notifications).
 *
 * HOW TO CUSTOMIZE FOR YOUR COLLEGE:
 * 1. Update CAMPUS_CONFIG.center with your campus [latitude, longitude].
 * 2. Update DEFAULT_LOCATIONS coordinates and details for your buildings.
 * 3. Update WALKING_GRAPH nodes and edges to match your campus walkways.
 */

const STORAGE_KEYS = {
  LOCATIONS: "scns_campus_locations_v1",
  ADMIN_SESSION: "scns_admin_unlocked_v1"
};

/**
 * Core campus map configuration.
 * Sample coordinates are centered on a university campus layout.
 */
const CAMPUS_CONFIG = {
  name: "Smart Campus Navigation System",
  universityName: "Horizon University Campus",
  center: [37.4275, -122.1697],
  defaultZoom: 17,
  minZoom: 15,
  maxZoom: 19,
  walkingSpeedMps: 1.4 // Average walking speed (~5 km/h)
};

/**
 * Category metadata for consistent icons, colors, and badges across all pages.
 */
const CATEGORY_META = {
  Academic: {
    label: "Academic",
    color: "#1a73e8",
    bg: "#e8f0fe",
    icon: "🎓"
  },
  Administration: {
    label: "Administration",
    color: "#0f766e",
    bg: "#ccfbf1",
    icon: "🏛️"
  },
  Library: {
    label: "Library & Study",
    color: "#7c3aed",
    bg: "#ede9fe",
    icon: "📚"
  },
  Laboratories: {
    label: "Laboratories",
    color: "#0284c7",
    bg: "#e0f2fe",
    icon: "🔬"
  },
  Dining: {
    label: "Dining & Canteen",
    color: "#ea580c",
    bg: "#ffedd5",
    icon: "🍽️"
  },
  Events: {
    label: "Auditorium & Events",
    color: "#db2777",
    bg: "#fce7f3",
    icon: "🎭"
  },
  Residential: {
    label: "Hostel & Residential",
    color: "#16a34a",
    bg: "#dcfce7",
    icon: "🏠"
  },
  Parking: {
    label: "Parking & Transit",
    color: "#475569",
    bg: "#f1f5f9",
    icon: "🅿️"
  }
};

/**
 * Default sample campus locations covering all essential facilities.
 * Each location links to a nearest walking-path node (nodeId) for routing.
 */
const DEFAULT_LOCATIONS = [
  {
    id: "loc-cs-dept",
    name: "Computer Science Department",
    category: "Academic",
    buildingCode: "Block A · CS-101",
    locationDetails: "North-West Academic Quad, Ground & 2nd Floor",
    timings: "8:00 AM – 6:30 PM",
    description:
      "Houses lecture halls, faculty cabins, AI & Systems research labs, and the departmental student lounge.",
    services: [
      "UG & PG Classrooms",
      "Faculty Offices",
      "High-Speed Wi-Fi",
      "Project Advisory Desk",
      "Seminar Room"
    ],
    lat: 37.4286,
    lng: -122.1714,
    nodeId: "n_cs_gate",
    featured: true
  },
  {
    id: "loc-library",
    name: "Library",
    category: "Library",
    buildingCode: "Central Block · LIB-01",
    locationDetails: "Main Campus Plaza, Opposite Academic Quad",
    timings: "7:30 AM – 10:00 PM",
    description:
      "Central multi-story academic library with 85,000+ volumes, digital journals, quiet reading zones, and group study pods.",
    services: [
      "Book Lending & Returns",
      "Digital E-Library",
      "Silent Reading Hall",
      "Group Study Rooms",
      "Printing & Scanning"
    ],
    lat: 37.4277,
    lng: -122.1697,
    nodeId: "n_central_plaza",
    featured: true
  },
  {
    id: "loc-admin-office",
    name: "Administrative Office",
    category: "Administration",
    buildingCode: "Admin Wing · ADM-01",
    locationDetails: "Main Entrance Boulevard, Ground Floor",
    timings: "9:00 AM – 5:00 PM",
    description:
      "Handles student admissions, fee payments, transcript requests, ID cards, scholarships, and university records.",
    services: [
      "Admissions & Enrollment",
      "Fee Counter",
      "Student ID Cards",
      "Certificates & Transcripts",
      "Visitor Helpdesk"
    ],
    lat: 37.4266,
    lng: -122.1697,
    nodeId: "n_main_gate",
    featured: true
  },
  {
    id: "loc-principal-office",
    name: "Principal Office",
    category: "Administration",
    buildingCode: "Admin Wing · ADM-201",
    locationDetails: "Administrative Building, 2nd Floor East Wing",
    timings: "9:30 AM – 5:00 PM",
    description:
      "Executive office of the Campus Principal and Dean of Academics, including the boardroom and grievance redressal desk.",
    services: [
      "Principal Secretariat",
      "Dean of Academics",
      "Conference Boardroom",
      "Official Approvals"
    ],
    lat: 37.4267,
    lng: -122.1686,
    nodeId: "n_admin_east",
    featured: false
  },
  {
    id: "loc-laboratories",
    name: "Laboratories",
    category: "Laboratories",
    buildingCode: "Science & Tech · LAB-02",
    locationDetails: "North Academic Corridor, Adjacent to CS Block",
    timings: "8:30 AM – 6:00 PM",
    description:
      "Integrated laboratory complex featuring Computing, Electronics, Physics, Robotics, and Chemistry research workspaces.",
    services: [
      "Computer & AI Labs",
      "IoT & Robotics Lab",
      "Physics & Chemistry Labs",
      "Equipment Issue Counter",
      "Safety First-Aid Station"
    ],
    lat: 37.4288,
    lng: -122.1698,
    nodeId: "n_north_quad",
    featured: true
  },
  {
    id: "loc-classrooms",
    name: "Classrooms",
    category: "Academic",
    buildingCode: "Lecture Complex · LH-01",
    locationDetails: "West Academic Spine, Floors 1–3",
    timings: "8:00 AM – 6:00 PM",
    description:
      "Modern smart lecture halls equipped with digital projectors, acoustic paneling, and accessible seating for core courses.",
    services: [
      "Smart Lecture Halls",
      "Tutorial Rooms",
      "Wheelchair Ramps & Lift",
      "Drinking Water Stations"
    ],
    lat: 37.4276,
    lng: -122.1715,
    nodeId: "n_west_walk",
    featured: false
  },
  {
    id: "loc-canteen",
    name: "Canteen",
    category: "Dining",
    buildingCode: "Student Hub · CAF-01",
    locationDetails: "East Courtyard, Next to Auditorium",
    timings: "7:30 AM – 8:30 PM",
    description:
      "Spacious campus food court serving fresh breakfast, hot lunches, coffee, snacks, and healthy vegetarian/vegan options.",
    services: [
      "Hot Meals & Snacks",
      "Coffee & Juice Bar",
      "Indoor & Patio Seating",
      "UPI / Card Payments"
    ],
    lat: 37.4278,
    lng: -122.1678,
    nodeId: "n_east_courtyard",
    featured: true
  },
  {
    id: "loc-auditorium",
    name: "Auditorium",
    category: "Events",
    buildingCode: "Cultural Center · AUD-01",
    locationDetails: "South-East Cultural Lawn",
    timings: "8:00 AM – 9:00 PM",
    description:
      "650-seat air-conditioned auditorium for convocations, technical symposiums, guest lectures, and cultural festivals.",
    services: [
      "650-Seat Main Hall",
      "AV & Stage Lighting",
      "Green Rooms",
      "Event Registration Lobby"
    ],
    lat: 37.4269,
    lng: -122.1675,
    nodeId: "n_auditorium_plaza",
    featured: true
  },
  {
    id: "loc-parking",
    name: "Parking Area",
    category: "Parking",
    buildingCode: "Gate 2 · PKG-01",
    locationDetails: "South-West Campus Perimeter near Main Gate",
    timings: "Open 24 Hours",
    description:
      "Designated two-wheeler, four-wheeler, EV charging, and bicycle parking zone with 24/7 security surveillance.",
    services: [
      "Student & Staff Parking",
      "Visitor Parking Bays",
      "EV Charging Points",
      "Bicycle Racks",
      "Security Booth"
    ],
    lat: 37.4263,
    lng: -122.1713,
    nodeId: "n_parking_gate",
    featured: false
  },
  {
    id: "loc-hostel",
    name: "Hostel",
    category: "Residential",
    buildingCode: "Residential Zone · HST-A",
    locationDetails: "North-East Campus Grounds",
    timings: "Open 24 Hours (Warden Desk: 8 AM – 9 PM)",
    description:
      "On-campus student residence halls with furnished rooms, study lounges, laundry facilities, and round-the-clock security.",
    services: [
      "Student Residences",
      "24/7 Security & Warden",
      "Common Study Lounge",
      "Laundry & Wi-Fi",
      "Medical Aid Room"
    ],
    lat: 37.4289,
    lng: -122.1676,
    nodeId: "n_hostel_gate",
    featured: false
  }
];

/**
 * Campus Walking Path Network Graph
 * ----------------------------------
 * Nodes represent real walkway intersections, quads, and building entrances.
 * Edges represent paved pedestrian walkways between connected nodes.
 * Shortest-path routing (Dijkstra) runs strictly over these walkways.
 */
const WALKING_GRAPH = {
  nodes: {
    n_parking_gate: { name: "South-West Parking Walkway", lat: 37.4264, lng: -122.1712 },
    n_main_gate: { name: "Main Entrance Plaza", lat: 37.4266, lng: -122.1697 },
    n_admin_east: { name: "Admin East Walkway", lat: 37.4267, lng: -122.1686 },
    n_auditorium_plaza: { name: "Auditorium Plaza", lat: 37.4269, lng: -122.1677 },
    n_west_walk: { name: "West Academic Spine", lat: 37.4276, lng: -122.1713 },
    n_central_plaza: { name: "Central Library Plaza", lat: 37.4276, lng: -122.1697 },
    n_east_junction: { name: "East Garden Path", lat: 37.4276, lng: -122.1686 },
    n_east_courtyard: { name: "Canteen Courtyard", lat: 37.4278, lng: -122.1678 },
    n_cs_gate: { name: "CS Department Walkway", lat: 37.4285, lng: -122.1713 },
    n_north_quad: { name: "North Science Quad", lat: 37.4286, lng: -122.1697 },
    n_north_east_junction: { name: "North-East Promenade", lat: 37.4286, lng: -122.1684 },
    n_hostel_gate: { name: "Hostel Entrance Path", lat: 37.4288, lng: -122.1677 }
  },
  edges: [
    // South Boulevard (West to East)
    ["n_parking_gate", "n_main_gate"],
    ["n_main_gate", "n_admin_east"],
    ["n_admin_east", "n_auditorium_plaza"],

    // Central Spine (West to East)
    ["n_west_walk", "n_central_plaza"],
    ["n_central_plaza", "n_east_junction"],
    ["n_east_junction", "n_east_courtyard"],

    // North Academic Corridor (West to East)
    ["n_cs_gate", "n_north_quad"],
    ["n_north_quad", "n_north_east_junction"],
    ["n_north_east_junction", "n_hostel_gate"],

    // North-South Walkways
    ["n_parking_gate", "n_west_walk"],
    ["n_west_walk", "n_cs_gate"],

    ["n_main_gate", "n_central_plaza"],
    ["n_central_plaza", "n_north_quad"],

    ["n_admin_east", "n_east_junction"],
    ["n_east_junction", "n_north_east_junction"],

    ["n_auditorium_plaza", "n_east_courtyard"],
    ["n_east_courtyard", "n_hostel_gate"]
  ]
};

/**
 * Retrieve all campus locations from LocalStorage, seeding defaults if empty.
 */
function getCampusLocations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOCATIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(DEFAULT_LOCATIONS));
      return [...DEFAULT_LOCATIONS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(DEFAULT_LOCATIONS));
      return [...DEFAULT_LOCATIONS];
    }
    return parsed;
  } catch (err) {
    console.error("Failed to read locations from LocalStorage:", err);
    return [...DEFAULT_LOCATIONS];
  }
}

/**
 * Persist campus locations array to LocalStorage.
 */
function saveCampusLocations(locations) {
  localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(locations));
}

/**
 * Reset campus locations back to factory defaults.
 */
function resetCampusLocations() {
  localStorage.setItem(STORAGE_KEYS.LOCATIONS, JSON.stringify(DEFAULT_LOCATIONS));
  return [...DEFAULT_LOCATIONS];
}

/**
 * Get category metadata with safe fallback.
 */
function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      label: category || "Campus Facility",
      color: "#1a73e8",
      bg: "#e8f0fe",
      icon: "📍"
    }
  );
}

/**
 * Calculate Haversine distance in meters between two lat/lng coordinates.
 */
function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Format distance in meters or kilometers for display.
 */
function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

/**
 * Format estimated walking duration in minutes.
 */
function formatWalkingTime(meters) {
  const seconds = meters / CAMPUS_CONFIG.walkingSpeedMps;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min walk`;
}

/**
 * Show a temporary toast notification at the bottom-right of the screen.
 */
function showToast(message, type = "info") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/**
 * Initialize mobile navbar toggle and shared header behaviors.
 */
function initSharedNavigation() {
  const toggleBtn = document.getElementById("nav-toggle");
  const navLinks = document.getElementById("nav-links");
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }
}

/**
 * Initialize Home Page (index.html) interactive search & featured facilities grid.
 */
function initHomePage() {
  const featuredGrid = document.getElementById("featured-facilities-grid");
  const searchForm = document.getElementById("home-search-form");
  const searchInput = document.getElementById("home-search-input");
  const suggestionsBox = document.getElementById("home-search-suggestions");
  const statsCountEl = document.getElementById("stat-total-locations");

  if (!featuredGrid) return; // Not on home page

  const locations = getCampusLocations();
  if (statsCountEl) {
    statsCountEl.textContent = String(locations.length);
  }

  // Render important/featured campus facilities (up to 6)
  const featured = locations.filter((loc) => loc.featured);
  const displayList = (featured.length >= 4 ? featured : locations).slice(0, 6);

  featuredGrid.innerHTML = displayList
    .map((loc) => {
      const meta = getCategoryMeta(loc.category);
      return `
        <article class="facility-card">
          <div class="facility-card-header">
            <span class="category-badge" style="background:${meta.bg}; color:${meta.color};">
              <span>${meta.icon}</span> ${meta.label}
            </span>
            <span class="building-code">${escapeHtml(loc.buildingCode || "")}</span>
          </div>
          <h3>${escapeHtml(loc.name)}</h3>
          <p class="facility-desc">${escapeHtml(loc.description)}</p>
          <div class="facility-meta-line">
            <span>🕒 ${escapeHtml(loc.timings || "Campus Hours")}</span>
          </div>
          <div class="facility-card-actions">
            <a href="map.html?focus=${encodeURIComponent(loc.id)}" class="btn btn-outline btn-sm">
              View on Map
            </a>
            <a href="map.html?to=${encodeURIComponent(loc.id)}" class="btn btn-primary btn-sm">
              Directions
            </a>
          </div>
        </article>
      `;
    })
    .join("");

  // Live search suggestions on Home page
  if (searchInput && suggestionsBox) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();
      if (!query) {
        suggestionsBox.innerHTML = "";
        suggestionsBox.classList.remove("visible");
        return;
      }
      const matches = locations
        .filter(
          (loc) =>
            loc.name.toLowerCase().includes(query) ||
            loc.category.toLowerCase().includes(query) ||
            (loc.buildingCode && loc.buildingCode.toLowerCase().includes(query)) ||
            (loc.services && loc.services.some((s) => s.toLowerCase().includes(query)))
        )
        .slice(0, 6);

      if (matches.length === 0) {
        suggestionsBox.innerHTML = `<div class="suggestion-empty">No campus building found for "${escapeHtml(query)}"</div>`;
      } else {
        suggestionsBox.innerHTML = matches
          .map((loc) => {
            const meta = getCategoryMeta(loc.category);
            return `
              <a class="suggestion-item" href="map.html?focus=${encodeURIComponent(loc.id)}">
                <span class="suggestion-icon">${meta.icon}</span>
                <span class="suggestion-text">
                  <strong>${escapeHtml(loc.name)}</strong>
                  <small>${escapeHtml(loc.buildingCode || loc.category)}</small>
                </span>
                <span class="suggestion-action">View →</span>
              </a>
            `;
          })
          .join("");
      }
      suggestionsBox.classList.add("visible");
    });

    document.addEventListener("click", (e) => {
      if (!searchForm.contains(e.target)) {
        suggestionsBox.classList.remove("visible");
      }
    });
  }

  if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = searchInput.value.trim();
      if (!query) {
        showToast("Please enter a building or facility name to search.", "error");
        return;
      }
      window.location.href = `map.html?search=${encodeURIComponent(query)}`;
    });
  }
}

/**
 * Initialize Facilities Directory Page (facilities.html).
 */
function initFacilitiesPage() {
  const grid = document.getElementById("facilities-directory-grid");
  if (!grid) return; // Not on facilities page

  const searchInput = document.getElementById("facilities-search-input");
  const filterContainer = document.getElementById("category-filters");
  const countLabel = document.getElementById("facilities-count");

  const locations = getCampusLocations();
  let activeCategory = "All";
  let searchQuery = "";

  // Build category filter pills
  const categories = ["All", ...new Set(locations.map((l) => l.category))];
  if (filterContainer) {
    filterContainer.innerHTML = categories
      .map(
        (cat) => `
        <button type="button" class="filter-pill ${cat === "All" ? "active" : ""}" data-category="${escapeHtml(cat)}">
          ${cat === "All" ? "🏫 All Facilities" : `${getCategoryMeta(cat).icon} ${escapeHtml(cat)}`}
        </button>
      `
      )
      .join("");

    filterContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      activeCategory = btn.dataset.category;
      filterContainer.querySelectorAll(".filter-pill").forEach((el) => el.classList.remove("active"));
      btn.classList.add("active");
      renderDirectory();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      renderDirectory();
    });
  }

  function renderDirectory() {
    const filtered = locations.filter((loc) => {
      const matchesCat = activeCategory === "All" || loc.category === activeCategory;
      const matchesQuery =
        !searchQuery ||
        loc.name.toLowerCase().includes(searchQuery) ||
        loc.description.toLowerCase().includes(searchQuery) ||
        (loc.buildingCode && loc.buildingCode.toLowerCase().includes(searchQuery)) ||
        (loc.services && loc.services.some((s) => s.toLowerCase().includes(searchQuery)));
      return matchesCat && matchesQuery;
    });

    if (countLabel) {
      countLabel.textContent = `Showing ${filtered.length} of ${locations.length} campus facilities`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>No campus facilities match your filter criteria.</p>
          <button type="button" class="btn btn-outline" id="reset-filters-btn">Clear Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById("reset-filters-btn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          activeCategory = "All";
          searchQuery = "";
          if (searchInput) searchInput.value = "";
          filterContainer?.querySelectorAll(".filter-pill").forEach((el) => {
            el.classList.toggle("active", el.dataset.category === "All");
          });
          renderDirectory();
        });
      }
      return;
    }

    grid.innerHTML = filtered
      .map((loc) => {
        const meta = getCategoryMeta(loc.category);
        const servicesHtml = (loc.services || [])
          .map((srv) => `<span class="service-tag">${escapeHtml(srv)}</span>`)
          .join("");
        return `
          <article class="facility-card detailed">
            <div class="facility-card-header">
              <span class="category-badge" style="background:${meta.bg}; color:${meta.color};">
                <span>${meta.icon}</span> ${meta.label}
              </span>
              <span class="building-code">${escapeHtml(loc.buildingCode || "")}</span>
            </div>
            <h3>${escapeHtml(loc.name)}</h3>
            <p class="facility-desc">${escapeHtml(loc.description)}</p>
            <div class="facility-details-box">
              <div><strong>Location:</strong> ${escapeHtml(loc.locationDetails || "Main Campus")}</div>
              <div><strong>Hours:</strong> ${escapeHtml(loc.timings || "8:00 AM – 6:00 PM")}</div>
            </div>
            <div class="services-list">${servicesHtml}</div>
            <div class="facility-card-actions">
              <a href="map.html?focus=${encodeURIComponent(loc.id)}" class="btn btn-outline btn-sm">
                Locate on Map
              </a>
              <a href="map.html?to=${encodeURIComponent(loc.id)}" class="btn btn-primary btn-sm">
                Get Walking Route
              </a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  renderDirectory();
}

/**
 * Escape HTML special characters to prevent XSS.
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

document.addEventListener("DOMContentLoaded", () => {
  initSharedNavigation();
  initHomePage();
  initFacilitiesPage();
});

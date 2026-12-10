/**
 * Smart Campus Navigation System - Interactive Map & Shortest-Path Router
 * =========================================================================
 * Integrates Leaflet.js + OpenStreetMap, custom facility markers, live search,
 * facility detail drawer, and Dijkstra shortest-path walking navigation over
 * the campus walkway network.
 */

(function () {
  let map;
  let locations = [];
  let markersById = {};
  let walkwayLayerGroup;
  let routeLayerGroup;
  let walkwaysVisible = true;

  // DOM Elements
  const searchInput = document.getElementById("map-search-input");
  const suggestionsBox = document.getElementById("map-search-suggestions");
  const startSelect = document.getElementById("route-start");
  const endSelect = document.getElementById("route-end");
  const findRouteBtn = document.getElementById("find-route-btn");
  const swapRouteBtn = document.getElementById("swap-route-btn");
  const clearRouteBtn = document.getElementById("clear-route-btn");
  const routeResultBox = document.getElementById("route-result");
  const facilityInfoBox = document.getElementById("facility-info-content");
  const resetViewBtn = document.getElementById("reset-view-btn");
  const togglePathsBtn = document.getElementById("toggle-paths-btn");

  /**
   * Initialize Leaflet map, OpenStreetMap tile layer, markers, and URL query state.
   */
  function initMap() {
    if (typeof L === "undefined") {
      showToast("Map library failed to load. Please check your internet connection.", "error");
      return;
    }

    locations = getCampusLocations();

    map = L.map("campus-map", {
      center: CAMPUS_CONFIG.center,
      zoom: CAMPUS_CONFIG.defaultZoom,
      minZoom: CAMPUS_CONFIG.minZoom,
      maxZoom: CAMPUS_CONFIG.maxZoom,
      zoomControl: true
    });

    // OpenStreetMap Standard Tile Layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);

    walkwayLayerGroup = L.layerGroup().addTo(map);
    routeLayerGroup = L.layerGroup().addTo(map);

    renderWalkwayNetwork();
    renderFacilityMarkers();
    populateRouteSelectors();
    bindEvents();
    handleUrlParameters();
  }

  /**
   * Draw the campus pedestrian walkway network on the map for visual clarity.
   */
  function renderWalkwayNetwork() {
    walkwayLayerGroup.clearLayers();
    WALKING_GRAPH.edges.forEach(([fromId, toId]) => {
      const a = WALKING_GRAPH.nodes[fromId];
      const b = WALKING_GRAPH.nodes[toId];
      if (!a || !b) return;
      L.polyline(
        [
          [a.lat, a.lng],
          [b.lat, b.lng]
        ],
        {
          color: "#64748b",
          weight: 3,
          opacity: 0.45,
          dashArray: "6, 6"
        }
      ).addTo(walkwayLayerGroup);
    });
  }

  /**
   * Create a custom category-colored pin DivIcon for each facility.
   */
  function createFacilityIcon(category) {
    const meta = getCategoryMeta(category);
    return L.divIcon({
      className: "custom-campus-marker",
      html: `<div class="campus-marker-pin" style="background:${meta.color};"><span>${meta.icon}</span></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -34]
    });
  }

  /**
   * Render all campus location markers onto the Leaflet map.
   */
  function renderFacilityMarkers() {
    markersById = {};
    locations.forEach((loc) => {
      const marker = L.marker([loc.lat, loc.lng], {
        icon: createFacilityIcon(loc.category),
        title: loc.name
      }).addTo(map);

      marker.bindPopup(`
        <div style="min-width:170px;">
          <strong style="font-size:14px;">${escapeHtml(loc.name)}</strong><br/>
          <span style="font-size:12px; color:#475569;">${escapeHtml(loc.buildingCode || loc.category)}</span>
        </div>
      `);

      marker.on("click", () => {
        showFacilityDetails(loc);
      });

      markersById[loc.id] = marker;
    });
  }

  /**
   * Populate the Start and Destination dropdowns.
   */
  function populateRouteSelectors() {
    const optionsHtml = [
      '<option value="">-- Select a campus location --</option>',
      ...locations.map(
        (loc) =>
          `<option value="${escapeHtml(loc.id)}">${escapeHtml(loc.name)} (${escapeHtml(
            loc.buildingCode || loc.category
          )})</option>`
      )
    ].join("");

    startSelect.innerHTML = optionsHtml;
    endSelect.innerHTML = optionsHtml;
  }

  /**
   * Display detailed facility information in the sidebar panel.
   */
  function showFacilityDetails(loc) {
    const meta = getCategoryMeta(loc.category);
    const servicesHtml = (loc.services || [])
      .map((s) => `<span class="service-tag">${escapeHtml(s)}</span>`)
      .join("");

    facilityInfoBox.classList.remove("info-placeholder");
    facilityInfoBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
        <span class="category-badge" style="background:${meta.bg}; color:${meta.color};">
          ${meta.icon} ${meta.label}
        </span>
        <span class="building-code">${escapeHtml(loc.buildingCode || "")}</span>
      </div>
      <h4 style="margin:0 0 6px; font-size:1.08rem;">${escapeHtml(loc.name)}</h4>
      <p style="margin:0 0 10px; font-size:0.86rem; color:#475569;">${escapeHtml(
        loc.description
      )}</p>
      <div class="facility-details-box" style="margin-bottom:10px;">
        <div><strong>Location:</strong> ${escapeHtml(loc.locationDetails || "Main Campus")}</div>
        <div><strong>Timings:</strong> ${escapeHtml(loc.timings || "Campus Hours")}</div>
        <div><strong>Coordinates:</strong> ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}</div>
      </div>
      <div style="margin-bottom:12px;">
        <div style="font-size:0.78rem; font-weight:600; color:#475569; margin-bottom:5px;">
          Available Services
        </div>
        <div class="services-list">${servicesHtml || "<span class='service-tag'>General Access</span>"}</div>
      </div>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn btn-outline btn-sm" style="flex:1;" id="btn-set-start">
          Set as Start
        </button>
        <button type="button" class="btn btn-primary btn-sm" style="flex:1;" id="btn-set-end">
          Navigate Here
        </button>
      </div>
    `;

    document.getElementById("btn-set-start")?.addEventListener("click", () => {
      startSelect.value = loc.id;
      showToast(`Starting point set to ${loc.name}`, "info");
    });

    document.getElementById("btn-set-end")?.addEventListener("click", () => {
      endSelect.value = loc.id;
      if (startSelect.value && startSelect.value !== loc.id) {
        computeAndRenderRoute();
      } else {
        showToast(`Destination set to ${loc.name}. Select a starting location.`, "info");
      }
    });
  }

  /**
   * Focus the map on a specific location by ID and open its popup & details.
   */
  function focusLocation(locationId) {
    const loc = locations.find((l) => l.id === locationId);
    if (!loc) {
      showToast("Selected location could not be found.", "error");
      return;
    }
    map.flyTo([loc.lat, loc.lng], 18, { duration: 0.7 });
    const marker = markersById[loc.id];
    if (marker) {
      marker.openPopup();
    }
    showFacilityDetails(loc);
  }

  /**
   * Find the nearest walkway graph node to any lat/lng coordinate.
   * Ensures admin-added locations seamlessly connect to the walking network.
   */
  function findNearestWalkwayNode(lat, lng) {
    let bestId = null;
    let bestDist = Infinity;
    Object.entries(WALKING_GRAPH.nodes).forEach(([nodeId, node]) => {
      const d = haversineDistanceMeters(lat, lng, node.lat, node.lng);
      if (d < bestDist) {
        bestDist = d;
        bestId = nodeId;
      }
    });
    return bestId;
  }

  /**
   * Resolve a facility's entry node in the walking graph.
   */
  function getEntryNodeId(loc) {
    if (loc.nodeId && WALKING_GRAPH.nodes[loc.nodeId]) {
      return loc.nodeId;
    }
    return findNearestWalkwayNode(loc.lat, loc.lng);
  }

  /**
   * Dijkstra's Shortest-Path Algorithm over WALKING_GRAPH.
   * Returns an ordered array of node IDs from startNodeId to endNodeId.
   */
  function dijkstraShortestPath(startNodeId, endNodeId) {
    const nodes = WALKING_GRAPH.nodes;
    const adj = {};
    Object.keys(nodes).forEach((id) => {
      adj[id] = [];
    });

    WALKING_GRAPH.edges.forEach(([u, v]) => {
      if (!nodes[u] || !nodes[v]) return;
      const dist = haversineDistanceMeters(nodes[u].lat, nodes[u].lng, nodes[v].lat, nodes[v].lng);
      adj[u].push({ to: v, weight: dist });
      adj[v].push({ to: u, weight: dist });
    });

    const distances = {};
    const previous = {};
    const unvisited = new Set(Object.keys(nodes));

    Object.keys(nodes).forEach((id) => {
      distances[id] = Infinity;
      previous[id] = null;
    });
    distances[startNodeId] = 0;

    while (unvisited.size > 0) {
      let current = null;
      let smallest = Infinity;
      unvisited.forEach((id) => {
        if (distances[id] < smallest) {
          smallest = distances[id];
          current = id;
        }
      });

      if (current === null || current === endNodeId || smallest === Infinity) {
        break;
      }

      unvisited.delete(current);

      adj[current].forEach((neighbor) => {
        if (!unvisited.has(neighbor.to)) return;
        const alt = distances[current] + neighbor.weight;
        if (alt < distances[neighbor.to]) {
          distances[neighbor.to] = alt;
          previous[neighbor.to] = current;
        }
      });
    }

    const path = [];
    let curr = endNodeId;
    while (curr) {
      path.unshift(curr);
      curr = previous[curr];
    }

    if (path[0] !== startNodeId) {
      return null;
    }
    return path;
  }

  /**
   * Compute compass bearing (0-360 deg) between two lat/lng points.
   */
  function getBearing(lat1, lng1, lat2, lng2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const toDeg = (r) => (r * 180) / Math.PI;
    const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
    const x =
      Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
      Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  function bearingToCardinal(deg) {
    const dirs = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function getTurnInstruction(prevBearing, nextBearing) {
    const diff = ((nextBearing - prevBearing + 540) % 360) - 180;
    if (Math.abs(diff) < 25) return "Continue straight";
    if (diff >= 25 && diff < 135) return "Turn right";
    if (diff <= -25 && diff > -135) return "Turn left";
    return "Turn around";
  }

  /**
   * Compute and render the walking route between selected Start and Destination.
   */
  function computeAndRenderRoute() {
    const startId = startSelect.value;
    const endId = endSelect.value;

    if (!startId || !endId) {
      showToast("Please select both a starting location and a destination.", "error");
      return;
    }

    if (startId === endId) {
      showToast("Starting location and destination cannot be the same.", "error");
      return;
    }

    const startLoc = locations.find((l) => l.id === startId);
    const endLoc = locations.find((l) => l.id === endId);
    if (!startLoc || !endLoc) {
      showToast("Invalid location selection.", "error");
      return;
    }

    const startNodeId = getEntryNodeId(startLoc);
    const endNodeId = getEntryNodeId(endLoc);
    const nodePath = dijkstraShortestPath(startNodeId, endNodeId);

    if (!nodePath || nodePath.length === 0) {
      showToast("No walking path found between the selected locations.", "error");
      return;
    }

    // Build full coordinate path: Start Building -> Entry Node -> ... -> Exit Node -> Destination Building
    const waypoints = [{ lat: startLoc.lat, lng: startLoc.lng, label: startLoc.name, isBuilding: true }];
    nodePath.forEach((nid) => {
      const n = WALKING_GRAPH.nodes[nid];
      waypoints.push({ lat: n.lat, lng: n.lng, label: n.name, isBuilding: false });
    });
    waypoints.push({ lat: endLoc.lat, lng: endLoc.lng, label: endLoc.name, isBuilding: true });

    // Remove consecutive duplicate coordinates
    const cleanPoints = waypoints.filter((pt, idx) => {
      if (idx === 0) return true;
      const prev = waypoints[idx - 1];
      return haversineDistanceMeters(prev.lat, prev.lng, pt.lat, pt.lng) > 1.5;
    });

    // Calculate total distance & build turn-by-turn directions
    let totalDistance = 0;
    const steps = [];
    let prevBearing = null;

    steps.push(`Exit <strong>${escapeHtml(startLoc.name)}</strong> onto the campus walkway.`);

    for (let i = 0; i < cleanPoints.length - 1; i++) {
      const p1 = cleanPoints[i];
      const p2 = cleanPoints[i + 1];
      const segDist = haversineDistanceMeters(p1.lat, p1.lng, p2.lat, p2.lng);
      totalDistance += segDist;

      const bearing = getBearing(p1.lat, p1.lng, p2.lat, p2.lng);
      const cardinal = bearingToCardinal(bearing);

      if (i === cleanPoints.length - 2 && p2.isBuilding) {
        steps.push(
          `Walk ${formatDistance(segDist)} ${cardinal} to arrive at <strong>${escapeHtml(
            endLoc.name
          )}</strong>.`
        );
      } else if (prevBearing === null) {
        steps.push(
          `Head <strong>${cardinal}</strong> toward ${escapeHtml(p2.label)} (${formatDistance(
            segDist
          )}).`
        );
      } else {
        const turn = getTurnInstruction(prevBearing, bearing);
        steps.push(
          `${turn} at ${escapeHtml(p1.label)} and walk ${formatDistance(
            segDist
          )} ${cardinal} toward ${escapeHtml(p2.label)}.`
        );
      }
      prevBearing = bearing;
    }

    // Draw route on Leaflet map
    routeLayerGroup.clearLayers();
    const latLngs = cleanPoints.map((p) => [p.lat, p.lng]);

    // Outer glow polyline
    L.polyline(latLngs, {
      color: "#93c5fd",
      weight: 10,
      opacity: 0.7
    }).addTo(routeLayerGroup);

    // Main route polyline
    const routeLine = L.polyline(latLngs, {
      color: "#1a73e8",
      weight: 5,
      opacity: 0.95
    }).addTo(routeLayerGroup);

    // Start & Destination badges on route
    L.circleMarker([startLoc.lat, startLoc.lng], {
      radius: 8,
      fillColor: "#16a34a",
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1
    })
      .bindTooltip(`Start: ${startLoc.name}`, { direction: "top" })
      .addTo(routeLayerGroup);

    L.circleMarker([endLoc.lat, endLoc.lng], {
      radius: 8,
      fillColor: "#dc2626",
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1
    })
      .bindTooltip(`Destination: ${endLoc.name}`, { direction: "top" })
      .addTo(routeLayerGroup);

    map.fitBounds(routeLine.getBounds(), { padding: [55, 55] });

    // Render summary & turn-by-turn directions in sidebar
    routeResultBox.style.display = "block";
    routeResultBox.innerHTML = `
      <div class="route-metrics">
        <div>
          <div class="route-metric-value">${formatDistance(totalDistance)}</div>
          <div class="route-metric-label">Walking Distance</div>
        </div>
        <div style="text-align:right;">
          <div class="route-metric-value">${formatWalkingTime(totalDistance)}</div>
          <div class="route-metric-label">Estimated Time</div>
        </div>
      </div>
      <ol class="directions-list">
        ${steps
          .map(
            (step, idx) => `
          <li class="direction-step">
            <span class="step-badge">${idx + 1}</span>
            <span>${step}</span>
          </li>
        `
          )
          .join("")}
      </ol>
    `;

    showFacilityDetails(endLoc);
    showToast(`Route ready: ${formatDistance(totalDistance)} (${formatWalkingTime(totalDistance)})`, "success");
  }

  /**
   * Clear active route from map and sidebar.
   */
  function clearRoute() {
    routeLayerGroup.clearLayers();
    routeResultBox.style.display = "none";
    routeResultBox.innerHTML = "";
    startSelect.value = "";
    endSelect.value = "";
  }

  /**
   * Bind UI event listeners.
   */
  function bindEvents() {
    findRouteBtn.addEventListener("click", computeAndRenderRoute);
    clearRouteBtn.addEventListener("click", clearRoute);

    swapRouteBtn.addEventListener("click", () => {
      const temp = startSelect.value;
      startSelect.value = endSelect.value;
      endSelect.value = temp;
      if (startSelect.value && endSelect.value) {
        computeAndRenderRoute();
      }
    });

    resetViewBtn.addEventListener("click", () => {
      map.flyTo(CAMPUS_CONFIG.center, CAMPUS_CONFIG.defaultZoom, { duration: 0.6 });
    });

    togglePathsBtn.addEventListener("click", () => {
      walkwaysVisible = !walkwaysVisible;
      if (walkwaysVisible) {
        map.addLayer(walkwayLayerGroup);
        togglePathsBtn.textContent = "🦶 Hide Walkways";
      } else {
        map.removeLayer(walkwayLayerGroup);
        togglePathsBtn.textContent = "🦶 Show Walkways";
      }
    });

    // Live search suggestions on map page
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        suggestionsBox.innerHTML = "";
        suggestionsBox.classList.remove("visible");
        return;
      }

      const matches = locations
        .filter(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.category.toLowerCase().includes(q) ||
            (l.buildingCode && l.buildingCode.toLowerCase().includes(q)) ||
            (l.services && l.services.some((s) => s.toLowerCase().includes(q)))
        )
        .slice(0, 6);

      if (matches.length === 0) {
        suggestionsBox.innerHTML = `<div class="suggestion-empty">No matching campus location found.</div>`;
      } else {
        suggestionsBox.innerHTML = matches
          .map((loc) => {
            const meta = getCategoryMeta(loc.category);
            return `
              <button type="button" class="suggestion-item" data-id="${escapeHtml(loc.id)}" style="width:100%; border-left:none; border-right:none; border-top:none; background:#fff; text-align:left; cursor:pointer;">
                <span class="suggestion-icon">${meta.icon}</span>
                <span class="suggestion-text">
                  <strong>${escapeHtml(loc.name)}</strong>
                  <small>${escapeHtml(loc.buildingCode || loc.category)}</small>
                </span>
                <span class="suggestion-action">Locate</span>
              </button>
            `;
          })
          .join("");
      }
      suggestionsBox.classList.add("visible");
    });

    suggestionsBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-id]");
      if (!btn) return;
      const id = btn.dataset.id;
      suggestionsBox.classList.remove("visible");
      searchInput.value = "";
      focusLocation(id);
    });

    document.addEventListener("click", (e) => {
      if (!searchInput.contains(e.target) && !suggestionsBox.contains(e.target)) {
        suggestionsBox.classList.remove("visible");
      }
    });
  }

  /**
   * Handle URL query parameters (?focus=, ?to=, ?search=).
   */
  function handleUrlParameters() {
    const params = new URLSearchParams(window.location.search);
    const focusId = params.get("focus");
    const toId = params.get("to");
    const searchQuery = params.get("search");

    if (focusId) {
      focusLocation(focusId);
    } else if (toId) {
      const target = locations.find((l) => l.id === toId);
      if (target) {
        endSelect.value = target.id;
        focusLocation(target.id);
        showToast(`Destination pre-selected: ${target.name}. Choose a starting point.`, "info");
      }
    } else if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const match = locations.find(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          (l.buildingCode && l.buildingCode.toLowerCase().includes(q))
      );
      if (match) {
        focusLocation(match.id);
      } else {
        searchInput.value = searchQuery;
        showToast(`No exact match for "${searchQuery}". Try another keyword.`, "error");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", initMap);
})();

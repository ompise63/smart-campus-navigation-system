/**
 * Smart Campus Navigation System - Admin Panel Controller
 * ========================================================
 * Handles administrator authentication, CRUD operations for campus
 * locations in LocalStorage, and an interactive Leaflet coordinate picker.
 */

(function () {
  const DEMO_PASSCODE = "admin123";

  const authGate = document.getElementById("admin-auth-gate");
  const dashboard = document.getElementById("admin-dashboard");
  const headerActions = document.getElementById("admin-header-actions");
  const loginForm = document.getElementById("admin-login-form");
  const passcodeInput = document.getElementById("admin-passcode");
  const logoutBtn = document.getElementById("admin-logout-btn");
  const resetDefaultsBtn = document.getElementById("reset-defaults-btn");

  const form = document.getElementById("location-form");
  const formTitle = document.getElementById("form-title");
  const idInput = document.getElementById("loc-id");
  const nameInput = document.getElementById("loc-name");
  const categoryInput = document.getElementById("loc-category");
  const codeInput = document.getElementById("loc-code");
  const detailsInput = document.getElementById("loc-details");
  const timingsInput = document.getElementById("loc-timings");
  const descInput = document.getElementById("loc-description");
  const servicesInput = document.getElementById("loc-services");
  const latInput = document.getElementById("loc-lat");
  const lngInput = document.getElementById("loc-lng");
  const featuredInput = document.getElementById("loc-featured");
  const saveBtn = document.getElementById("save-loc-btn");
  const cancelEditBtn = document.getElementById("cancel-edit-btn");

  const tableSearch = document.getElementById("admin-table-search");
  const tableBody = document.getElementById("admin-locations-tbody");
  const countEl = document.getElementById("admin-loc-count");

  let pickerMap = null;
  let pickerMarker = null;

  /**
   * Check session unlock state on page load.
   */
  function initAdmin() {
    const isUnlocked = localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === "true";
    if (isUnlocked) {
      unlockDashboard();
    }

    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (passcodeInput.value.trim() === DEMO_PASSCODE) {
        localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, "true");
        passcodeInput.value = "";
        unlockDashboard();
        showToast("Admin panel unlocked.", "success");
      } else {
        showToast("Invalid passcode. Use 'admin123' for demo access.", "error");
      }
    });

    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
      dashboard.style.display = "none";
      headerActions.style.display = "none";
      authGate.style.display = "block";
      showToast("Admin panel locked.", "info");
    });

    resetDefaultsBtn.addEventListener("click", () => {
      if (!confirm("Reset all campus locations back to the default sample dataset?")) return;
      resetCampusLocations();
      resetForm();
      renderLocationsTable();
      showToast("Campus locations reset to defaults.", "success");
    });

    form.addEventListener("submit", handleSaveLocation);
    cancelEditBtn.addEventListener("click", resetForm);
    tableSearch.addEventListener("input", renderLocationsTable);

    latInput.addEventListener("change", syncMarkerFromInputs);
    lngInput.addEventListener("change", syncMarkerFromInputs);
  }

  /**
   * Reveal dashboard and initialize mini-map coordinate picker.
   */
  function unlockDashboard() {
    authGate.style.display = "none";
    dashboard.style.display = "grid";
    headerActions.style.display = "flex";

    if (!latInput.value || !lngInput.value) {
      latInput.value = CAMPUS_CONFIG.center[0].toFixed(5);
      lngInput.value = CAMPUS_CONFIG.center[1].toFixed(5);
    }

    initPickerMap();
    renderLocationsTable();
  }

  /**
   * Initialize Leaflet mini-map for clicking to set coordinates.
   */
  function initPickerMap() {
    if (pickerMap || typeof L === "undefined") return;

    const startLat = parseFloat(latInput.value) || CAMPUS_CONFIG.center[0];
    const startLng = parseFloat(lngInput.value) || CAMPUS_CONFIG.center[1];

    pickerMap = L.map("admin-picker-map", {
      center: [startLat, startLng],
      zoom: 17
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19
    }).addTo(pickerMap);

    pickerMarker = L.marker([startLat, startLng], { draggable: true }).addTo(pickerMap);

    pickerMap.on("click", (e) => {
      const { lat, lng } = e.latlng;
      latInput.value = lat.toFixed(6);
      lngInput.value = lng.toFixed(6);
      pickerMarker.setLatLng([lat, lng]);
    });

    pickerMarker.on("dragend", () => {
      const pos = pickerMarker.getLatLng();
      latInput.value = pos.lat.toFixed(6);
      lngInput.value = pos.lng.toFixed(6);
    });

    setTimeout(() => pickerMap.invalidateSize(), 150);
  }

  function syncMarkerFromInputs() {
    if (!pickerMap || !pickerMarker) return;
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      pickerMarker.setLatLng([lat, lng]);
      pickerMap.panTo([lat, lng]);
    }
  }

  /**
   * Handle Add or Update location form submission.
   */
  function handleSaveLocation(e) {
    e.preventDefault();

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);

    if (!name || !description) {
      showToast("Facility name and description are required.", "error");
      return;
    }

    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      showToast("Please enter valid latitude and longitude coordinates.", "error");
      return;
    }

    const services = servicesInput.value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const locations = getCampusLocations();
    const editingId = idInput.value.trim();

    if (editingId) {
      const idx = locations.findIndex((l) => l.id === editingId);
      if (idx === -1) {
        showToast("Location not found for editing.", "error");
        return;
      }
      locations[idx] = {
        ...locations[idx],
        name,
        category: categoryInput.value,
        buildingCode: codeInput.value.trim() || "Campus Block",
        locationDetails: detailsInput.value.trim() || "Main Campus",
        timings: timingsInput.value.trim() || "8:00 AM – 6:00 PM",
        description,
        services,
        lat,
        lng,
        featured: featuredInput.checked
      };
      saveCampusLocations(locations);
      showToast(`Updated "${name}".`, "success");
    } else {
      const newLoc = {
        id: "loc-" + Date.now(),
        name,
        category: categoryInput.value,
        buildingCode: codeInput.value.trim() || "Campus Block",
        locationDetails: detailsInput.value.trim() || "Main Campus",
        timings: timingsInput.value.trim() || "8:00 AM – 6:00 PM",
        description,
        services,
        lat,
        lng,
        featured: featuredInput.checked
      };
      locations.push(newLoc);
      saveCampusLocations(locations);
      showToast(`Added "${name}" to campus map.`, "success");
    }

    resetForm();
    renderLocationsTable();
  }

  /**
   * Populate the form to edit an existing campus location.
   */
  function startEditLocation(id) {
    const locations = getCampusLocations();
    const loc = locations.find((l) => l.id === id);
    if (!loc) return;

    idInput.value = loc.id;
    nameInput.value = loc.name;
    categoryInput.value = loc.category;
    codeInput.value = loc.buildingCode || "";
    detailsInput.value = loc.locationDetails || "";
    timingsInput.value = loc.timings || "";
    descInput.value = loc.description || "";
    servicesInput.value = (loc.services || []).join(", ");
    latInput.value = loc.lat;
    lngInput.value = loc.lng;
    featuredInput.checked = Boolean(loc.featured);

    formTitle.textContent = `✏️ Edit: ${loc.name}`;
    saveBtn.textContent = "Update Location";
    cancelEditBtn.style.display = "inline-flex";

    syncMarkerFromInputs();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /**
   * Delete a campus location by ID.
   */
  function deleteLocation(id) {
    const locations = getCampusLocations();
    const target = locations.find((l) => l.id === id);
    if (!target) return;

    if (!confirm(`Delete "${target.name}" from the campus navigation system?`)) return;

    const updated = locations.filter((l) => l.id !== id);
    saveCampusLocations(updated);

    if (idInput.value === id) {
      resetForm();
    }
    renderLocationsTable();
    showToast(`Deleted "${target.name}".`, "info");
  }

  /**
   * Reset form back to Add mode.
   */
  function resetForm() {
    form.reset();
    idInput.value = "";
    formTitle.textContent = "➕ Add New Campus Location";
    saveBtn.textContent = "Save Location";
    cancelEditBtn.style.display = "none";
    latInput.value = CAMPUS_CONFIG.center[0].toFixed(5);
    lngInput.value = CAMPUS_CONFIG.center[1].toFixed(5);
    syncMarkerFromInputs();
  }

  /**
   * Render the locations management table.
   */
  function renderLocationsTable() {
    const locations = getCampusLocations();
    const q = tableSearch.value.trim().toLowerCase();

    const filtered = locations.filter(
      (l) =>
        !q ||
        l.name.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        (l.buildingCode && l.buildingCode.toLowerCase().includes(q))
    );

    countEl.textContent = String(locations.length);

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">
            No matching campus locations found.
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map((loc) => {
        const meta = getCategoryMeta(loc.category);
        return `
          <tr>
            <td>
              <strong>${escapeHtml(loc.name)}</strong><br />
              <small style="color:var(--text-muted);">${escapeHtml(loc.buildingCode || "")}</small>
            </td>
            <td>
              <span class="category-badge" style="background:${meta.bg}; color:${meta.color};">
                ${meta.icon} ${meta.label}
              </span>
            </td>
            <td style="font-family:monospace; font-size:0.8rem;">
              ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}
            </td>
            <td>
              <div class="table-actions">
                <a href="map.html?focus=${encodeURIComponent(loc.id)}" class="btn btn-outline btn-sm" title="View on Map">
                  🗺️
                </a>
                <button type="button" class="btn btn-outline btn-sm btn-edit" data-id="${escapeHtml(loc.id)}">
                  Edit
                </button>
                <button type="button" class="btn btn-danger btn-sm btn-delete" data-id="${escapeHtml(loc.id)}">
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    tableBody.querySelectorAll(".btn-edit").forEach((btn) => {
      btn.addEventListener("click", () => startEditLocation(btn.dataset.id));
    });
    tableBody.querySelectorAll(".btn-delete").forEach((btn) => {
      btn.addEventListener("click", () => deleteLocation(btn.dataset.id));
    });
  }

  document.addEventListener("DOMContentLoaded", initAdmin);
})();

/**
 * app.js — Main application controller
 * Implements Algorithm 3.1 (HospitalProximitySearch) and
 * Algorithm 3.2 (EmergencyRouteComputation) on the client side.
 */

const AppModule = (() => {

  // ── State ───────────────────────────────────────────────────────────────
  let userCoords = null;       // { lat, lon }
  let hospitals = [];          // current result set
  let selectedHospital = null; // hospital being routed to

  // ── DOM refs ────────────────────────────────────────────────────────────
  const $locateBtn       = document.getElementById('locate-btn');
  const $hospitalList    = document.getElementById('hospital-list');
  const $hospitalPanel   = document.getElementById('hospital-list-panel');
  const $routePanel      = document.getElementById('route-panel');
  const $statusBar       = document.getElementById('status-bar');
  const $placeholder     = document.getElementById('placeholder-msg');
  const $loading         = document.getElementById('loading-overlay');
  const $loadingText     = document.getElementById('loading-text');
  const $toast           = document.getElementById('toast');
  const $routeHospName   = document.getElementById('route-hospital-name');
  const $routeSummary    = document.getElementById('route-summary');
  const $routeSteps      = document.getElementById('route-steps');
  const $filterType      = document.getElementById('filter-type');
  const $filterRadius    = document.getElementById('filter-radius');
  const $manualAddr      = document.getElementById('manual-address');

  // ── Init ────────────────────────────────────────────────────────────────
  function init() {
    MapModule.init();

    $filterType.addEventListener('change', () => {
      if (userCoords) fetchNearbyHospitals(userCoords.lat, userCoords.lon);
    });
    $filterRadius.addEventListener('change', () => {
      if (userCoords) fetchNearbyHospitals(userCoords.lat, userCoords.lon);
    });
    $manualAddr.addEventListener('keydown', e => {
      if (e.key === 'Enter') geocodeAddress();
    });
  }

  // ── Algorithm 3.1: HospitalProximitySearch (client entry point) ─────────
  function locateUser() {
    if (!navigator.geolocation) {
      showStatus('Geolocation is not supported by your browser. Please enter an address manually.', 'error');
      return;
    }

    showLoading('Detecting your location…');
    $locateBtn.disabled = true;

    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        userCoords = { lat, lon };
        MapModule.setUserLocation(lat, lon);
        hideLoading();
        $locateBtn.disabled = false;
        fetchNearbyHospitals(lat, lon);
      },
      err => {
        hideLoading();
        $locateBtn.disabled = false;
        const msg = err.code === 1
          ? 'Location access denied. Enter your address in the field below.'
          : 'Could not get your location. Enter your address below.';
        showStatus(msg, 'error');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }

  async function geocodeAddress() {
    const address = $manualAddr.value.trim();
    if (!address) return;

    showLoading('Geocoding address…');

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      const data = await res.json();

      if (!data.length) {
        hideLoading();
        showStatus('Address not found. Try a more specific query.', 'error');
        return;
      }

      const { lat, lon } = data[0];
      userCoords = { lat: parseFloat(lat), lon: parseFloat(lon) };
      MapModule.setUserLocation(userCoords.lat, userCoords.lon);
      hideLoading();
      fetchNearbyHospitals(userCoords.lat, userCoords.lon);
    } catch {
      hideLoading();
      showStatus('Geocoding failed. Check your connection and try again.', 'error');
    }
  }

  async function fetchNearbyHospitals(lat, lon) {
    const type   = $filterType.value;
    const radius = $filterRadius.value;

    showLoading('Searching for nearby hospitals…');
    clearHospitalList();

    try {
      const params = new URLSearchParams({ lat, lon, radius });
      if (type !== 'all') params.set('type', type);

      const res = await fetch(`/api/hospitals/nearby?${params}`);
      const data = await res.json();

      hideLoading();

      if (!res.ok) {
        showStatus(data.error || 'Failed to fetch hospitals.', 'error');
        return;
      }

      hospitals = data.hospitals || [];

      if (!hospitals.length) {
        showStatus(data.message || 'No hospitals found in this area.', 'error');
        $placeholder.classList.remove('hidden');
        $placeholder.textContent = data.message || 'No hospitals found. Try increasing the search radius.';
        return;
      }

      $placeholder.classList.add('hidden');
      showStatus(`Found ${hospitals.length} hospital${hospitals.length > 1 ? 's' : ''} within ${radius} km`, 'success');
      renderHospitalList(hospitals);
      MapModule.renderHospitalMarkers(hospitals);
    } catch {
      hideLoading();
      showStatus('Network error. Please check your connection.', 'error');
    }
  }

  function renderHospitalList(list) {
    $hospitalList.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'results-header';
    header.innerHTML = `<span>${list.length} hospital${list.length > 1 ? 's' : ''} found</span>
                        <span>${$filterRadius.value} km radius</span>`;
    $hospitalList.appendChild(header);

    list.forEach(h => {
      const card = document.createElement('div');
      card.className = 'hospital-card';
      card.setAttribute('role', 'listitem');
      card.dataset.id = h.hospital_id;

      const eta = h.eta_minutes ? `<span class="eta-badge">&#128337; ~${h.eta_minutes} min</span>` : '';
      const dist = h.distance_km ? `<span class="dist-label">${h.distance_km} km away</span>` : '';
      const hrs24 = h.is_24hrs ? '<span class="hours-badge">24/7</span>' : '';
      const specs = h.specialties && h.specialties.length
        ? `<div class="card-specialties">&#x2605; ${h.specialties.slice(0, 4).join(' &bull; ')}${h.specialties.length > 4 ? ' &hellip;' : ''}</div>`
        : '';

      card.innerHTML = `
        <div class="card-top">
          <span class="card-name">${escHtml(h.name)}</span>
          <span class="type-badge badge-${h.hospital_type}">${capitalize(h.hospital_type)}</span>
        </div>
        <div class="card-meta">
          <span>&#128205; ${escHtml(h.address)}</span>
          <span>&#128222; ${escHtml(h.phone)}</span>
        </div>
        <div class="card-info-row">
          ${eta}
          ${dist}
          ${hrs24}
        </div>
        ${specs}
        <button class="btn-route" onclick="AppModule.getRoute(${JSON.stringify(h).replace(/"/g, '&quot;')})">
          &#128205; Get Route
        </button>
      `;

      card.addEventListener('click', e => {
        if (e.target.classList.contains('btn-route')) return;
        onMarkerClick(h);
      });

      $hospitalList.appendChild(card);
    });
  }

  // ── Algorithm 3.2: EmergencyRouteComputation (client entry point) ───────
  async function getRoute(hospital) {
    if (!userCoords) {
      showToast('Please locate yourself first.', 'error');
      return;
    }

    selectedHospital = hospital;
    showLoading('Computing emergency route…');

    try {
      const params = new URLSearchParams({
        originLat: userCoords.lat,
        originLon: userCoords.lon,
        destLat:   hospital.latitude,
        destLon:   hospital.longitude
      });

      const res = await fetch(`/api/routing/route?${params}`);
      const data = await res.json();

      hideLoading();

      if (!res.ok) {
        showToast(data.error || 'Route computation failed.', 'error');
        return;
      }

      MapModule.drawRoute(data.geometry);
      MapModule.highlightMarker(hospital.hospital_id);
      renderRoutePanel(data, hospital);
    } catch {
      hideLoading();
      showToast('Network error computing route. Please try again.', 'error');
    }
  }

  function renderRoutePanel(routeData, hospital) {
    $routeHospName.textContent = hospital.name;

    $routeSummary.innerHTML = `
      <div class="route-stat">
        <span class="value">${routeData.duration_min}</span>
        <span class="label">min drive</span>
      </div>
      <div class="route-stat">
        <span class="value">${routeData.distance_km}</span>
        <span class="label">km total</span>
      </div>
    `;

    $routeSteps.innerHTML = '';
    routeData.instructions.forEach((step, i) => {
      const li = document.createElement('li');
      const distText = step.distance_m >= 1000
        ? `${(step.distance_m / 1000).toFixed(1)} km`
        : `${step.distance_m} m`;
      li.innerHTML = `
        <span class="step-num">${i + 1}</span>
        <span class="step-text">${escHtml(step.instruction)}
          <span class="step-dist">${distText}</span>
        </span>
      `;
      $routeSteps.appendChild(li);
    });

    // Switch panels
    $hospitalPanel.classList.add('hidden');
    $routePanel.classList.remove('hidden');

    // Highlight selected card
    document.querySelectorAll('.hospital-card').forEach(c => c.classList.remove('selected'));
    const card = document.querySelector(`.hospital-card[data-id="${hospital.hospital_id}"]`);
    if (card) card.classList.add('selected');
  }

  function clearRoute() {
    MapModule.clearRoute();
    MapModule.renderHospitalMarkers(hospitals);
    $routePanel.classList.add('hidden');
    $hospitalPanel.classList.remove('hidden');
    selectedHospital = null;
  }

  function onMarkerClick(hospital) {
    MapModule.panTo(hospital.latitude, hospital.longitude, 15);
    MapModule.highlightMarker(hospital.hospital_id);

    const card = document.querySelector(`.hospital-card[data-id="${hospital.hospital_id}"]`);
    if (card) {
      document.querySelectorAll('.hospital-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // ── UI helpers ──────────────────────────────────────────────────────────
  function clearHospitalList() {
    $hospitalList.innerHTML = '';
    $placeholder.classList.add('hidden');
    $routePanel.classList.add('hidden');
    $hospitalPanel.classList.remove('hidden');
    MapModule.clearHospitalMarkers();
    MapModule.clearRoute();
  }

  function showLoading(text = 'Loading…') {
    $loadingText.textContent = text;
    $loading.classList.remove('hidden');
  }
  function hideLoading() {
    $loading.classList.add('hidden');
  }

  function showStatus(msg, type = '') {
    $statusBar.textContent = msg;
    $statusBar.className = `status-bar${type ? ' ' + type : ''}`;
    $statusBar.classList.remove('hidden');
  }

  let toastTimer = null;
  function showToast(msg, type = '') {
    $toast.textContent = msg;
    $toast.className = `toast${type ? ' ' + type : ''}`;
    $toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $toast.classList.add('hidden'), 3500);
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

  // ── Bootstrap ───────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', init);

  return { locateUser, geocodeAddress, getRoute, onMarkerClick, clearRoute, showToast };
})();

// Global bindings for inline HTML handlers
function locateUser()     { AppModule.locateUser(); }
function geocodeAddress() { AppModule.geocodeAddress(); }
function clearRoute()     { AppModule.clearRoute(); }

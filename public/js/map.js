/**
 * map.js — Leaflet.js map module
 * Manages all map rendering: tiles, markers, route polyline.
 */

const MapModule = (() => {
  let map = null;
  let userMarker = null;
  let hospitalMarkers = [];
  let routeLayer = null;

  const NIGERIA_CENTER = [9.0820, 8.6753];
  const NIGERIA_ZOOM = 6;
  const CITY_ZOOM = 14;

  function init() {
    map = L.map('map', {
      center: NIGERIA_CENTER,
      zoom: NIGERIA_ZOOM,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    return map;
  }

  function setUserLocation(lat, lon) {
    const latlng = [lat, lon];

    if (userMarker) {
      userMarker.setLatLng(latlng);
    } else {
      const userIcon = L.divIcon({
        className: '',
        html: '<div class="user-marker-icon"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
      userMarker = L.marker(latlng, { icon: userIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindTooltip('Your Location', { permanent: false, direction: 'top' });
    }

    map.setView(latlng, CITY_ZOOM);
  }

  function renderHospitalMarkers(hospitals) {
    clearHospitalMarkers();

    hospitals.forEach(hospital => {
      const icon = L.divIcon({
        className: '',
        html: '<div class="hospital-marker-icon">+</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 28]
      });

      const marker = L.marker([hospital.latitude, hospital.longitude], { icon })
        .addTo(map)
        .bindPopup(buildPopupHtml(hospital), { maxWidth: 240 });

      marker.hospitalId = hospital.hospital_id;

      marker.on('click', () => {
        AppModule.onMarkerClick(hospital);
      });

      hospitalMarkers.push(marker);
    });

    // Fit bounds to show user + all hospitals
    if (hospitals.length > 0 && userMarker) {
      const group = L.featureGroup([userMarker, ...hospitalMarkers]);
      map.fitBounds(group.getBounds().pad(0.1));
    }
  }

  function buildPopupHtml(h) {
    const eta = h.eta_minutes ? `~${h.eta_minutes} min drive` : `${h.distance_km} km away`;
    return `
      <div class="popup-name">${escHtml(h.name)}</div>
      <div class="popup-type">${capitalize(h.hospital_type)} Hospital</div>
      <div class="popup-phone">&#128222; ${escHtml(h.phone)}</div>
      <div class="popup-type" style="margin-top:4px;">${eta}</div>
      <button class="popup-btn" onclick="AppModule.getRoute(${JSON.stringify(h)})">
        &#128205; Get Route
      </button>
    `;
  }

  function highlightMarker(hospitalId) {
    hospitalMarkers.forEach(m => {
      const el = m.getElement();
      if (!el) return;
      const icon = el.querySelector('.hospital-marker-icon');
      if (!icon) return;
      if (m.hospitalId === hospitalId) {
        icon.style.background = '#ef4444';
        icon.style.color = '#fff';
        icon.style.borderColor = '#ef4444';
        m.openPopup();
      } else {
        icon.style.background = '#fff';
        icon.style.color = '#ef4444';
        icon.style.borderColor = '#ef4444';
      }
    });
  }

  function drawRoute(geojsonGeometry, hospitalLatLon) {
    clearRoute();

    // Convert GeoJSON [lon, lat] to Leaflet [lat, lon]
    const latlngs = geojsonGeometry.coordinates.map(([lon, lat]) => [lat, lon]);

    routeLayer = L.polyline(latlngs, {
      color: '#f97316',
      weight: 5,
      opacity: 0.85,
      lineJoin: 'round'
    }).addTo(map);

    map.fitBounds(routeLayer.getBounds().pad(0.12));
  }

  function clearRoute() {
    if (routeLayer) {
      map.removeLayer(routeLayer);
      routeLayer = null;
    }
  }

  function clearHospitalMarkers() {
    hospitalMarkers.forEach(m => map.removeLayer(m));
    hospitalMarkers = [];
  }

  function resetView() {
    map.setView(NIGERIA_CENTER, NIGERIA_ZOOM);
  }

  function panTo(lat, lon, zoom = CITY_ZOOM) {
    map.setView([lat, lon], zoom);
  }

  // Helpers
  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function capitalize(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
  }

  return { init, setUserLocation, renderHospitalMarkers, highlightMarker, drawRoute, clearRoute, clearHospitalMarkers, resetView, panTo };
})();

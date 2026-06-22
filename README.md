# Online Hospital Locator and Emergency Routing System

A web-based application that enables users to identify nearby hospitals, access hospital information, and obtain optimised navigation routes to their chosen facility. Built as a Final Year Project (FYP) implementing GPS-based geolocation, Haversine proximity queries, and OSRM-powered emergency routing.

---

## System Requirements

| Component | Minimum version |
|-----------|----------------|
| Node.js   | 18.x LTS |
| npm       | 9.x |
| MySQL     | 5.7+ (or MySQL 8.x) |
| Browser   | Chrome 110+, Firefox 110+, Edge 110+ (or two preceding major versions) |
| OS        | Linux, macOS, or Windows 10+ |
| RAM       | 512 MB minimum (1 GB recommended) |
| Network   | Internet access required (OpenStreetMap tiles + public OSRM demo server) |

---

## Project Structure

```
Hospital-Locator/
├── server.js                  # Express application entry point
├── package.json
├── .env.example               # Environment variable template
├── config/
│   └── db.js                  # MySQL connection pool
├── routes/
│   ├── hospitals.js           # Hospital CRUD + Haversine proximity API
│   ├── routing.js             # OSRM route proxy (Algorithm 3.2)
│   └── auth.js                # JWT admin authentication
├── middleware/
│   └── auth.js                # JWT verification middleware
├── database/
│   ├── schema.sql             # DDL: hospitals, specialties, hospital_specialties, admins
│   └── seed.sql               # 20 Nigerian hospital records with specialties
├── scripts/
│   └── create-admin.js        # One-time admin account setup utility
└── public/                    # Static frontend (served by Express)
    ├── index.html             # Main locator interface (two-panel layout)
    ├── admin.html             # Protected admin dashboard
    ├── css/
    │   ├── style.css          # Main UI styles
    │   └── admin.css          # Admin dashboard styles
    └── js/
        ├── map.js             # Leaflet.js map module
        ├── app.js             # Main application controller
        └── admin.js           # Admin CRUD controller
```

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/hybridthegamer/hospital-locator.git
cd hospital-locator
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your MySQL credentials and a JWT secret:

```
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=hospital_locator
JWT_SECRET=replace_with_a_long_random_string
OSRM_URL=https://router.project-osrm.org
```

### 4. Set up the MySQL database

Open your MySQL client and run:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p hospital_locator < database/seed.sql
```

The schema creates four tables (`hospitals`, `specialties`, `hospital_specialties`, `admins`). The seed file populates 20 Nigerian hospitals across Lagos, Abuja, Enugu, Port Harcourt, Kano, Ibadan, and Anambra.

### 5. Create the first admin account

```bash
node scripts/create-admin.js admin Admin@123 admin@example.com
```

Alternatively, make a one-time POST request (blocked after the first admin is created):

```bash
curl -X POST http://localhost:3000/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123","email":"admin@example.com"}'
```

### 6. Start the server

**Development (with auto-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

The application is available at **http://localhost:3000**.  
The admin dashboard is at **http://localhost:3000/admin**.

---

## API Reference

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hospitals/nearby` | Proximity search (Haversine + OSRM ETA sort) |
| GET | `/api/hospitals/:id` | Single hospital detail |
| GET | `/api/routing/route` | Emergency route via OSRM |

**Nearby hospitals — query parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `lat` | float | required | User latitude (WGS84) |
| `lon` | float | required | User longitude (WGS84) |
| `radius` | float | 10 | Search radius in km (max 50) |
| `type` | string | all | `general`, `teaching`, `specialist`, `private`, `clinic` |

**Route — query parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `originLat` | float | User latitude |
| `originLon` | float | User longitude |
| `destLat` | float | Hospital latitude |
| `destLon` | float | Hospital longitude |

### Admin Endpoints (JWT required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Authenticate and receive JWT |
| GET | `/api/hospitals` | List all hospitals (including inactive) |
| POST | `/api/hospitals` | Create hospital record |
| PUT | `/api/hospitals/:id` | Update hospital record |
| DELETE | `/api/hospitals/:id` | Soft-deactivate hospital |

---

## Technology Stack and Justification

### Frontend — HTML5, CSS3, JavaScript (ES6+)
**Why:** The project specification explicitly requires HTML/CSS/JavaScript. Vanilla JS was chosen over a framework (React, Vue) to avoid unnecessary dependency overhead and to demonstrate fundamental web programming competency appropriate for the FYP context. HTML5 provides the `navigator.geolocation` API used for GPS-based user location detection.

### Map Rendering — Leaflet.js v1.9 + OpenStreetMap Tiles
**Why:** Leaflet.js is a lightweight (42 KB), open-source JavaScript library for interactive maps. Unlike the Google Maps JavaScript API, Leaflet requires no API key and has no usage-based billing, making it appropriate for academic projects and deployments in resource-constrained environments. OpenStreetMap tiles are freely available and provide good coverage of Nigerian road networks. The combination directly supports GIS-based hospital marker rendering, polyline route display, and the spatial visualisation requirements described in Chapter 3.

### Backend — Node.js with Express.js
**Why:** Node.js's non-blocking, event-driven I/O model is well-suited to the concurrent API request patterns of a locator application (simultaneous geolocation queries, OSRM proxy calls, and database queries). Express.js provides a minimal, flexible routing framework that maps cleanly to the three-tier architecture described in Section 3.4. The `npm` ecosystem offers mature packages for all required functions (MySQL2, bcryptjs, jsonwebtoken, axios).

### Database — MySQL with Haversine Spatial Queries
**Why:** MySQL is a mature, widely-hosted relational DBMS that supports the normalised schema design specified in Section 3.7 (hospitals, specialties, hospital_specialties, admins tables). Bounding-box pre-filtering combined with the Haversine formula (implemented as a SQL subquery expression) replicates the proximity query behaviour of PostGIS's `ST_Distance_Sphere` without requiring a spatial extension installation, simplifying hosting requirements. The schema uses `DECIMAL(10,7)` for coordinates, providing sub-centimetre precision consistent with WGS84.

### Routing Engine — OSRM (Open Source Routing Machine)
**Why:** OSRM implements contraction hierarchy (CH) routing on OpenStreetMap road network data, delivering near-instantaneous shortest-path resolution as described in Section 2.1.4. The REST API interface (`/route/v1/driving/` and `/table/v1/driving/`) maps directly to Algorithms 3.1 and 3.2 specified in Chapter 3. The public demo server (`router.project-osrm.org`) provides immediate functionality without self-hosting; the `OSRM_URL` environment variable allows substitution with a self-hosted OSRM instance for production deployment. OSRM returns GeoJSON `LineString` geometry for route polyline rendering and a `steps` array for turn-by-turn instructions.

### Geolocation — HTML5 Geolocation API
**Why:** The `navigator.geolocation.getCurrentPosition()` browser API is device-native, requires no third-party service, and delivers GPS + Wi-Fi-fused coordinates on both desktop and mobile browsers. This eliminates API key management and usage costs for the localisation function, consistent with the open-source architecture philosophy of the project. A Nominatim (OpenStreetMap) geocoding fallback is provided for users who deny GPS permission.

### Authentication — JSON Web Tokens (JWT)
**Why:** JWT provides stateless, scalable session management for the admin interface without requiring server-side session storage. The `jsonwebtoken` library generates signed tokens with configurable expiry (8 hours), and the `bcryptjs` library ensures password hashes use bcrypt with cost factor 12, meeting the security requirement that plaintext passwords are never stored.

---

## Algorithms Implemented

### Algorithm 3.1 — HospitalProximitySearch
Located in `routes/hospitals.js` (`GET /api/hospitals/nearby`):
1. Validate user GPS coordinates (latitude in [-90,90], longitude in [-180,180]).
2. Apply bounding-box pre-filter to reduce the Haversine computation candidate set.
3. Execute Haversine formula in MySQL to compute exact great-circle distances.
4. Filter to `radius` km; return up to 20 hospitals sorted by straight-line distance.
5. Call OSRM Table API (`/table/v1/driving/`) to retrieve road-network travel durations.
6. Re-sort the result set by estimated travel time (ETA) ascending.
7. Return JSON array with hospital details, `distance_km`, `eta_seconds`, and `eta_minutes`.

### Algorithm 3.2 — EmergencyRouteComputation
Located in `routes/routing.js` (`GET /api/routing/route`):
1. Validate all four coordinate parameters.
2. Construct OSRM Route API URL: `/route/v1/driving/{oLon},{oLat};{dLon},{dLat}?steps=true&geometries=geojson&overview=full`.
3. Proxy the HTTP GET request to the OSRM server.
4. Extract `distance` (metres), `duration` (seconds), `geometry` (GeoJSON LineString), and `steps` array.
5. Map each step's maneuver type and road name into a human-readable instruction string.
6. Return `{ distance_km, duration_min, geometry, instructions }` to the frontend.

---

## Usage

1. Open **http://localhost:3000** in a browser.
2. Click **Locate Me & Find Hospitals** — grant GPS permission when prompted.
3. The map centres on your position; nearby hospitals appear in the left panel sorted by estimated travel time.
4. Use the **Type** and **Radius** dropdowns to filter results.
5. Click **Get Route** on any hospital card to display the optimised driving route and turn-by-turn directions.
6. Click **Back** to return to the hospital list.

**Admin access:** Go to **http://localhost:3000/admin**, log in with the credentials created during setup.

---

## Production Notes

- Replace `OSRM_URL` with a self-hosted OSRM instance pre-loaded with Nigerian OSM data for optimal routing accuracy and to avoid public demo server rate limits.
- Set a strong randomly generated `JWT_SECRET` (minimum 32 characters).
- Configure MySQL with a dedicated user and the minimum necessary privileges (SELECT, INSERT, UPDATE on `hospital_locator`).
- Enable HTTPS via a reverse proxy (Nginx or Caddy) before public deployment.
- The `is_active = 0` soft-delete mechanism preserves hospital records; deactivated entries can be reactivated from the admin dashboard without data loss.

const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

// GET /api/hospitals/nearby?lat=&lon=&radius=&type=
router.get('/nearby', async (req, res) => {
  const { lat, lon, radius = 10, type } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ error: 'lat and lon parameters are required' });
  }

  const userLat = parseFloat(lat);
  const userLon = parseFloat(lon);
  const searchRadius = Math.min(parseFloat(radius) || 10, 50);

  if (isNaN(userLat) || userLat < -90 || userLat > 90 ||
      isNaN(userLon) || userLon < -180 || userLon > 180) {
    return res.status(400).json({ error: 'Invalid coordinate values' });
  }

  try {
    // Bounding box pre-filter to reduce full-table Haversine computation
    const latDelta = searchRadius / 111.0;
    const lonDelta = searchRadius / (111.0 * Math.cos(userLat * Math.PI / 180));

    const params = [
      userLat, userLat, userLon,
      userLat - latDelta, userLat + latDelta,
      userLon - lonDelta, userLon + lonDelta
    ];

    let typeFilter = '';
    if (type && type !== 'all') {
      typeFilter = 'AND h.hospital_type = ?';
      params.push(type);
    }

    // Haversine formula in SQL for exact distance, within bounding box
    const query = `
      SELECT * FROM (
        SELECT
          h.hospital_id, h.name, h.address, h.latitude, h.longitude,
          h.phone, h.email, h.hospital_type, h.operating_hours, h.is_24hrs,
          ROUND(
            6371 * 2 * ASIN(SQRT(
              POWER(SIN((RADIANS(h.latitude) - RADIANS(?)) / 2), 2) +
              COS(RADIANS(?)) * COS(RADIANS(h.latitude)) *
              POWER(SIN((RADIANS(h.longitude) - RADIANS(?)) / 2), 2)
            )), 2
          ) AS distance_km
        FROM hospitals h
        WHERE h.is_active = 1
          AND h.latitude  BETWEEN ? AND ?
          AND h.longitude BETWEEN ? AND ?
          ${typeFilter}
      ) AS sq
      WHERE sq.distance_km <= ${searchRadius}
      ORDER BY sq.distance_km
      LIMIT 20
    `;

    const [hospitals] = await db.execute(query, params);

    if (hospitals.length === 0) {
      return res.json({
        hospitals: [],
        message: 'No hospitals found within the specified radius. Try increasing the search radius.'
      });
    }

    // Attach specialties
    const ids = hospitals.map(h => h.hospital_id);
    const placeholders = ids.map(() => '?').join(',');
    const [specialties] = await db.execute(
      `SELECT hs.hospital_id, s.specialty_name
       FROM hospital_specialties hs
       JOIN specialties s ON hs.specialty_id = s.specialty_id
       WHERE hs.hospital_id IN (${placeholders})`,
      ids
    );

    const specialtyMap = {};
    specialties.forEach(s => {
      if (!specialtyMap[s.hospital_id]) specialtyMap[s.hospital_id] = [];
      specialtyMap[s.hospital_id].push(s.specialty_name);
    });

    hospitals.forEach(h => {
      h.specialties = specialtyMap[h.hospital_id] || [];
    });

    // OSRM Table API — get actual road-network travel durations
    try {
      const osrmBase = process.env.OSRM_URL || 'https://router.project-osrm.org';
      const coords = `${userLon},${userLat};${hospitals.map(h => `${h.longitude},${h.latitude}`).join(';')}`;
      const osrmRes = await axios.get(
        `${osrmBase}/table/v1/driving/${coords}?sources=0&annotations=duration`,
        { timeout: 6000 }
      );

      if (osrmRes.data.code === 'Ok') {
        // durations[0] is from source (user) to all destinations (user + hospitals)
        // index 0 = user-to-self = 0; skip it
        const durations = osrmRes.data.durations[0].slice(1);
        hospitals.forEach((h, i) => {
          h.eta_seconds = durations[i] ?? null;
          h.eta_minutes = durations[i] != null ? Math.ceil(durations[i] / 60) : null;
        });
        hospitals.sort((a, b) => (a.eta_seconds ?? Infinity) - (b.eta_seconds ?? Infinity));
      }
    } catch {
      // OSRM unreachable — fall back to straight-line distance ranking (already sorted)
      hospitals.forEach(h => { h.eta_seconds = null; h.eta_minutes = null; });
    }

    res.json({ hospitals, user: { lat: userLat, lon: userLon } });
  } catch (err) {
    console.error('Nearby query error:', err);
    res.status(500).json({ error: 'Database error processing proximity query' });
  }
});

// GET /api/hospitals/:id — public detail view
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT h.*,
              GROUP_CONCAT(s.specialty_name ORDER BY s.specialty_name SEPARATOR ', ') AS specialties_str
       FROM hospitals h
       LEFT JOIN hospital_specialties hs ON h.hospital_id = hs.hospital_id
       LEFT JOIN specialties s ON hs.specialty_id = s.specialty_id
       WHERE h.hospital_id = ?
       GROUP BY h.hospital_id`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Hospital not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── Admin-protected routes ────────────────────────────────────────────────────

// GET /api/hospitals — admin: all hospitals including inactive
router.get('/', authenticate, async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT h.*,
              GROUP_CONCAT(s.specialty_name ORDER BY s.specialty_name SEPARATOR ', ') AS specialties_str
       FROM hospitals h
       LEFT JOIN hospital_specialties hs ON h.hospital_id = hs.hospital_id
       LEFT JOIN specialties s ON hs.specialty_id = s.specialty_id
       GROUP BY h.hospital_id
       ORDER BY h.name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// POST /api/hospitals — admin: create hospital
router.post('/', authenticate, async (req, res) => {
  const {
    name, address, latitude, longitude, phone,
    email, hospital_type, operating_hours, is_24hrs, specialties = []
  } = req.body;

  if (!name || !address || latitude == null || longitude == null || !phone || !hospital_type) {
    return res.status(400).json({ error: 'name, address, latitude, longitude, phone, hospital_type are required' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.execute(
      `INSERT INTO hospitals (name, address, latitude, longitude, phone, email, hospital_type, operating_hours, is_24hrs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, address, parseFloat(latitude), parseFloat(longitude),
       phone, email || null, hospital_type, operating_hours || null, is_24hrs ? 1 : 0]
    );

    const hospitalId = result.insertId;
    await attachSpecialties(conn, hospitalId, specialties);

    await conn.commit();
    res.status(201).json({ hospital_id: hospitalId, message: 'Hospital created successfully' });
  } catch (err) {
    await conn.rollback();
    console.error('Create hospital error:', err);
    res.status(500).json({ error: 'Database error creating hospital' });
  } finally {
    conn.release();
  }
});

// PUT /api/hospitals/:id — admin: update hospital
router.put('/:id', authenticate, async (req, res) => {
  const {
    name, address, latitude, longitude, phone,
    email, hospital_type, operating_hours, is_24hrs, is_active, specialties
  } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    await conn.execute(
      `UPDATE hospitals
       SET name=?, address=?, latitude=?, longitude=?, phone=?, email=?,
           hospital_type=?, operating_hours=?, is_24hrs=?, is_active=?
       WHERE hospital_id=?`,
      [name, address, parseFloat(latitude), parseFloat(longitude),
       phone, email || null, hospital_type, operating_hours || null,
       is_24hrs ? 1 : 0, is_active !== undefined ? (is_active ? 1 : 0) : 1,
       req.params.id]
    );

    if (Array.isArray(specialties)) {
      await conn.execute('DELETE FROM hospital_specialties WHERE hospital_id = ?', [req.params.id]);
      await attachSpecialties(conn, req.params.id, specialties);
    }

    await conn.commit();
    res.json({ message: 'Hospital updated successfully' });
  } catch (err) {
    await conn.rollback();
    console.error('Update hospital error:', err);
    res.status(500).json({ error: 'Database error updating hospital' });
  } finally {
    conn.release();
  }
});

// DELETE /api/hospitals/:id — admin: soft-delete (deactivate)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const [result] = await db.execute(
      'UPDATE hospitals SET is_active = 0 WHERE hospital_id = ?',
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Hospital not found' });
    }
    res.json({ message: 'Hospital deactivated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// GET /api/hospitals/specialties/list — all distinct specialties
router.get('/specialties/list', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT specialty_id, specialty_name FROM specialties ORDER BY specialty_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

async function attachSpecialties(conn, hospitalId, specialties) {
  for (const name of specialties) {
    const trimmed = name.trim();
    if (!trimmed) continue;
    let [rows] = await conn.execute('SELECT specialty_id FROM specialties WHERE specialty_name = ?', [trimmed]);
    let specId;
    if (rows.length) {
      specId = rows[0].specialty_id;
    } else {
      const [ins] = await conn.execute('INSERT INTO specialties (specialty_name) VALUES (?)', [trimmed]);
      specId = ins.insertId;
    }
    await conn.execute(
      'INSERT IGNORE INTO hospital_specialties (hospital_id, specialty_id) VALUES (?, ?)',
      [hospitalId, specId]
    );
  }
}

module.exports = router;

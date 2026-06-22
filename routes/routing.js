const express = require('express');
const router = express.Router();
const axios = require('axios');

// GET /api/routing/route?originLat=&originLon=&destLat=&destLon=
// Algorithm 3.2: EmergencyRouteComputation
router.get('/route', async (req, res) => {
  const { originLat, originLon, destLat, destLon } = req.query;

  if (!originLat || !originLon || !destLat || !destLon) {
    return res.status(400).json({ error: 'originLat, originLon, destLat, destLon are all required' });
  }

  const [oLat, oLon, dLat, dLon] = [originLat, originLon, destLat, destLon].map(parseFloat);

  if ([oLat, oLon, dLat, dLon].some(isNaN)) {
    return res.status(400).json({ error: 'All coordinate parameters must be valid numbers' });
  }

  if (oLat < -90 || oLat > 90 || dLat < -90 || dLat > 90 ||
      oLon < -180 || oLon > 180 || dLon < -180 || dLon > 180) {
    return res.status(400).json({ error: 'Coordinate values out of valid range' });
  }

  try {
    const osrmBase = process.env.OSRM_URL || 'https://router.project-osrm.org';
    const url = `${osrmBase}/route/v1/driving/${oLon},${oLat};${dLon},${dLat}?steps=true&geometries=geojson&overview=full`;

    const response = await axios.get(url, { timeout: 10000 });

    if (response.data.code !== 'Ok' || !response.data.routes.length) {
      return res.status(502).json({ error: 'No route could be found between these locations.' });
    }

    const route = response.data.routes[0];
    const instructions = route.legs[0].steps.map(step => ({
      instruction: buildInstruction(step),
      distance_m: Math.round(step.distance),
      duration_s: Math.round(step.duration),
      maneuver_type: step.maneuver.type,
      maneuver_modifier: step.maneuver.modifier || null
    }));

    res.json({
      distance_km: parseFloat((route.distance / 1000).toFixed(2)),
      duration_min: Math.ceil(route.duration / 60),
      geometry: route.geometry,
      instructions
    });
  } catch (err) {
    if (err.code === 'ECONNABORTED') {
      return res.status(504).json({ error: 'Routing service timed out. Please try again.' });
    }
    console.error('Routing error:', err.message);
    res.status(502).json({ error: 'Routing service unavailable. Please try again later.' });
  }
});

const MANEUVER_TEXT = {
  'turn':            modifier => `Turn ${modifier}`,
  'new name':        ()       => 'Continue onto',
  'depart':          modifier => modifier ? `Head ${modifier}` : 'Head',
  'arrive':          ()       => 'Arrive at destination',
  'merge':           modifier => modifier ? `Merge ${modifier}` : 'Merge',
  'on ramp':         modifier => modifier ? `Take the ramp on the ${modifier}` : 'Take the ramp',
  'off ramp':        modifier => modifier ? `Take the exit on the ${modifier}` : 'Take the exit',
  'fork':            modifier => modifier ? `Keep ${modifier} at the fork` : 'Keep straight at the fork',
  'end of road':     modifier => modifier ? `Turn ${modifier} at end of road` : 'Turn at end of road',
  'roundabout':      ()       => 'Enter the roundabout',
  'rotary':          ()       => 'Enter the rotary',
  'roundabout turn': modifier => modifier ? `At the roundabout, turn ${modifier}` : 'Continue through roundabout',
  'continue':        modifier => modifier ? `Continue ${modifier}` : 'Continue straight',
  'notification':    ()       => 'Continue'
};

function buildInstruction(step) {
  const type = step.maneuver.type;
  const modifier = step.maneuver.modifier;
  const name = step.name || '';

  const template = MANEUVER_TEXT[type] || (() => type);
  const action = template(modifier);

  return name ? `${action} onto ${name}` : action;
}

module.exports = router;

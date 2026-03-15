const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { createTrip, joinTrip, getTrip } = require('../controllers/tripController');
const { getRoute } = require('../services/routeService');

router.post('/', authMiddleware, createTrip);
router.post('/:tripId/join', authMiddleware, joinTrip);
router.get('/:tripId', authMiddleware, getTrip);

// Route calculation endpoint
router.get('/route/calculate', authMiddleware, async (req, res) => {
  const { originLat, originLng, destLat, destLng } = req.query;
  
  try {
    const route = await getRoute(
      parseFloat(originLat),
      parseFloat(originLng),
      parseFloat(destLat),
      parseFloat(destLng)
    );
    
    if (!route) return res.status(404).json({ error: 'No route found' });
    res.json(route);
  } catch (err) {
    res.status(500).json({ error: 'Failed to calculate route' });
  }
});

module.exports = router;

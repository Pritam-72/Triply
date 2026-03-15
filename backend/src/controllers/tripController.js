const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a new trip
exports.createTrip = async (req, res) => {
  const { destinationLat, destinationLng, destinationName } = req.body;
  const userId = req.userId; // from auth middleware

  try {
    const trip = await prisma.trip.create({
      data: {
        destinationLat,
        destinationLng,
        destinationName,
        createdBy: userId,
        members: {
          create: { userId, role: 'CREATOR' }
        }
      }
    });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: 'Could not create trip' });
  }
};

// Join a trip by tripId
exports.joinTrip = async (req, res) => {
  const { tripId } = req.params;
  const userId = req.userId;

  try {
    await prisma.tripMember.upsert({
      where: { tripId_userId: { tripId, userId } },
      create: { tripId, userId, role: 'MEMBER' },
      update: {}
    });
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { members: { include: { user: true } } }
    });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: 'Could not join trip' });
  }
};

// Get trip details
exports.getTrip = async (req, res) => {
  const { tripId } = req.params;
  try {
    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: { members: { include: { user: true } } }
    });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

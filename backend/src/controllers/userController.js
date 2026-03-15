const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Get user profile
exports.getProfile = async (req, res) => {
  const userId = req.userId;
  
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, createdAt: true }
    });
    
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

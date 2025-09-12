import express from 'express';
import User from '../models/User.js';

const router = express.Router();

router.post('/create-admin', async (req, res) => {
  try {
    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: 'admin@interviewpro.com' });
    if (existingAdmin) {
      return res.json({ message: 'Admin user already exists' });
    }

    // Create admin user
    const admin = new User({
      email: 'admin@interviewpro.com',
      password: 'admin123',
      name: 'Admin User',
      role: 'admin'
    });

    await admin.save();
    res.json({ message: 'Admin user created successfully', email: 'admin@interviewpro.com' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create admin user', message: error.message });
  }
});

export default router;

const express = require('express');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const requireAuth = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// Step 1: redirect the user to Google's consent screen
router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// Step 2: Google redirects back here with the profile
router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL}/login?error=1` }),
  (req, res) => {
    const token = jwt.sign({ userId: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    // Hand the token to the frontend via a short-lived redirect param.
    // The frontend reads it once and stores it (e.g. in memory / localStorage).
    res.redirect(`${process.env.CLIENT_URL}/auth/callback?token=${token}`);
  }
);

// Returns the logged-in user's basic profile
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select('-__v');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

router.post('/logout', (req, res) => {
  // Stateless JWT - logout is handled client-side by discarding the token.
  res.json({ message: 'Logged out' });
});

module.exports = router;

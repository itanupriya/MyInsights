const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      // We only need basic profile info for login.
      // We deliberately do NOT request YouTube scopes here because the
      // watch-history endpoint is not exposed by the API - history comes
      // from the user's Google Takeout upload instead.
      scope: ['profile', 'email'],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          user = await User.create({
            googleId: profile.id,
            email: profile.emails?.[0]?.value || '',
            name: profile.displayName,
            avatar: profile.photos?.[0]?.value || '',
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err, null);
      }
    }
  )
);

// We use JWTs for session state (stateless), so passport session
// serialize/deserialize isn't used, but passport.initialize() still
// needs these to exist without throwing if ever invoked.
// They exist because Passport expects them to be defined, this app 
// doesn't actually use session-based login (the comment explains this)
//  — i used use JWTs instead, which we'll see in authlogin. This is a 
// case of "boilerplate that has to exist but isn't doing real work in this
//  specific setup."
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;

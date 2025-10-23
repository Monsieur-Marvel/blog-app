import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pool from "../config/db.js";
import jwt from "jsonwebtoken";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;
        const name = profile.displayName;

        // Check if user exists
        let user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);

        if (user.rows.length === 0) {
          // If not, create a new one
          const newUser = await pool.query(
            "INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *",
            [name, email]
          );
          user = newUser;
        }

        const token = jwt.sign(
          { id: user.rows[0].id, email: user.rows[0].email },
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );

        return done(null, { token, user: user.rows[0] });
      } catch (err) {
        console.error("Google OAuth error:", err);
        done(err, false);
      }
    }
  )
);

export default passport;

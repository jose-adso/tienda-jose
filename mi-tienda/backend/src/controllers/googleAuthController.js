import prisma from '../config/db.js';
import { generateToken, generateRefreshToken } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { ensureUserMembership } from '../utils/rbac.js';

const getFrontendOrigin = () => {
  if (process.env.FRONTEND_URL) {
    return process.env.FRONTEND_URL;
  }

  if (process.env.CORS_ORIGIN) {
    return process.env.CORS_ORIGIN.split(',')[0].trim();
  }

  return 'http://localhost:5173';
};

// Configurar Passport Google Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_REDIRECT_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Buscar usuario por email de Google
          let user = await prisma.user.findUnique({
            where: { email: profile.emails[0].value },
          });

          if (!user) {
            // Crear usuario si no existe
            user = await prisma.user.create({
              data: {
                email: profile.emails[0].value,
                name: profile.displayName,
                avatar: profile.photos[0]?.value,
                role: 'CLIENTE',
              },
            });
            logger.info(`Usuario creado con Google: ${user.email}`);
          }

          await ensureUserMembership(user.id, user.role || 'CLIENTE');
          return done(null, user);
        } catch (error) {
          logger.error('Error en autenticación Google:', error);
          return done(error, null);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatar: true,
        },
      });
      done(null, user);
    } catch (error) {
      done(error, null);
    }
  });
}

// Iniciar autenticación con Google
export const googleAuth = passport.authenticate('google', {
  scope: ['profile', 'email'],
});

// Callback de Google
export const googleAuthCallback = (req, res, next) => {
  passport.authenticate('google', { session: false }, async (err, user) => {
    if (err || !user) {
      logger.error('Error en callback de Google:', err);
      return res.redirect(`${getFrontendOrigin()}/login?error=google_auth_failed`);
    }

    try {
      // Generar tokens JWT
      const accessToken = generateToken({ id: user.id, email: user.email, role: user.role });
      const refreshToken = generateRefreshToken({ id: user.id });

      // Guardar refresh token
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });

      logger.info(`Usuario autenticado con Google: ${user.email}`);

      // Redirigir al frontend con los tokens
      res.redirect(
        `${getFrontendOrigin()}/login?success=true&token=${accessToken}&refreshToken=${refreshToken}`
      );
    } catch (error) {
      logger.error('Error generando tokens para Google auth:', error);
      res.redirect(`${process.env.CORS_ORIGIN}/login?error=token_generation_failed`);
    }
  })(req, res, next);
};
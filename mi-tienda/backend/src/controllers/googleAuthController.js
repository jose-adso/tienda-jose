import prisma from '../config/db.js';
import crypto from 'crypto';
import { hashPassword } from '../utils/hash.js';
import { issueTokens } from '../utils/session.js';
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
const isGoogleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

if (isGoogleConfigured) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_REDIRECT_URL,
        state: true, // evita CSRF en el inicio de sesión
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await prisma.user.findUnique({ where: { googleId: profile.id } });

          if (!user) {
            const { value, verified } = profile.emails?.[0] ?? {};
            if (!value || verified !== true) return done(null, false);
            const email = value.toLowerCase();

            // No se unen cuentas por email: el registro no lo verifica, así que otra persona pudo
            // registrarlo antes con su contraseña y conservaría el acceso
            if (await prisma.user.findUnique({ where: { email } })) {
              return done(null, false, { code: 'google_account_exists' });
            }

            // Crear usuario si no existe
            user = await prisma.user.create({
              data: {
                email,
                googleId: profile.id,
                // Cuenta sin contraseña propia: se guarda una aleatoria inutilizable
                password: await hashPassword(crypto.randomBytes(32).toString('hex')),
                name: profile.displayName || email.split('@')[0],
                avatar: profile.photos?.[0]?.value,
                role: 'USUARIO',
              },
            });
            logger.info(`Usuario creado con Google: ${user.email}`);
          }

          await ensureUserMembership(user.id, user.role);
          return done(null, user);
        } catch (error) {
          logger.error('Error en autenticación Google:', error);
          return done(error, null);
        }
      }
    )
  );

}

const redirectNotConfigured = (res) => res.redirect(`${getFrontendOrigin()}/login?error=google_not_configured`);

// Iniciar autenticación con Google
export const googleAuth = (req, res, next) => {
  if (!isGoogleConfigured) return redirectNotConfigured(res);
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })(req, res, next);
};


// Callback de Google
export const googleAuthCallback = (req, res, next) => {
  if (!isGoogleConfigured) return redirectNotConfigured(res);
  passport.authenticate('google', { session: false }, async (err, user, info) => {
    if (err || !user) {
      if (err) logger.error('Error en callback de Google:', err);
      return res.redirect(`${getFrontendOrigin()}/login?error=${info?.code ?? 'google_auth_failed'}`);
    }

    try {
      const { accessToken, refreshToken } = await issueTokens(user);

      logger.info(`Usuario autenticado con Google: ${user.email}`);

      // En el fragmento (#) los tokens no llegan a logs de servidores ni a la cabecera Referer
      res.redirect(
        `${getFrontendOrigin()}/login#token=${accessToken}&refreshToken=${refreshToken}`
      );
    } catch (error) {
      logger.error('Error generando tokens para Google auth:', error);
      res.redirect(`${getFrontendOrigin()}/login?error=token_generation_failed`);
    }
  })(req, res, next);
};

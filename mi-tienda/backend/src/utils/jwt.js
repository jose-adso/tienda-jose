import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const generateToken = (payload, expiresIn = process.env.JWT_EXPIRE || '15m') =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

// `type` impide usarlo como access token; `jti` evita dos tokens idénticos en el mismo segundo
export const generateRefreshToken = (payload) =>
  generateToken({ ...payload, type: 'refresh', jti: crypto.randomUUID() }, process.env.JWT_REFRESH_EXPIRE || '30d');

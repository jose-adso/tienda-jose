import jwt from 'jsonwebtoken';
import { logger } from './logger.js';

export const generateToken = (payload, expiresIn = process.env.JWT_EXPIRE || '7d') => {
  try {
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
  } catch (error) {
    logger.error('Error generating token:', error);
    throw new Error('Token generation failed');
  }
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    logger.error('Error verifying token:', error);
    throw new Error('Invalid token');
  }
};

export const generateRefreshToken = (payload) => {
  return generateToken(payload, process.env.JWT_REFRESH_EXPIRE || '30d');
};

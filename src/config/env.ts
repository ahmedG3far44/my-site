import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  COOKIE_SECURE:
    process.env.COOKIE_SECURE === 'true' ||
    (process.env.COOKIE_SECURE !== 'false' && process.env.NODE_ENV === 'production'),
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/terminal-portfolio',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET || 'terminal_portfolio_access_secret_key_change_in_prod',
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET || 'terminal_portfolio_refresh_secret_key_change_in_prod',
  JWT_ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@terminal.dev',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Admin@123456',
  ADMIN_NAME: process.env.ADMIN_NAME || 'Alex Rivera',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  EXCHANGE_RATE_API_KEY: process.env.EXCHANGE_RATE_API_KEY || '',
  EXCHANGE_RATE_API_URL: process.env.EXCHANGE_RATE_API_URL || '',
};

export const isCloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
);

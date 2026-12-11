import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export function attachSockets(server, app) {
  const io = new Server(server, { cors: { origin: (process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5174').split(',').map((origin) => origin.trim()).filter(Boolean), credentials: true } });
  io.use(async (socket, next) => {
    try {
      const bearer = socket.handshake.auth?.token;
      const cookie = socket.handshake.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith('marketpulse_session='))?.slice('marketpulse_session='.length);
      const token = bearer && bearer !== 'cookie-session' ? bearer : cookie;
      if (!token) return next(new Error('Authentication required'));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub).select('_id status role');
      if (!user || user.status !== 'active') return next(new Error('Account unavailable'));
      socket.user = { sub: String(user._id), role: user.role };
      next();
    } catch { next(new Error('Invalid session')); }
  });
  io.on('connection', (socket) => socket.join(`user:${socket.user.sub}`));
  app.set('io', io);
  return io;
}


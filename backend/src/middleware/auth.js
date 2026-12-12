import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const bearer = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const cookie = req.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith('marketpulse_session='))?.slice('marketpulse_session='.length);
  const token = bearer || cookie;
  if (!token) throw new AppError(401, 'Sign in to continue.');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); } catch { throw new AppError(401, 'Your session is invalid or expired.'); }
  const user = await User.findById(payload.sub).select('-passwordHash');
  if (!user || user.status !== 'active') throw new AppError(401, 'This account is unavailable.');
  req.user = user;
  next();
});

export const allowRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new AppError(403, 'You do not have permission to do that.'));
  next();
};

export const canAccess = (user, record) => {
  if (['admin', 'salesManager', 'marketingManager'].includes(user.role)) return true;
  const id = (reference) => String(reference?._id || reference || '');
  return [record.owner, record.assignedTo, record.createdBy].some((reference) => id(reference) === String(user._id));
};


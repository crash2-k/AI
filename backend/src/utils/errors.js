export class AppError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || (err.code === 11000 ? 409 : err.name === 'ValidationError' || err.name === 'ZodError' ? 400 : 500);
  if (status >= 500) console.error(err);
  const details = err.details || (err.name === 'ZodError' ? err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) : undefined);
  const message = err.code === 11000 ? 'A record with one of these unique values already exists.' : status >= 500 ? 'Something went wrong.' : err.message;
  res.status(status).json({ error: { message, details } });
}


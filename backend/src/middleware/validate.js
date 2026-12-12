import { AppError } from '../utils/errors.js';
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({ body: req.body, query: req.query, params: req.params });
  if (!result.success) return next(new AppError(400, 'Please check the submitted information.', result.error.flatten()));
  req.validated = result.data;
  next();
};


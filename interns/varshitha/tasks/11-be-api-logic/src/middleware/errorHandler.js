function errorHandler(error, req, res, next) {
  console.error(error);
  if (error.code === '23505') {
    return res.status(409).json({ message: 'A record with these details already exists' });
  }
  if (error.code === '23503') {
    return res.status(400).json({ message: 'Referenced record does not exist or is in use' });
  }
  const status = error.status || 500;
  const message = status === 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : (error.message || 'Something went wrong');
  res.status(status).json({ message });
}

module.exports = errorHandler;

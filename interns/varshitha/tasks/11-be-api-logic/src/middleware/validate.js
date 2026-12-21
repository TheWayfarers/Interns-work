function validateRegister(req, res, next) {
  const { name, email, password } = req.body;
  if (!name || !name.trim() || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must contain at least 8 characters' });
  }
  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || !password) {
    return res.status(400).json({ message: 'A valid email and password are required' });
  }
  next();
}

function validatePost(req, res, next) {
  const { title, body, categoryId } = req.body;
  if (typeof title !== 'string' || !title.trim() || typeof body !== 'string' || !body.trim()) {
    return res.status(400).json({ message: 'Non-empty title and body are required' });
  }
  if (!Number.isInteger(Number(categoryId)) || Number(categoryId) < 1) {
    return res.status(400).json({ message: 'A valid categoryId is required' });
  }
  if (req.body.tagIds !== undefined && (!Array.isArray(req.body.tagIds) || req.body.tagIds.some(id => !Number.isInteger(Number(id)) || Number(id) < 1))) {
    return res.status(400).json({ message: 'tagIds must be an array of positive integers' });
  }
  next();
}

module.exports = { validateRegister, validateLogin, validatePost };

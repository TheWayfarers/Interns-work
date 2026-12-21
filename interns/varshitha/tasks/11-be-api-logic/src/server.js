require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Task 08 API is running' }));
app.get('/health', async (req, res, next) => {
  try { await db.query('SELECT 1'); res.json({ status: 'ok', database: 'connected' }); }
  catch (error) { next(error); }
});
app.use('/auth', require('./routes/auth'));
app.use('/categories', require('./routes/categories'));
app.use('/tags', require('./routes/tags'));
app.use('/posts', require('./routes/posts'));
app.use('/comments', require('./routes/comments'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing from .env');
app.listen(PORT, () => console.log(`Task 08 API running at http://localhost:${PORT}`));

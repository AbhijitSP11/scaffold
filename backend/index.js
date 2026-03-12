require('dotenv').config();
const express = require('express');
const cors = require('cors');
const errorHandler = require('./src/middleware/errorHandler');
const authMiddleware = require('./src/middleware/auth');

const saveRoutes = require('./src/routes/save');
const savesRoutes = require('./src/routes/saves');
const searchRoutes = require('./src/routes/search');
const digestRoutes = require('./src/routes/digest');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use(authMiddleware);

app.use('/save', saveRoutes);
app.use('/saves', savesRoutes);
app.use('/search', searchRoutes);
app.use('/digest', digestRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`SaveLayer backend running on port ${PORT}`);
});

module.exports = app;

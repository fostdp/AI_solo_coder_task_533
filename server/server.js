const express = require('express');
const cors = require('cors');
const path = require('path');

const routes = require('./routes');
const { sanitizeMiddleware } = require('./middleware/sanitizer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(sanitizeMiddleware({ logWarnings: process.env.NODE_ENV === 'development' }));

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`蛋白质折叠游戏服务器运行在 http://localhost:${PORT}`);
});

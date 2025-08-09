const express = require('express');
const app = express();
const PORT = 3000;

// Middleware (for parsing JSON request bodies)
app.use(express.json());

// A simple test route
app.get('/', (req, res) => {
  res.send('Backend is running');
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

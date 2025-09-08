// Simple express server for our team about site (M0 Task 5)
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// serve everything in /public
app.use(express.static(path.join(__dirname, 'public')));

// default to index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log('Running on http://localhost:' + PORT);
});

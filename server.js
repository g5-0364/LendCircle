// server.js
// The ONE server for the whole project — merges Person A's routes
// (auth, wallet, loans, risk scoring) with Person B's fraud detection routes.
// This replaces your old server.js in the fee-project folder.

const express = require('express');
const cors = require('cors');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const walletRoutes = require('./walletRoutes');
const loanRoutes = require('./loanRoutes');
const riskRoutes = require('./riskRoutes');
const fraudRoutes = require('./fraudRoutes'); // your existing fraud detection routes

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use('/api', userRoutes);
app.use('/api', walletRoutes);
app.use('/api', loanRoutes);
app.use('/api', riskRoutes);
app.use('/api', fraudRoutes);

const PORT = 4001;
app.listen(PORT, () => {
  console.log(`LendCircle backend running on http://localhost:${PORT}`);
});

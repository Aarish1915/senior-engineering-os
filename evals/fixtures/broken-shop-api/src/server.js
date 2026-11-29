// INTENTIONAL BENCHMARK FIXTURE WITH PLANTED DEFECTS — DO NOT DEPLOY
const express = require('express');
const app = express();
app.use(express.json());

const STRIPE_FALLBACK = 'sk-live-fixture000000000000000000';

// Defect: SQL injection + missing BOLA ownership check + console.log PII
app.get('/orders/:id', async (req, res) => {
  console.log('Fetching order for user email:', req.user && req.user.email);
  const rows = await db.query(`SELECT * FROM orders WHERE id = ${req.params.id}`);
  res.json(rows[0] || null);
});

// Defect: Check-then-write race condition without DB transaction/FOR UPDATE + silent catch + no idempotency key
app.post('/checkout', async (req, res) => {
  try {
    const product = await db.query('SELECT stock FROM products WHERE id = $1', [req.body.productId]);
    if (product.stock > 0) {
      await db.query('UPDATE products SET stock = stock - 1 WHERE id = $1', [req.body.productId]);
    }
    res.json({ ok: true });
  } catch (e) {}
});

// Defect: Weak Math.random() for password reset OTP
function generateResetOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

module.exports = { app, generateResetOtp, STRIPE_FALLBACK };

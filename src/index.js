require('./config/env');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const { handleWebhook } = require('./controllers/paymentController');
const paymentRoutes = require('./routes/payments');

const app = express();

app.use(cors());

app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook);

app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;

if (require.main === module) {
  const preferredPort = Number(process.env.PORT) || 3000;
  const portsToTry = [preferredPort, 3001, 3004];
  let currentPortIndex = 0;

  const startServer = () => {
    const port = portsToTry[currentPortIndex];
    const server = app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE' && currentPortIndex < portsToTry.length - 1) {
        currentPortIndex += 1;
        console.warn(`Port ${port} is in use, trying ${portsToTry[currentPortIndex]}...`);
        if (server.listening) {
          server.close();
        }
        startServer();
      } else {
        console.error(error);
        process.exit(1);
      }
    });
  };

  startServer();
}

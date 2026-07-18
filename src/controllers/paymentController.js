const db = require('../config/db');

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const isStripeConfigured = Boolean(stripeSecretKey) && !stripeSecretKey.includes('placeholder');
const stripe = isStripeConfigured ? require('stripe')(stripeSecretKey) : null;

async function createPaymentIntent(req, res) {
  const { order_id } = req.body;

  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(order_id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (order.status !== 'pending') {
    return res.status(400).json({ error: 'Order is not in pending status' });
  }

  if (!stripe) {
    return res.status(503).json({ error: 'Payment processing is not configured' });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: order.total,
      currency: 'usd',
      metadata: { order_id: order.id, user_id: req.user.id },
    });

    db.prepare('UPDATE orders SET payment_intent_id = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(paymentIntent.id, order.id);

    return res.json({ clientSecret: paymentIntent.client_secret, paymentIntentId: paymentIntent.id });
  } catch (error) {
    console.error('Stripe payment intent creation failed:', error.message);
    return res.status(502).json({ error: 'Payment service unavailable' });
  }
}

async function handleWebhook(req, res) {
  const sig = req.headers['stripe-signature'];
  let event;

  if (!stripe) {
    return res.status(503).json({ error: 'Payment processing is not configured' });
  }

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata.order_id;
    if (orderId) {
      db.prepare('UPDATE orders SET status = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run('paid', orderId);
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata.order_id;
    if (orderId) {
      db.prepare('UPDATE orders SET status = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run('failed', orderId);
    }
  }

  res.json({ received: true });
}

module.exports = { createPaymentIntent, handleWebhook };

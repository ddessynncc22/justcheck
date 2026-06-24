const Stripe = require('stripe');
const config = require('../config/config');

const stripe = config.stripeSecretKey ? new Stripe(config.stripeSecretKey) : null;

exports.getOrCreateCustomer = async (tenant, email) => {
  if (!stripe) return null;
  if (tenant.stripeCustomerId) return tenant.stripeCustomerId;
  const customer = await stripe.customers.create({
    name: tenant.name, email, metadata: { tenantId: tenant._id.toString(), subdomain: tenant.subdomain },
  });
  return customer.id;
};

exports.createCheckoutSession = async (customerId, plan, tenantId, subdomain) => {
  if (!stripe) return null;
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    mode: 'subscription',
    line_items: [{ price_data: { currency: 'usd', product_data: { name: plan.name }, unit_amount: plan.price * 100, recurring: { interval: 'month' } }, quantity: 1 }],
    metadata: { tenantId: tenantId.toString(), subdomain },
    success_url: `${config.clientUrl}/billing?success=true`,
    cancel_url: `${config.clientUrl}/billing?canceled=true`,
  });
  return session;
};

exports.handleWebhook = async (payload, sig) => {
  if (!stripe) return null;
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, sig, endpointSecret);
  } catch (err) {
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }
  return event;
};

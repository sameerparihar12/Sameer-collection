// Prices live here on the server, so nobody can change them from the browser.
const PRICES = {
  matte: 1300,
  sandal: 1500,
  slipper: 1200,
  funky: 2500,
  shirt: 599,
  kurti: 699,
  tee: 299
};

// Use sandbox while testing. Change to https://api.cashfree.com/pg when going live.
const BASE = process.env.CASHFREE_ENV === 'production'
  ? 'https://api.cashfree.com/pg'
  : 'https://sandbox.cashfree.com/pg';

const headers = () => ({
  'Content-Type': 'application/json',
  'x-api-version': '2023-08-01',
  'x-client-id': process.env.CASHFREE_APP_ID || '.....',
  'x-client-secret': process.env.CASHFREE_SECRET_KEY || '.....'
});

const reply = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(obj)
});

exports.handler = async (event) => {
  try {
    // Check payment status after the customer comes back
    if (event.httpMethod === 'GET') {
      const id = event.queryStringParameters && event.queryStringParameters.order_id;
      if (!id) return reply(400, { error: 'Missing order id' });
      const r = await fetch(BASE + '/orders/' + encodeURIComponent(id), { headers: headers() });
      const d = await r.json();
      return reply(200, { status: d.order_status === 'PAID' ? 'PAID' : 'NOT_PAID' });
    }

    // Create a new order
    const { cart, customer } = JSON.parse(event.body || '{}');
    if (!Array.isArray(cart) || !cart.length) return reply(400, { error: 'Cart is empty' });

    let total = 0;
    for (const item of cart) {
      const price = PRICES[item.id];
      const qty = Number(item.qty);
      if (!price || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        return reply(400, { error: 'Invalid item in cart' });
      }
      total += price * qty;
    }

    if (!customer || !/^[6-9][0-9]{9}$/.test(customer.phone || '')) {
      return reply(400, { error: 'Enter a valid 10-digit mobile number' });
    }

    const orderId = 'SC' + Date.now();
    const site = process.env.URL || 'https://sameer-collection1.netlify.app/';

    const r = await fetch(BASE + '/orders', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        order_id: orderId,
        order_amount: total,
        order_currency: 'INR',
        customer_details: {
          customer_id: 'cust_' + customer.phone,
          customer_name: String(customer.name || 'Customer').slice(0, 100),
          customer_email: customer.email,
          customer_phone: customer.phone
        },
        order_meta: {
          return_url: site + '/?order_id={order_id}'
        },
        order_note: String(customer.address || '').slice(0, 250)
      })
    });
    const d = await r.json();
    if (!d.payment_session_id) return reply(400, { error: d.message || 'Could not create order' });
    return reply(200, { payment_session_id: d.payment_session_id, order_id: orderId });
  } catch (e) {
    return reply(500, { error: 'Server error. Please try again.' });
  }
};

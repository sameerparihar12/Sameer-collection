const PRICES = { product1: 100, product2: 250 }; // अपने products

exports.handler = async (event) => {
  const { product, phone } = JSON.parse(event.body);
  const res = await fetch("https://sandbox.cashfree.com/pg/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-version": "2023-08-01",
      "x-client-id": process.env.CASHFREE_APP_ID,
      "x-client-secret": process.env.CASHFREE_SECRET_KEY,
    },
    body: JSON.stringify({
      order_amount: PRICES[product],
      order_currency: "INR",
      customer_details: { customer_id: "cust_" + Date.now(), customer_phone: phone },
    }),
  });
  return { statusCode: res.status, body: await res.text() };
};

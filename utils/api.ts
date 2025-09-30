// utils/api.ts or inside your component
const createCashfreeOrder = async () => {
  try {
    const response = await fetch('http://localhost:5000/api/payments/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        orderId: 'ORDER12345678',
        orderAmount: 250,
        customerName: 'Amit Kasabe',
        customerEmail: 'amit@example.com',
        customerPhone: '9730732199',
      }),
    });

    const data = await response.json();
    console.log("Got payment link:", data.paymentLink);
    return data.paymentLink;
  } catch (error) {
    console.error('Failed to create order:', error);
  }
};

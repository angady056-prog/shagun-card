'use strict';

const crypto = require('node:crypto');

async function createPaymentOrder({ invitation, settings, baseUrl }) {
  const amountPaise = Number(invitation.amount_paise || 49900);
  const amountRupees = Math.round(amountPaise / 100);
  const currency = invitation.currency || settings.currency || 'INR';

  let provider = settings.payment_provider || 'demo';
  if (provider === 'razorpay' && (!settings.razorpay_key_id || !settings.razorpay_key_secret)) {
    provider = 'demo';
  }
  if (provider === 'cashfree' && (!settings.cashfree_app_id || !settings.cashfree_secret_key)) {
    provider = 'demo';
  }

  if (provider === 'razorpay') {
    const auth = Buffer.from(`${settings.razorpay_key_id}:${settings.razorpay_key_secret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
        receipt: `inv_${invitation.slug.slice(0, 28)}_${Date.now().toString().slice(-6)}`,
        notes: {
          invitation_id: invitation.id,
          slug: invitation.slug,
          theme: invitation.theme
        }
      })
    });
    const data = await resp.json();
    if (!resp.ok || !data.id) {
      throw new Error(data?.error?.description || 'Failed to create Razorpay order');
    }
    return {
      provider: 'razorpay',
      orderId: data.id,
      amountPaise: data.amount,
      currency: data.currency,
      keyId: settings.razorpay_key_id,
      prefill: {
        name: invitation.customer_name || '',
        email: invitation.customer_email || '',
        contact: invitation.customer_phone || ''
      }
    };
  }

  if (provider === 'cashfree') {
    const isProd = settings.cashfree_env === 'production';
    const endpoint = isProd
      ? 'https://api.cashfree.com/pg/orders'
      : 'https://sandbox.cashfree.com/pg/orders';
    const orderId = `cf_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const cleanPhone = (invitation.customer_phone || '9999999999').replace(/\D/g, '').slice(-10) || '9999999999';

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'x-client-id': settings.cashfree_app_id,
        'x-client-secret': settings.cashfree_secret_key,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amountRupees,
        order_currency: currency,
        customer_details: {
          customer_id: invitation.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32),
          customer_name: invitation.customer_name || 'Wedding Customer',
          customer_email: invitation.customer_email || 'guest@noorvows.com',
          customer_phone: cleanPhone
        },
        order_meta: {
          return_url: `${baseUrl}/create?cf_order_id={order_id}&inv_id=${invitation.id}`
        }
      })
    });
    const data = await resp.json();
    if (!resp.ok || !data.payment_session_id) {
      throw new Error(data?.message || 'Failed to create Cashfree order');
    }
    return {
      provider: 'cashfree',
      orderId: data.order_id,
      paymentSessionId: data.payment_session_id,
      cashfreeEnv: isProd ? 'production' : 'sandbox',
      amountPaise,
      currency
    };
  }

  // Razorpay.me Hosted Payment Link Mode
  if (provider === 'razorpay_me') {
    const baseMe = (settings.razorpay_me_url || 'https://razorpay.me/@angadkumar4512').replace(/\/+$/, '');
    const orderId = `rzpme_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    return {
      provider: 'razorpay_me',
      orderId,
      amountPaise,
      currency,
      paymentUrl: `${baseMe}/${amountRupees}`,
      ownerWhatsapp: settings.owner_whatsapp || '918540061778'
    };
  }

  // Demo / Sandbox Checkout Mode
  const orderId = `demo_ord_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    provider: 'demo',
    orderId,
    amountPaise,
    currency,
    demoNote: 'Sandbox Test Mode — Add Razorpay or Cashfree keys in Admin Settings to accept live payments.'
  };
}

async function verifyPayment({ invitation, body, settings }) {
  const provider = body.provider || invitation.payment_provider || 'demo';

  if (provider === 'razorpay') {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new Error('Missing Razorpay payment confirmation fields');
    }
    if (invitation.payment_order_id && razorpay_order_id !== invitation.payment_order_id) {
      throw new Error('Order ID mismatch');
    }
    const expected = crypto
      .createHmac('sha256', settings.razorpay_key_secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpay_signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      throw new Error('Invalid Razorpay payment signature');
    }
    return {
      verified: true,
      provider: 'razorpay',
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id
    };
  }

  if (provider === 'cashfree') {
    const orderId = body.order_id || invitation.payment_order_id;
    if (!orderId) throw new Error('Missing Cashfree order_id');
    const isProd = settings.cashfree_env === 'production';
    const endpoint = isProd
      ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`
      : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`;

    const resp = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-client-id': settings.cashfree_app_id,
        'x-client-secret': settings.cashfree_secret_key,
        'x-api-version': '2023-08-01'
      }
    });
    const data = await resp.json();
    if (!resp.ok || data.order_status !== 'PAID') {
      throw new Error(`Cashfree order not paid yet (status: ${data.order_status || 'unknown'})`);
    }
    return {
      verified: true,
      provider: 'cashfree',
      orderId,
      paymentId: `cf_paid_${data.cf_order_id || orderId}`
    };
  }

  // Demo verification — only allow if server is currently in demo mode
  let activeProvider = settings.payment_provider || 'demo';
  if (activeProvider === 'razorpay' && (!settings.razorpay_key_id || !settings.razorpay_key_secret)) {
    activeProvider = 'demo';
  }
  if (activeProvider === 'cashfree' && (!settings.cashfree_app_id || !settings.cashfree_secret_key)) {
    activeProvider = 'demo';
  }
  if (activeProvider !== 'demo') {
    throw new Error('Demo payment verification is disabled while live payment gateway is active.');
  }

  const orderId = body.order_id || invitation.payment_order_id;
  if (!orderId || orderId !== invitation.payment_order_id) {
    throw new Error('Demo order mismatch');
  }
  return {
    verified: true,
    provider: 'demo',
    orderId,
    paymentId: `demo_pay_${crypto.randomBytes(5).toString('hex')}`
  };
}

module.exports = {
  createPaymentOrder,
  verifyPayment
};

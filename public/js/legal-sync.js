(async function () {
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  try {
    const res = await fetch('/api/public/config');
    const { settings } = await res.json();
    if (!settings) return;
    const brand = settings.brand_name || 'Shagun Card';
    const rawWa = (settings.owner_whatsapp || '918540061778').replace(/\D/g, '');
    const displayPhone = rawWa.length === 12 && rawWa.startsWith('91') ? `+91 ${rawWa.slice(2)}` : `+${rawWa}`;
    const email = settings.support_email || 'angady056@gmail.com';
    const addr = settings.business_address || 'Munger, Bihar, India';

    document.querySelectorAll('[data-brand-name]').forEach((el) => (el.textContent = brand));
    document.querySelectorAll('[data-brand-mark]').forEach((el) => (el.textContent = brand.charAt(0).toUpperCase()));
    document.querySelectorAll('[data-support-phone]').forEach((el) => (el.textContent = displayPhone));
    document.querySelectorAll('[data-support-email]').forEach((el) => (el.textContent = email));
    document.querySelectorAll('[data-business-address]').forEach((el) => (el.textContent = addr));

    const waBtn = document.getElementById('contactWaBtn');
    if (waBtn) waBtn.href = `https://wa.me/${rawWa}?text=${encodeURIComponent(`Hi ${brand}! I need help with my wedding invitation.`)}`;
    const callBtn = document.getElementById('contactCallBtn');
    if (callBtn) callBtn.href = `tel:+${rawWa}`;
  } catch {}
})();

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');

// Load simple .env file if present (zero dependencies)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!(k in process.env)) process.env[k] = v;
    }
  }
}

const {
  db,
  UPLOADS_DIR,
  hashPassword,
  getAllSettings,
  getPublicSettings,
  updateSettings
} = require('./db');
const { createPaymentOrder, verifyPayment } = require('./payments');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const ADMIN_SESSIONS = new Map(); // token -> expiresAt

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
  '.ics': 'text/calendar; charset=utf-8'
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function sendFile(res, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
  });
  fs.createReadStream(filePath).pipe(res);
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function getBaseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function requireAdmin(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return false;
  const exp = ADMIN_SESSIONS.get(token);
  if (!exp || Date.now() > exp) {
    ADMIN_SESSIONS.delete(token);
    return false;
  }
  return true;
}

function safePayload(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
  const timeline = Array.isArray(p.timeline)
    ? p.timeline.slice(0, 10).map((t) => ({
        title: str(t?.title, 100),
        date: str(t?.date, 60),
        time: str(t?.time, 40),
        note: str(t?.note, 180)
      })).filter((t) => t.title)
    : [];
  const preWeddingEvents = Array.isArray(p.preWeddingEvents)
    ? p.preWeddingEvents.slice(0, 8).map((e) => ({
        title: str(e?.title, 100),
        date: str(e?.date, 60),
        time: str(e?.time, 40),
        location: str(e?.location, 140)
      })).filter((e) => e.title)
    : [];
  const gallery = Array.isArray(p.gallery)
    ? p.gallery.slice(0, 6).map((g) => str(g, 500)).filter((u) => u.startsWith('/uploads/') || u.startsWith('https://'))
    : [];

  return {
    tagline: str(p.tagline || "We're getting married", 120),
    taglineHindi: str(p.taglineHindi || 'शुभ विवाह निमंत्रण', 120),
    groomName: str(p.groomName || 'Aryan', 60),
    groomParents: str(p.groomParents, 160),
    groomBio: str(p.groomBio, 120),
    brideName: str(p.brideName || 'Meera', 60),
    brideParents: str(p.brideParents, 160),
    brideBio: str(p.brideBio, 120),
    welcomeMessage: str(p.welcomeMessage, 800),
    welcomeMessageHindi: str(p.welcomeMessageHindi, 800),
    weddingDate: str(p.weddingDate || '2027-02-14', 20),
    weddingTime: str(p.weddingTime || '19:30', 20),
    scratchPrompt: str(p.scratchPrompt || 'Scratch to Reveal', 60),
    scratchRevealTitle: str(p.scratchRevealTitle || 'Our forever begins', 80),
    venueName: str(p.venueName, 140),
    venueCity: str(p.venueCity, 100),
    venueAddress: str(p.venueAddress, 260),
    mapQuery: str(p.mapQuery || p.venueAddress || p.venueName, 240),
    mapUrl: str(p.mapUrl, 400),
    musicTrack: str(p.musicTrack || 'piano-romance', 40),
    customAudioUrl: p.customAudioUrl && String(p.customAudioUrl).startsWith('/uploads/') ? str(p.customAudioUrl, 200) : '',
    bilingual: Boolean(p.bilingual),
    timeline,
    preWeddingEvents,
    dressCodeWomen: str(p.dressCodeWomen, 240),
    dressCodeMen: str(p.dressCodeMen, 240),
    transportation: str(p.transportation, 350),
    accommodation: str(p.accommodation, 350),
    giftsNote: str(p.giftsNote, 350),
    rsvpEnabled: p.rsvpEnabled !== false,
    rsvpWhatsapp: str(p.rsvpWhatsapp, 25).replace(/[^\d+]/g, ''),
    gallery
  };
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  // Public studio settings & showcase demos
  if (method === 'GET' && pathname === '/api/public/config') {
    const demos = db
      .prepare('SELECT id, slug, theme, payload_json FROM invitations WHERE is_demo = 1 ORDER BY created_at ASC')
      .all()
      .map((row) => ({
        id: row.id,
        slug: row.slug,
        theme: row.theme,
        payload: JSON.parse(row.payload_json)
      }));
    return sendJson(res, 200, { settings: getPublicSettings(), demos });
  }

  // Slug availability check
  if (method === 'GET' && pathname === '/api/slug-check') {
    const raw = urlObj.searchParams.get('slug') || '';
    const slug = sanitizeSlug(raw);
    if (!slug || slug.length < 3) {
      return sendJson(res, 200, { available: false, slug, reason: 'Use at least 3 letters or numbers' });
    }
    const reserved = new Set(['admin', 'create', 'api', 'demo', 'manage', 'login', 'health']);
    if (reserved.has(slug)) {
      return sendJson(res, 200, { available: false, slug, reason: 'This link name is reserved' });
    }
    const found = db.prepare('SELECT id, status FROM invitations WHERE slug = ?').get(slug);
    if (!found) {
      return sendJson(res, 200, { available: true, slug });
    }
    const ignoreId = urlObj.searchParams.get('ignoreId') || '';
    if (ignoreId && found.id === ignoreId) {
      return sendJson(res, 200, { available: true, slug });
    }
    return sendJson(res, 200, { available: false, slug, reason: 'Already taken — try adding a year like -2027' });
  }

  // Upload image (base64 JSON) for gallery or custom audio
  if (method === 'POST' && pathname === '/api/upload') {
    const body = await readJsonBody(req, 7 * 1024 * 1024);
    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp)|audio\/(?:mpeg|mp3|ogg|wav));base64,(.+)$/i);
    if (!match) {
      return sendJson(res, 400, { error: 'Unsupported file format. Please upload JPG, PNG, WebP, or MP3.' });
    }
    const mime = match[1].toLowerCase();
    const extMap = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/ogg': '.ogg',
      'audio/wav': '.wav'
    };
    const ext = extMap[mime] || '.bin';
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 5 * 1024 * 1024) {
      return sendJson(res, 400, { error: 'File must be under 5 MB.' });
    }
    const filename = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
    return sendJson(res, 200, { url: `/uploads/${filename}` });
  }

  // Create or update a draft invitation before checkout
  if (method === 'POST' && pathname === '/api/invitations') {
    const body = await readJsonBody(req);
    const settings = getAllSettings();
    const allowedThemes = new Set(['sage-garden', 'royal-maroon', 'blush-garden', 'midnight-emerald']);
    const theme = allowedThemes.has(body.theme) ? body.theme : 'sage-garden';
    const payload = safePayload(body.payload);

    let slug = sanitizeSlug(body.slug || `${payload.groomName}-and-${payload.brideName}`);
    if (slug.length < 3) slug = `wedding-${crypto.randomBytes(3).toString('hex')}`;

    const customerName = String(body.customer_name || `${payload.groomName} & ${payload.brideName}`).trim().slice(0, 120);
    const customerEmail = String(body.customer_email || '').trim().slice(0, 140);
    const customerPhone = String(body.customer_phone || '').trim().slice(0, 30);

    const amountPaise = Math.max(100, Math.round(Number(settings.price_inr || 499) * 100));
    const currency = settings.currency || 'INR';
    const now = new Date().toISOString();

    // Update existing draft if draftId + manageToken provided
    if (body.draftId && body.manageToken) {
      const existing = db.prepare('SELECT * FROM invitations WHERE id = ? AND manage_token = ?').get(body.draftId, body.manageToken);
      if (existing && existing.status === 'draft') {
        const collision = db.prepare('SELECT id FROM invitations WHERE slug = ? AND id != ?').get(slug, existing.id);
        if (collision) {
          return sendJson(res, 409, { error: 'This custom link name is already taken. Please choose another.' });
        }
        db.prepare(`
          UPDATE invitations
          SET slug = ?, theme = ?, customer_name = ?, customer_email = ?, customer_phone = ?,
              payload_json = ?, amount_paise = ?, currency = ?, updated_at = ?
          WHERE id = ?
        `).run(slug, theme, customerName, customerEmail, customerPhone, JSON.stringify(payload), amountPaise, currency, now, existing.id);

        return sendJson(res, 200, {
          id: existing.id,
          slug,
          manageToken: existing.manage_token,
          amountPaise,
          currency
        });
      }
    }

    const collision = db.prepare('SELECT id FROM invitations WHERE slug = ?').get(slug);
    if (collision) {
      return sendJson(res, 409, { error: 'This custom link name is already taken. Try adding a number or year.' });
    }

    const id = crypto.randomUUID();
    const manageToken = crypto.randomBytes(18).toString('hex');
    db.prepare(`
      INSERT INTO invitations (
        id, slug, theme, status, is_demo, manage_token,
        customer_name, customer_email, customer_phone,
        payload_json, amount_paise, currency, created_at, updated_at
      ) VALUES (?, ?, ?, 'draft', 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      slug,
      theme,
      manageToken,
      customerName,
      customerEmail,
      customerPhone,
      JSON.stringify(payload),
      amountPaise,
      currency,
      now,
      now
    );

    return sendJson(res, 201, { id, slug, manageToken, amountPaise, currency });
  }

  // Create payment order for a draft invitation
  if (method === 'POST' && pathname === '/api/payments/create-order') {
    const body = await readJsonBody(req);
    const inv = db.prepare('SELECT * FROM invitations WHERE id = ?').get(body.invitationId);
    if (!inv) return sendJson(res, 404, { error: 'Invitation not found' });
    if (inv.status === 'paid') {
      return sendJson(res, 200, {
        alreadyPaid: true,
        slug: inv.slug,
        inviteUrl: `${getBaseUrl(req)}/i/${inv.slug}`,
        manageUrl: `${getBaseUrl(req)}/manage/${inv.slug}?token=${inv.manage_token}`
      });
    }

    const settings = getAllSettings();
    const order = await createPaymentOrder({ invitation: inv, settings, baseUrl: getBaseUrl(req) });

    db.prepare('UPDATE invitations SET payment_provider = ?, payment_order_id = ?, updated_at = ? WHERE id = ?').run(
      order.provider,
      order.orderId,
      new Date().toISOString(),
      inv.id
    );

    return sendJson(res, 200, {
      invitationId: inv.id,
      slug: inv.slug,
      brandName: settings.brand_name,
      ...order
    });
  }

  // Submit Razorpay.me payment reference for owner verification
  if (method === 'POST' && pathname === '/api/payments/submit-proof') {
    const body = await readJsonBody(req);
    const inv = db.prepare('SELECT * FROM invitations WHERE id = ?').get(body.invitationId);
    if (!inv) return sendJson(res, 404, { error: 'Invitation not found' });
    const refId = String(body.payment_ref || '').trim().slice(0, 80);
    if (!refId || refId.length < 4) {
      return sendJson(res, 400, { error: 'Please enter your Razorpay Payment ID or UPI Reference number.' });
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE invitations
      SET payment_provider = 'razorpay_me', payment_id = ?, updated_at = ?
      WHERE id = ?
    `).run(refId, now, inv.id);
    const baseUrl = getBaseUrl(req);
    return sendJson(res, 200, {
      success: true,
      pendingApproval: true,
      slug: inv.slug,
      paymentRef: refId,
      inviteUrl: `${baseUrl}/i/${inv.slug}`,
      previewUrl: `${baseUrl}/i/${inv.slug}?token=${inv.manage_token}`,
      manageUrl: `${baseUrl}/manage/${inv.slug}?token=${inv.manage_token}`
    });
  }

  // Verify payment & unlock instant shareable link
  if (method === 'POST' && pathname === '/api/payments/verify') {
    const body = await readJsonBody(req);
    const inv = db.prepare('SELECT * FROM invitations WHERE id = ?').get(body.invitationId);
    if (!inv) return sendJson(res, 404, { error: 'Invitation not found' });

    const settings = getAllSettings();
    const result = await verifyPayment({ invitation: inv, body, settings });
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE invitations
      SET status = 'paid', payment_provider = ?, payment_order_id = ?, payment_id = ?, paid_at = ?, updated_at = ?
      WHERE id = ?
    `).run(result.provider, result.orderId, result.paymentId, now, now, inv.id);

    const baseUrl = getBaseUrl(req);
    return sendJson(res, 200, {
      success: true,
      slug: inv.slug,
      inviteUrl: `${baseUrl}/i/${inv.slug}`,
      manageUrl: `${baseUrl}/manage/${inv.slug}?token=${inv.manage_token}`,
      paymentId: result.paymentId
    });
  }

  // Fetch public invitation data by slug
  const invGetMatch = pathname.match(/^\/api\/invitations\/([a-z0-9-]+)$/);
  if (method === 'GET' && invGetMatch) {
    const slug = invGetMatch[1];
    const inv = db.prepare('SELECT * FROM invitations WHERE slug = ?').get(slug);
    if (!inv) return sendJson(res, 404, { error: 'Invitation not found' });

    const token = urlObj.searchParams.get('token') || '';
    const isOwnerPreview = token && token === inv.manage_token;

    if (inv.status === 'disabled') {
      return sendJson(res, 403, { error: 'This invitation link is currently inactive.' });
    }
    if (inv.status !== 'paid' && !isOwnerPreview) {
      return sendJson(res, 402, { error: 'This invitation is awaiting payment activation.' });
    }

    if (!isOwnerPreview) {
      db.prepare('UPDATE invitations SET views_count = views_count + 1 WHERE id = ?').run(inv.id);
    }

    return sendJson(res, 200, {
      slug: inv.slug,
      theme: inv.theme,
      isDemo: Boolean(inv.is_demo),
      status: inv.status,
      payload: JSON.parse(inv.payload_json),
      brand: getPublicSettings()
    });
  }

  // Submit RSVP for an invitation
  const rsvpPostMatch = pathname.match(/^\/api\/invitations\/([a-z0-9-]+)\/rsvp$/);
  if (method === 'POST' && rsvpPostMatch) {
    const slug = rsvpPostMatch[1];
    const inv = db.prepare('SELECT * FROM invitations WHERE slug = ? AND status = ?').get(slug, 'paid');
    if (!inv) return sendJson(res, 404, { error: 'Invitation not found' });

    const body = await readJsonBody(req);
    const guestName = String(body.guest_name || '').trim().slice(0, 120);
    if (!guestName) return sendJson(res, 400, { error: 'Please enter your name.' });

    const attending = body.attending === 'no' ? 'no' : 'yes';
    const guestsCount = Math.min(20, Math.max(1, Number(body.guests_count || 1)));
    const guestEmail = String(body.guest_email || '').trim().slice(0, 140);
    const guestPhone = String(body.guest_phone || '').trim().slice(0, 30);
    const message = String(body.message || '').trim().slice(0, 600);

    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO rsvps (id, invitation_id, guest_name, guest_email, guest_phone, attending, guests_count, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, inv.id, guestName, guestEmail, guestPhone, attending, guestsCount, message, new Date().toISOString());

    return sendJson(res, 201, { success: true, id });
  }

  // Couple private manage portal API (GET & PUT)
  const manageMatch = pathname.match(/^\/api\/manage\/([a-z0-9-]+)$/);
  if (manageMatch) {
    const slug = manageMatch[1];
    const token = urlObj.searchParams.get('token') || req.headers['x-manage-token'] || '';
    const inv = db.prepare('SELECT * FROM invitations WHERE slug = ?').get(slug);
    if (!inv || !token || token !== inv.manage_token) {
      return sendJson(res, 401, { error: 'Invalid or missing private access link.' });
    }

    if (method === 'GET') {
      const rsvps = db
        .prepare('SELECT * FROM rsvps WHERE invitation_id = ? ORDER BY created_at DESC')
        .all(inv.id);
      return sendJson(res, 200, {
        invitation: {
          id: inv.id,
          slug: inv.slug,
          theme: inv.theme,
          status: inv.status,
          views_count: inv.views_count,
          paid_at: inv.paid_at,
          created_at: inv.created_at,
          inviteUrl: `${getBaseUrl(req)}/i/${inv.slug}`,
          payload: JSON.parse(inv.payload_json)
        },
        rsvps
      });
    }

    if (method === 'PUT') {
      const body = await readJsonBody(req);
      const allowedThemes = new Set(['sage-garden', 'royal-maroon', 'blush-garden', 'midnight-emerald']);
      const theme = allowedThemes.has(body.theme) ? body.theme : inv.theme;
      const payload = safePayload(body.payload);
      db.prepare('UPDATE invitations SET theme = ?, payload_json = ?, updated_at = ? WHERE id = ?').run(
        theme,
        JSON.stringify(payload),
        new Date().toISOString(),
        inv.id
      );
      return sendJson(res, 200, { success: true });
    }
  }

  // Admin login
  if (method === 'POST' && pathname === '/api/admin/login') {
    const body = await readJsonBody(req);
    const settings = getAllSettings();
    const entered = hashPassword(String(body.password || ''));
    if (entered !== settings.admin_password_hash) {
      return sendJson(res, 401, { error: 'Incorrect admin password.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    ADMIN_SESSIONS.set(token, Date.now() + 24 * 60 * 60 * 1000);
    return sendJson(res, 200, { token });
  }

  // Protected Admin Endpoints
  if (pathname.startsWith('/api/admin/')) {
    if (!requireAdmin(req)) {
      return sendJson(res, 401, { error: 'Admin authentication required.' });
    }

    if (method === 'GET' && pathname === '/api/admin/dashboard') {
      const settings = getAllSettings();
      const invites = db
        .prepare(`
          SELECT i.*,
            (SELECT COUNT(*) FROM rsvps r WHERE r.invitation_id = i.id) as rsvp_count
          FROM invitations i
          ORDER BY i.is_demo ASC, i.created_at DESC
        `)
        .all()
        .map((row) => ({
          id: row.id,
          slug: row.slug,
          theme: row.theme,
          status: row.status,
          is_demo: Boolean(row.is_demo),
          manage_token: row.manage_token,
          customer_name: row.customer_name,
          customer_email: row.customer_email,
          customer_phone: row.customer_phone,
          amount_paise: row.amount_paise,
          currency: row.currency,
          payment_provider: row.payment_provider,
          payment_id: row.payment_id,
          views_count: row.views_count,
          rsvp_count: row.rsvp_count,
          created_at: row.created_at,
          paid_at: row.paid_at,
          payload: JSON.parse(row.payload_json),
          inviteUrl: `${getBaseUrl(req)}/i/${row.slug}`,
          manageUrl: `${getBaseUrl(req)}/manage/${row.slug}?token=${row.manage_token}`
        }));

      const paidCustomerInvites = invites.filter((i) => !i.is_demo && i.status === 'paid');
      const totalRevenueInr = paidCustomerInvites.reduce((sum, i) => sum + Math.round((i.amount_paise || 0) / 100), 0);
      const totalViews = invites.reduce((sum, i) => sum + (i.views_count || 0), 0);
      const totalRsvps = invites.reduce((sum, i) => sum + (i.rsvp_count || 0), 0);

      return sendJson(res, 200, {
        stats: {
          totalRevenueInr,
          paidCount: paidCustomerInvites.length,
          draftCount: invites.filter((i) => !i.is_demo && i.status === 'draft').length,
          totalViews,
          totalRsvps
        },
        invitations: invites,
        settings: {
          brand_name: settings.brand_name,
          brand_tagline: settings.brand_tagline,
          price_inr: settings.price_inr,
          mrp_inr: settings.mrp_inr,
          currency: settings.currency,
          owner_whatsapp: settings.owner_whatsapp,
          support_email: settings.support_email,
          business_address: settings.business_address || 'Munger, Bihar, India',
          payment_provider: settings.payment_provider,
          razorpay_me_url: settings.razorpay_me_url || 'https://razorpay.me/@angadkumar4512',
          razorpay_key_id: settings.razorpay_key_id,
          razorpay_key_secret: settings.razorpay_key_secret ? '••••••••' : '',
          cashfree_app_id: settings.cashfree_app_id,
          cashfree_secret_key: settings.cashfree_secret_key ? '••••••••' : '',
          cashfree_env: settings.cashfree_env
        }
      });
    }

    if (method === 'PUT' && pathname === '/api/admin/settings') {
      const body = await readJsonBody(req);
      updateSettings(body);
      return sendJson(res, 200, { success: true, settings: getPublicSettings() });
    }

    const adminInvMatch = pathname.match(/^\/api\/admin\/invitations\/([a-zA-Z0-9-]+)$/);
    if (adminInvMatch) {
      const id = adminInvMatch[1];
      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const allowedStatuses = new Set(['paid', 'draft', 'disabled']);
        if (!allowedStatuses.has(body.status)) {
          return sendJson(res, 400, { error: 'Invalid status' });
        }
        const now = new Date().toISOString();
        if (body.status === 'paid') {
          db.prepare(
            "UPDATE invitations SET status = 'paid', payment_provider = COALESCE(NULLIF(payment_provider,''), 'manual'), payment_id = COALESCE(NULLIF(payment_id,''), 'manual_approved'), paid_at = COALESCE(NULLIF(paid_at,''), ?), updated_at = ? WHERE id = ?"
          ).run(now, now, id);
        } else {
          db.prepare('UPDATE invitations SET status = ?, updated_at = ? WHERE id = ?').run(body.status, now, id);
        }
        return sendJson(res, 200, { success: true });
      }
      if (method === 'DELETE') {
        db.prepare('DELETE FROM invitations WHERE id = ?').run(id);
        return sendJson(res, 200, { success: true });
      }
    }
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, urlObj);
    }

    // Uploaded files
    if (pathname.startsWith('/uploads/')) {
      const safeName = path.basename(pathname);
      return sendFile(res, path.join(UPLOADS_DIR, safeName));
    }

    // App routes
    if (pathname === '/' || pathname === '/index.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'index.html'));
    }
    if (pathname === '/create' || pathname === '/create.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'create.html'));
    }
    if (pathname === '/admin' || pathname === '/admin.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'admin.html'));
    }
    if (pathname === '/privacy' || pathname === '/privacy.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'privacy.html'));
    }
    if (pathname === '/terms' || pathname === '/terms.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'terms.html'));
    }
    if (pathname === '/refund' || pathname === '/refund.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'refund.html'));
    }
    if (pathname === '/contact' || pathname === '/contact.html') {
      return sendFile(res, path.join(PUBLIC_DIR, 'contact.html'));
    }
    if (/^\/i\/[a-z0-9-]+\/?$/.test(pathname)) {
      return sendFile(res, path.join(PUBLIC_DIR, 'invite.html'));
    }
    if (/^\/manage\/[a-z0-9-]+\/?$/.test(pathname)) {
      return sendFile(res, path.join(PUBLIC_DIR, 'manage.html'));
    }

    // Static assets in /public
    const resolved = path.normalize(path.join(PUBLIC_DIR, pathname));
    if (resolved.startsWith(PUBLIC_DIR) && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return sendFile(res, resolved);
    }

    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>404 — Page Not Found</h1><p><a href="/">Return to Home</a></p>');
  } catch (err) {
    console.error('[Server Error]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message || 'Internal Server Error' });
    }
  }
});

server.listen(PORT, () => {
  console.log(`NoorVows Wedding Studio running at http://localhost:${PORT}`);
});

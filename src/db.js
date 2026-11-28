'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'invitations.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS invitations (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    theme TEXT NOT NULL DEFAULT 'sage-garden',
    status TEXT NOT NULL DEFAULT 'draft',
    is_demo INTEGER NOT NULL DEFAULT 0,
    manage_token TEXT NOT NULL,
    customer_name TEXT DEFAULT '',
    customer_email TEXT DEFAULT '',
    customer_phone TEXT DEFAULT '',
    payload_json TEXT NOT NULL,
    amount_paise INTEGER NOT NULL DEFAULT 49900,
    currency TEXT NOT NULL DEFAULT 'INR',
    payment_provider TEXT DEFAULT '',
    payment_order_id TEXT DEFAULT '',
    payment_id TEXT DEFAULT '',
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    paid_at TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS rsvps (
    id TEXT PRIMARY KEY,
    invitation_id TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    guest_email TEXT DEFAULT '',
    guest_phone TEXT DEFAULT '',
    attending TEXT NOT NULL DEFAULT 'yes',
    guests_count INTEGER NOT NULL DEFAULT 1,
    message TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_invitations_slug ON invitations(slug);
  CREATE INDEX IF NOT EXISTS idx_invitations_status ON invitations(status);
  CREATE INDEX IF NOT EXISTS idx_rsvps_invitation ON rsvps(invitation_id);
`);

function hashPassword(plain) {
  return crypto.createHash('sha256').update('noorvows-salt:' + plain).digest('hex');
}

function initDefaultSettings() {
  const defaults = {
    brand_name: process.env.BRAND_NAME || 'Shagun Card',
    brand_tagline: process.env.BRAND_TAGLINE || 'Luxury Interactive Wedding Invitations',
    price_inr: process.env.PRICE_INR || '499',
    mrp_inr: process.env.MRP_INR || '1499',
    currency: 'INR',
    owner_whatsapp: process.env.OWNER_WHATSAPP || '918540061778',
    support_email: process.env.SUPPORT_EMAIL || 'angady056@gmail.com',
    business_address: process.env.BUSINESS_ADDRESS || 'Munger, Bihar, India',
    payment_provider: process.env.PAYMENT_PROVIDER || 'razorpay_me',
    razorpay_me_url: process.env.RAZORPAY_ME_URL || 'https://razorpay.me/@angadkumar4512',
    razorpay_key_id: process.env.RAZORPAY_KEY_ID || '',
    razorpay_key_secret: process.env.RAZORPAY_KEY_SECRET || '',
    cashfree_app_id: process.env.CASHFREE_APP_ID || '',
    cashfree_secret_key: process.env.CASHFREE_SECRET_KEY || '',
    cashfree_env: process.env.CASHFREE_ENV || 'sandbox',
    admin_password_hash: hashPassword(process.env.ADMIN_PASSWORD || 'admin123')
  };

  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaults)) {
    insert.run(k, String(v));
  }
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

function getPublicSettings() {
  const s = getAllSettings();
  let effectiveProvider = s.payment_provider || 'demo';
  if (effectiveProvider === 'razorpay' && (!s.razorpay_key_id || !s.razorpay_key_secret)) {
    effectiveProvider = 'demo';
  }
  if (effectiveProvider === 'cashfree' && (!s.cashfree_app_id || !s.cashfree_secret_key)) {
    effectiveProvider = 'demo';
  }
  return {
    brand_name: s.brand_name,
    brand_tagline: s.brand_tagline,
    price_inr: Number(s.price_inr || 499),
    mrp_inr: Number(s.mrp_inr || 1499),
    currency: s.currency || 'INR',
    owner_whatsapp: s.owner_whatsapp || '',
    support_email: s.support_email || '',
    business_address: s.business_address || 'Munger, Bihar, India',
    payment_provider: effectiveProvider,
    configured_provider: s.payment_provider || 'razorpay_me',
    razorpay_me_url: s.razorpay_me_url || 'https://razorpay.me/@angadkumar4512',
    razorpay_key_id: effectiveProvider === 'razorpay' ? s.razorpay_key_id : '',
    cashfree_env: s.cashfree_env || 'sandbox'
  };
}

function updateSettings(updates) {
  const allowed = [
    'brand_name',
    'brand_tagline',
    'price_inr',
    'mrp_inr',
    'currency',
    'owner_whatsapp',
    'support_email',
    'business_address',
    'payment_provider',
    'razorpay_me_url',
    'razorpay_key_id',
    'razorpay_key_secret',
    'cashfree_app_id',
    'cashfree_secret_key',
    'cashfree_env'
  ];
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      // Do not overwrite secrets with masked placeholders
      if ((key === 'razorpay_key_secret' || key === 'cashfree_secret_key') && updates[key] === '••••••••') {
        continue;
      }
      upsert.run(key, String(updates[key]).trim());
    }
  }
  if (updates.new_admin_password && String(updates.new_admin_password).trim().length >= 4) {
    upsert.run('admin_password_hash', hashPassword(String(updates.new_admin_password).trim()));
  }
}

function seedDemoInvitations() {
  const existing = db.prepare('SELECT COUNT(*) as c FROM invitations WHERE is_demo = 1').get();
  if (existing.c > 0) return;

  const now = new Date().toISOString();
  const demos = [
    {
      slug: 'demo-sage-garden',
      theme: 'sage-garden',
      payload: {
        tagline: "We're getting married",
        taglineHindi: 'शुभ विवाह निमंत्रण',
        groomName: 'Aryan',
        groomParents: 'Son of Mr. Rajesh & Mrs. Sunita Mehta',
        groomBio: 'B.Tech, MBA · Product Architect',
        brideName: 'Meera',
        brideParents: 'Daughter of Mr. Vikram & Mrs. Kavita Kapoor',
        brideBio: 'MBBS, MD · Pediatrician',
        welcomeMessage:
          'We are honored to welcome you to the Wedding ceremony of Aryan & Meera as they begin their journey together in faith and love. We thank you for being part of this blessed occasion.',
        welcomeMessageHindi:
          'आर्यन और मीरा के शुभ विवाह समारोह में आपका हार्दिक स्वागत है। उनके नए जीवन की शुरुआत में आपका स्नेह और आशीर्वाद हमारे लिए अनमोल है।',
        weddingDate: '2027-02-14',
        weddingTime: '19:30',
        scratchPrompt: 'Scratch to Reveal',
        scratchRevealTitle: 'Our forever begins',
        venueName: 'The Royal Pavilion Gardens',
        venueCity: 'Udaipur, Rajasthan',
        venueAddress: 'Fateh Sagar Lake Road, Udaipur, Rajasthan 313001',
        mapQuery: 'Fateh Sagar Lake, Udaipur, Rajasthan',
        musicTrack: 'piano-romance',
        bilingual: true,
        timeline: [
          { title: 'Guest Arrival & Welcome Drinks', date: 'Feb 14, 2027', time: '6:30 PM', note: 'We warmly welcome you with floral garlands' },
          { title: 'Baraat & Varmala', date: 'Feb 14, 2027', time: '7:30 PM', note: 'Your presence means a lot to us' },
          { title: 'Wedding Pheras & Dinner', date: 'Feb 14, 2027', time: '9:00 PM', note: 'Royal courtyard feast under the stars' }
        ],
        preWeddingEvents: [
          { title: 'Mehendi', date: 'Feb 12, 2027', time: '4:00 PM', location: 'At Courtyard Lawn' },
          { title: 'Haldi', date: 'Feb 13, 2027', time: '10:30 AM', location: 'At Poolside Terrace' },
          { title: 'Sangeet Night', date: 'Feb 13, 2027', time: '7:30 PM', location: 'At Grand Ballroom' }
        ],
        dressCodeWomen: 'Elegant pastel lehengas, floral sarees, or sage & champagne formal attire.',
        dressCodeMen: 'Classic bandhgala, ivory sherwani, or tailored lounge suits.',
        transportation: 'Complimentary shuttle service runs every 20 minutes from Udaipur City Palace Gate starting at 5:30 PM.',
        accommodation: 'Special guest rates reserved at The Lakeview Heritage Hotel (5 min from venue). Mention code ARYANMEERA27.',
        giftsNote: 'Your love, blessings, and presence with us on our special day is the greatest gift we could ever ask for.',
        rsvpEnabled: true,
        rsvpWhatsapp: '',
        gallery: []
      }
    },
    {
      slug: 'demo-royal-maroon',
      theme: 'royal-maroon',
      payload: {
        tagline: 'Royal Wedding Invitation',
        taglineHindi: 'शाही विवाह उत्सव',
        groomName: 'Devansh',
        groomParents: 'Son of Thakur Pratap & Rani Devika Rathore',
        groomBio: 'Architect · Jaipur',
        brideName: 'Ananya',
        brideParents: 'Daughter of Mr. Sanjay & Mrs. Vandana Singhania',
        brideBio: 'Classical Dancer & Designer',
        welcomeMessage:
          'With the blessings of our elders, we cordially invite you and your family to celebrate the royal union of Devansh & Ananya amidst palace lights and timeless traditions.',
        welcomeMessageHindi:
          'बड़ों के आशीर्वाद से, देवांश और अनन्या के शाही विवाह उत्सव में सपरिवार पधारने का स्नेहभरा निमंत्रण।',
        weddingDate: '2027-03-06',
        weddingTime: '20:00',
        scratchPrompt: 'Scratch to Reveal',
        scratchRevealTitle: 'Two souls, one royal destiny',
        venueName: 'Rambagh Heritage Courtyard',
        venueCity: 'Jaipur, Rajasthan',
        venueAddress: 'Bhawani Singh Road, Jaipur, Rajasthan 302005',
        mapQuery: 'Rambagh Palace, Jaipur, Rajasthan',
        musicTrack: 'sitar-harp',
        bilingual: true,
        timeline: [
          { title: 'Royal Welcome & Shehnai', date: 'Mar 06, 2027', time: '6:30 PM', note: 'Traditional tilak & rose petal shower' },
          { title: 'Grand Baraat & Jaimala', date: 'Mar 06, 2027', time: '8:00 PM', note: 'Palace courtyard procession' },
          { title: 'Royal Banquet & Reception', date: 'Mar 06, 2027', time: '9:30 PM', note: 'Heritage Rajasthani dining experience' }
        ],
        preWeddingEvents: [
          { title: 'Haldi & Phoolon Ki Holi', date: 'Mar 05, 2027', time: '11:00 AM', location: 'Sunlit Haveli Verandah' },
          { title: 'Royal Sangeet Gala', date: 'Mar 05, 2027', time: '8:00 PM', location: 'Darbar Hall' }
        ],
        dressCodeWomen: 'Regal crimson, silk sarees, or gold-embroidered traditional ensembles.',
        dressCodeMen: 'Classic jodhpuri, ivory or maroon sherwani with safa.',
        transportation: 'Valet parking and palace vintage shuttles available from the main gate.',
        accommodation: 'Guest suites reserved at Heritage Haveli Retreat. Use code ROYAL2027.',
        giftsNote: 'No boxed gifts please — your warm blessings and joyful presence mean the world to us.',
        rsvpEnabled: true,
        rsvpWhatsapp: '',
        gallery: []
      }
    },
    {
      slug: 'demo-blush-garden',
      theme: 'blush-garden',
      payload: {
        tagline: 'Together with their families',
        taglineHindi: 'स्नेह निमंत्रण',
        groomName: 'Kabir',
        groomParents: 'Son of Mr. Arun & Mrs. Nisha Malhotra',
        groomBio: 'Creative Director · Mumbai',
        brideName: 'Rhea',
        brideParents: 'Daughter of Dr. Sameer & Mrs. Priya Deshmukh',
        brideBio: 'Interior Stylist · Pune',
        welcomeMessage:
          'Under blooming roses and golden sunset skies, Kabir & Rhea invite you to witness their vows, share laughter, and dance into forever.',
        welcomeMessageHindi:
          'कबीर और रिया के प्रेम और विश्वास के इस खूबसूरत सफ़र में शामिल होने के लिए आपका हार्दिक स्वागत है।',
        weddingDate: '2027-01-24',
        weddingTime: '17:00',
        scratchPrompt: 'Scratch to Reveal',
        scratchRevealTitle: 'A lifetime of love begins',
        venueName: 'Villa Magnolia Lawn',
        venueCity: 'Alibaug, Maharashtra',
        venueAddress: 'Mandwa Jetty Road, Alibaug, Maharashtra 402201',
        mapQuery: 'Alibaug, Maharashtra',
        musicTrack: 'classical-strings',
        bilingual: false,
        timeline: [
          { title: 'Garden High Tea', date: 'Jan 24, 2027', time: '4:30 PM', note: 'Artisanal teas & acoustic melodies' },
          { title: 'Sunset Vows & Ceremony', date: 'Jan 24, 2027', time: '5:30 PM', note: 'Floral mandap by the lawn' },
          { title: 'Candlelight Dinner & Toast', date: 'Jan 24, 2027', time: '8:00 PM', note: 'Open-air celebration under fairy lights' }
        ],
        preWeddingEvents: [
          { title: 'Mehendi Brunch', date: 'Jan 23, 2027', time: '12:00 PM', location: 'The Rose Conservatory' },
          { title: 'Cocktail & Sundowner', date: 'Jan 23, 2027', time: '6:30 PM', location: 'Cabana Deck' }
        ],
        dressCodeWomen: 'Soft blush, dusty rose, ivory organza, or pastel floral drapes.',
        dressCodeMen: 'Linen suits, pastel kurtas, or light beige bandhgalas.',
        transportation: 'Private ferry transfers arranged from Gateway of India to Mandwa Jetty.',
        accommodation: 'Boutique garden villas reserved at Magnolia Retreat.',
        giftsNote: 'Your presence and heartfelt wishes are the most cherished gift of all.',
        rsvpEnabled: true,
        rsvpWhatsapp: '',
        gallery: []
      }
    },
    {
      slug: 'demo-midnight-emerald',
      theme: 'midnight-emerald',
      payload: {
        tagline: "We're getting married",
        taglineHindi: 'शुभ विवाह',
        groomName: 'Zayn',
        groomParents: 'Son of Mr. Tariq & Mrs. Farah Malik',
        groomBio: 'B.E., M.S. · Data Scientist',
        brideName: 'Nora',
        brideParents: 'Daughter of Mr. Imran & Mrs. Nadia Siddiqui',
        brideBio: 'MBBS, MD · Pediatrician',
        welcomeMessage:
          'We are honored to welcome you to the Wedding ceremony of Zayn & Nora as they begin their journey together in faith and love. We thank you for being part of this blessed occasion.',
        welcomeMessageHindi:
          'ज़ैन और नोरा के इस पावन विवाह समारोह में आपका तहे-दिल से स्वागत है। आपकी दुआएँ और उपस्थिति हमारे लिए सबसे बड़ा तोहफ़ा है।',
        weddingDate: '2027-04-10',
        weddingTime: '19:00',
        scratchPrompt: 'Scratch to Reveal',
        scratchRevealTitle: 'Our forever begins',
        venueName: 'The Emerald Grand Hall',
        venueCity: 'New Delhi',
        venueAddress: 'Chattarpur Farms, Mehrauli, New Delhi 110074',
        mapQuery: 'Chattarpur, New Delhi',
        musicTrack: 'piano-romance',
        bilingual: false,
        timeline: [
          { title: 'Guest Arrival', date: 'Apr 10, 2027', time: '6:30 PM', note: 'We welcome you with warm hearts' },
          { title: 'Wedding Ceremony', date: 'Apr 10, 2027', time: '7:30 PM', note: 'Your presence means a lot' },
          { title: 'Grand Reception', date: 'Apr 10, 2027', time: '9:00 PM', note: 'An unforgettable evening of dining & celebration' }
        ],
        preWeddingEvents: [
          { title: 'Mehendi', date: 'Apr 08, 2027', time: '6:30 PM', location: "At Bride's Residence" },
          { title: 'Haldi & Dholki', date: 'Apr 09, 2027', time: '7:00 PM', location: "At Groom's Residence" }
        ],
        dressCodeWomen: 'Emerald, antique gold, or ivory evening formal & traditional couture.',
        dressCodeMen: 'Classic black-tie, emerald velvet jacket, or tailored sherwani.',
        transportation: 'Chauffeured shuttle service available from Qutub Minar Metro Station starting at 5:45 PM.',
        accommodation: 'Special rates reserved at The Grand Palace Hotel (5 min from venue). Use code ZAYNNORA27.',
        giftsNote: 'Your love, blessings, and presence are the greatest gift we could ever ask for.',
        rsvpEnabled: true,
        rsvpWhatsapp: '',
        gallery: []
      }
    }
  ];

  const insert = db.prepare(`
    INSERT INTO invitations (
      id, slug, theme, status, is_demo, manage_token,
      customer_name, customer_email, customer_phone,
      payload_json, amount_paise, currency, payment_provider,
      payment_order_id, payment_id, views_count, created_at, updated_at, paid_at
    ) VALUES (?, ?, ?, 'paid', 1, ?, 'Studio Demo', 'demo@noorvows.com', '', ?, 49900, 'INR', 'demo', 'demo_order', 'demo_pay', 0, ?, ?, ?)
  `);

  for (const d of demos) {
    insert.run(
      crypto.randomUUID(),
      d.slug,
      d.theme,
      crypto.randomBytes(16).toString('hex'),
      JSON.stringify(d.payload),
      now,
      now,
      now
    );
  }
}

initDefaultSettings();
seedDemoInvitations();

module.exports = {
  db,
  DATA_DIR,
  UPLOADS_DIR,
  hashPassword,
  getAllSettings,
  getPublicSettings,
  updateSettings
};

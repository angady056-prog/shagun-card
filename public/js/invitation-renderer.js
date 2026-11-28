(function (global) {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatWeddingDate(dateStr, timeStr) {
    try {
      const safeDate = dateStr || '2027-02-14';
      const safeTime = timeStr || '19:30';
      const dt = new Date(`${safeDate}T${safeTime}:00`);
      if (isNaN(dt.getTime())) throw new Error('Invalid date');
      const fullDate = dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const dayName = dt.toLocaleDateString('en-US', { weekday: 'long' });
      const timeLabel = dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      return { dt, fullDate, dayName, timeLabel };
    } catch {
      return {
        dt: new Date('2027-02-14T19:30:00'),
        fullDate: dateStr || 'February 14, 2027',
        dayName: 'Sunday',
        timeLabel: timeStr || '7:30 PM'
      };
    }
  }

  function buildGoogleCalendarUrl(payload, dateInfo) {
    const start = dateInfo.dt;
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const title = encodeURIComponent(`${payload.groomName} & ${payload.brideName}'s Wedding`);
    const details = encodeURIComponent(payload.welcomeMessage || 'Join us in celebrating our wedding!');
    const location = encodeURIComponent([payload.venueName, payload.venueAddress || payload.venueCity].filter(Boolean).join(', '));
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${fmt(start)}/${fmt(end)}&details=${details}&location=${location}`;
  }

  function downloadIcsFile(payload, dateInfo) {
    const start = dateInfo.dt;
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const loc = [payload.venueName, payload.venueAddress || payload.venueCity].filter(Boolean).join(', ');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NoorVows//Wedding Invitation//EN',
      'BEGIN:VEVENT',
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${payload.groomName} & ${payload.brideName} - Wedding Ceremony`,
      `DESCRIPTION:${(payload.welcomeMessage || '').replace(/\r?\n/g, ' ')}`,
      `LOCATION:${loc}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(payload.groomName || 'wedding').toLowerCase()}-${(payload.brideName || 'invite').toLowerCase()}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function createInvitationRenderer(container, options = {}) {
    let state = {
      themeId: options.themeId || 'sage-garden',
      payload: options.payload || {},
      slug: options.slug || '',
      isDemo: Boolean(options.isDemo),
      isPreview: Boolean(options.isPreview),
      brandName: options.brandName || 'NoorVows',
      lang: 'en',
      opened: Boolean(options.startOpened),
      scratched: false
    };

    const music = options.musicEngine || new global.WeddingMusicEngine();
    let countdownTimer = null;
    let confettiAnim = null;

    function destroyTimers() {
      if (countdownTimer) {
        clearInterval(countdownTimer);
        countdownTimer = null;
      }
      if (confettiAnim) {
        cancelAnimationFrame(confettiAnim);
        confettiAnim = null;
      }
    }

    function render() {
      destroyTimers();
      const theme = global.NoorThemes.getTheme(state.themeId);
      const p = state.payload || {};
      const dateInfo = formatWeddingDate(p.weddingDate, p.weddingTime);
      const isHi = state.lang === 'hi' && p.bilingual;

      music.configure(p.musicTrack || 'piano-romance', p.customAudioUrl || '');

      const monogram = `${(p.groomName || 'A').charAt(0).toUpperCase()} & ${(p.brideName || 'M').charAt(0).toUpperCase()}`;
      const doorPattern = global.NoorThemes.embossedDoorSvg(theme);
      const curtainBg = `repeating-linear-gradient(90deg, ${theme.curtainFoldDark} 0px, ${theme.curtainBase} 11px, ${theme.curtainFoldLight} 22px, ${theme.curtainBase} 34px, ${theme.curtainFoldDark} 46px)`;

      const mapQuery = encodeURIComponent(p.mapQuery || p.venueAddress || `${p.venueName || ''} ${p.venueCity || ''}`.trim() || 'Udaipur, Rajasthan');
      const mapExternalUrl = p.mapUrl && /^https?:\/\//i.test(p.mapUrl)
        ? p.mapUrl
        : `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

      const galleryItems = Array.isArray(p.gallery) && p.gallery.length > 0
        ? p.gallery.map((url, idx) => `<div class="inv-carousel-slide"><img src="${esc(url)}" alt="Couple memory ${idx + 1}" loading="lazy"/></div>`)
        : [0, 1, 2].map((i) => `<div class="inv-carousel-slide">${global.NoorThemes.defaultGallerySlideHtml(theme, i, p)}</div>`);

      const timelineHtml = (Array.isArray(p.timeline) ? p.timeline : [])
        .map((item) => `
          <div class="inv-tl-item">
            <span class="inv-tl-dot"></span>
            <div class="inv-tl-title">${esc(item.title)}</div>
            <div class="inv-tl-time">${esc([item.date, item.time].filter(Boolean).join(' · '))}</div>
            ${item.note ? `<div class="inv-tl-note">${esc(item.note)}</div>` : ''}
          </div>
        `)
        .join('');

      const preWeddingHtml = (Array.isArray(p.preWeddingEvents) ? p.preWeddingEvents : [])
        .map((ev) => `
          <div class="inv-subblock">
            <div class="inv-subblock-title">${esc(ev.title)}</div>
            <div class="inv-subblock-meta">${esc([ev.date, ev.time].filter(Boolean).join(' · '))}</div>
            ${ev.location ? `<div class="inv-subblock-text">${esc(ev.location)}</div>` : ''}
          </div>
        `)
        .join('');

      container.innerHTML = `
        <div class="inv-root ${state.isPreview ? 'inv-preview-mode' : ''}" style="
          --inv-paper: ${theme.paperBg};
          --inv-surface: ${theme.paperSurface};
          --inv-ink: ${theme.ink};
          --inv-muted: ${theme.inkMuted};
          --inv-accent: ${theme.accent};
          --inv-accent-dark: ${theme.accentDark};
          --inv-gold: ${theme.gold};
          --inv-pill-bg: ${theme.pillBg};
          --inv-pill-text: ${theme.pillText};
          --curtain-trim: ${theme.curtainTrim};
        ">
          <!-- Floating Music Toggle -->
          <button type="button" class="inv-music-btn ${music.playing ? 'is-playing' : ''}" data-action="toggle-music" title="Toggle Wedding Music" aria-label="Toggle Music">
            ${music.playing
              ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
              : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'
            }
          </button>

          <!-- STAGE 1, 2, 3: DOORS + CURTAINS + COURTYARD HERO -->
          <section class="inv-hero-stage ${state.opened ? 'is-doors-open is-curtains-open is-revealed' : ''}" data-el="hero-stage">
            <!-- Embossed Botanical Doors -->
            <div class="inv-doors-layer" data-action="open-doors" role="button" tabindex="0" aria-label="Tap to open wedding invitation">
              <div class="inv-door-panel inv-door-left" style="background-image: ${doorPattern}, ${theme.doorBg};">
                <div class="inv-door-seam" style="background: ${theme.doorSeam};"></div>
              </div>
              <div class="inv-door-panel inv-door-right" style="background-image: ${doorPattern}, ${theme.doorBg};">
                <div class="inv-door-seam" style="background: ${theme.doorSeam};"></div>
              </div>
              <div class="inv-seal-wrap">
                <div class="inv-seal-cord" style="background: ${theme.cordColor};"></div>
                <div class="inv-seal-plaque" style="background: ${theme.sealBg}; border-color: ${theme.sealBorder}; color: ${theme.sealText};">
                  <div class="inv-seal-monogram">${esc(monogram)}</div>
                  <div class="inv-seal-label">TAP TO OPEN</div>
                  <div class="inv-seal-hint">Touch Seal</div>
                </div>
              </div>
            </div>

            <!-- Royal Draped Curtains -->
            <div class="inv-curtains-layer">
              <div class="inv-curtain-panel inv-curtain-left" style="background: ${curtainBg};"></div>
              <div class="inv-curtain-panel inv-curtain-right" style="background: ${curtainBg};"></div>
            </div>

            <!-- Top Valance Swag after Curtains Part -->
            <div class="inv-curtain-swag">${global.NoorThemes.curtainSwagSvg(theme)}</div>

            <!-- Hero Couple Text -->
            <div class="inv-hero-content">
              <div class="inv-hero-reveal-item">
                <div class="inv-hero-heart">♥</div>
                <div class="inv-hero-tagline">${esc(isHi ? (p.taglineHindi || p.tagline) : (p.tagline || "We're getting married"))}</div>
              </div>

              <div class="inv-hero-reveal-item">
                <h1 class="inv-couple-name">${esc(p.groomName || 'Aryan')}</h1>
                ${p.groomParents ? `<div class="inv-couple-sub">${esc(p.groomParents)}</div>` : ''}
                ${p.groomBio ? `<div class="inv-couple-bio">${esc(p.groomBio)}</div>` : ''}
              </div>

              <div class="inv-hero-reveal-item">
                <div class="inv-ampersand">&amp;</div>
              </div>

              <div class="inv-hero-reveal-item">
                <h2 class="inv-couple-name">${esc(p.brideName || 'Meera')}</h2>
                ${p.brideParents ? `<div class="inv-couple-sub">${esc(p.brideParents)}</div>` : ''}
                ${p.brideBio ? `<div class="inv-couple-bio">${esc(p.brideBio)}</div>` : ''}
              </div>
            </div>

            <!-- Illustrated Courtyard & Fountain Art -->
            <div class="inv-courtyard-wrap">${global.NoorThemes.courtyardArtSvg(theme)}</div>
            <div class="inv-scroll-cue">Scroll ↓</div>
          </section>

          <!-- INVITATION BODY -->
          <div class="inv-body">
            <!-- Welcome Note -->
            ${(p.welcomeMessage || p.welcomeMessageHindi) ? `
              <section class="inv-section">
                ${global.NoorThemes.floralDividerSvg(theme)}
                <p class="inv-welcome-text">${esc(isHi ? (p.welcomeMessageHindi || p.welcomeMessage) : p.welcomeMessage)}</p>
                <div style="margin-top:14px; color: ${theme.accent}; font-size: 13px;">♥</div>
              </section>
            ` : ''}

            <!-- Interactive Scratch to Reveal Heart -->
            <section class="inv-section inv-scratch-section" data-el="scratch-section">
              <canvas class="inv-confetti-canvas" data-el="confetti-canvas"></canvas>
              <div class="inv-scratch-header-reveal">
                <h3 class="inv-section-script" data-el="scratch-title">${esc(state.scratched ? (p.scratchRevealTitle || 'Our forever begins') : (p.scratchPrompt || 'Scratch to Reveal'))}</h3>
              </div>

              <div class="inv-scratch-box">
                <svg class="inv-heart-outline-svg" viewBox="0 0 248 226" aria-hidden="true">
                  <path d="M124,208 C124,208 22,146 22,76 C22,38 52,16 84,16 C104,16 117,27 124,40 C131,27 144,16 164,16 C196,16 226,38 226,76 C226,146 124,208 124,208 Z"
                        fill="${theme.paperSurface}" stroke="${theme.gold}" stroke-width="1.6" stroke-dasharray="4 3"/>
                </svg>
                <div class="inv-heart-underlay">
                  <div class="inv-heart-kicker">Save the Date</div>
                  <div class="inv-heart-date">${esc(dateInfo.fullDate)}</div>
                  <div class="inv-heart-day">${esc(dateInfo.dayName)}</div>
                  <div class="inv-heart-time">${esc(dateInfo.timeLabel)}</div>
                </div>
                <canvas class="inv-scratch-canvas ${state.scratched ? 'is-cleared' : ''}" width="248" height="226" data-el="scratch-canvas"></canvas>
              </div>

              <div class="inv-scratch-tip" data-el="scratch-tip" ${state.scratched ? 'hidden' : ''}>
                Rub the glittery heart above · <button type="button" data-action="reveal-heart">Tap to reveal</button>
              </div>

              <button type="button" class="inv-btn-primary" data-action="toggle-cal">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Save The Date
              </button>
              <div class="inv-calendar-menu" data-el="cal-menu" hidden>
                <a class="inv-btn-outline" href="${esc(buildGoogleCalendarUrl(p, dateInfo))}" target="_blank" rel="noopener">Google Calendar</a>
                <button type="button" class="inv-btn-outline" data-action="download-ics">Apple / .ICS File</button>
              </div>
            </section>

            <!-- Photo Carousel -->
            <section class="inv-section">
              <div class="inv-carousel">
                <div class="inv-carousel-track" data-el="carousel-track">
                  ${galleryItems.join('')}
                </div>
                <div class="inv-carousel-dots" data-el="carousel-dots">
                  ${galleryItems.map((_, idx) => `<button type="button" class="inv-carousel-dot ${idx === 0 ? 'is-active' : ''}" data-slide="${idx}" aria-label="Slide ${idx + 1}"></button>`).join('')}
                </div>
              </div>
            </section>

            <!-- Live Countdown -->
            <section class="inv-section">
              <h3 class="inv-section-script">Counting Down to Forever</h3>
              <div class="inv-countdown-grid" data-el="countdown">
                <div class="inv-cd-card"><div class="inv-cd-num" data-cd="days">--</div><div class="inv-cd-label">Days</div></div>
                <div class="inv-cd-card"><div class="inv-cd-num" data-cd="hours">--</div><div class="inv-cd-label">Hours</div></div>
                <div class="inv-cd-card"><div class="inv-cd-num" data-cd="mins">--</div><div class="inv-cd-label">Minutes</div></div>
                <div class="inv-cd-card"><div class="inv-cd-num" data-cd="secs">--</div><div class="inv-cd-label">Seconds</div></div>
              </div>
            </section>

            <!-- Program Timeline -->
            ${timelineHtml ? `
              <section class="inv-section">
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
                </div>
                <h3 class="inv-section-script">Program Timeline</h3>
                <div class="inv-timeline">${timelineHtml}</div>
              </section>
            ` : ''}

            <!-- Venue & Embedded Google Map -->
            ${(p.venueName || p.venueCity) ? `
              <section class="inv-section">
                ${global.NoorThemes.floralDividerSvg(theme)}
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                </div>
                <h3 class="inv-section-script">Venue</h3>
                <div class="inv-venue-name">${esc(p.venueName || '')}</div>
                <div class="inv-venue-city">${esc(p.venueAddress || p.venueCity || '')}</div>
                <div class="inv-map-card">
                  <iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade"
                    src="https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed"
                    title="Wedding Venue Location"></iframe>
                </div>
                <a class="inv-btn-primary" href="${esc(mapExternalUrl)}" target="_blank" rel="noopener">View on Google Maps</a>
              </section>
            ` : ''}

            <!-- Dress Code -->
            ${(p.dressCodeWomen || p.dressCodeMen) ? `
              <section class="inv-section">
                <div class="inv-section-icon">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 6a2 2 0 1 0-2-2"/><path d="M12 6v2l8 5.5a1.5 1.5 0 0 1-.8 2.7H4.8a1.5 1.5 0 0 1-.8-2.7L12 8"/></svg>
                </div>
                <h3 class="inv-section-script">Dress Code</h3>
                ${p.dressCodeWomen ? `<div class="inv-subblock"><div class="inv-subblock-title">Women</div><div class="inv-subblock-text">${esc(p.dressCodeWomen)}</div></div>` : ''}
                ${p.dressCodeMen ? `<div class="inv-subblock"><div class="inv-subblock-title">Men</div><div class="inv-subblock-text">${esc(p.dressCodeMen)}</div></div>` : ''}
              </section>
            ` : ''}

            <!-- Pre-Wedding Events -->
            ${preWeddingHtml ? `
              <section class="inv-section">
                ${global.NoorThemes.floralDividerSvg(theme)}
                <h3 class="inv-section-script">Pre-Wedding Events</h3>
                ${preWeddingHtml}
              </section>
            ` : ''}

            <!-- Transportation -->
            ${p.transportation ? `
              <section class="inv-section">
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/></svg>
                </div>
                <h3 class="inv-section-script">Transportation</h3>
                <div class="inv-subblock"><div class="inv-subblock-text">${esc(p.transportation)}</div></div>
              </section>
            ` : ''}

            <!-- Accommodation -->
            ${p.accommodation ? `
              <section class="inv-section">
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 7v11M21 7v11M3 13h18M7 13v-3a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/></svg>
                </div>
                <h3 class="inv-section-script">Accommodation</h3>
                <div class="inv-subblock"><div class="inv-subblock-text">${esc(p.accommodation)}</div></div>
              </section>
            ` : ''}

            <!-- Gifts & Blessings -->
            ${p.giftsNote ? `
              <section class="inv-section">
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M12 8C10.5 4 7 4 7 6.5S10 8 12 8zM12 8c1.5-4 5-4 5-1.5S14 8 12 8z"/></svg>
                </div>
                <h3 class="inv-section-script">Gifts &amp; Blessings</h3>
                <div class="inv-subblock"><div class="inv-subblock-text">${esc(p.giftsNote)}</div></div>
              </section>
            ` : ''}

            <!-- Working RSVP Section -->
            ${p.rsvpEnabled !== false ? `
              <section class="inv-section">
                ${global.NoorThemes.floralDividerSvg(theme)}
                <div class="inv-section-icon">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>
                </div>
                <h3 class="inv-section-script">RSVP</h3>
                <div class="inv-rsvp-card" data-el="rsvp-card">
                  <form data-el="rsvp-form">
                    <div class="inv-field">
                      <label>Your Name *</label>
                      <input type="text" name="guest_name" required placeholder="Your full name"/>
                    </div>
                    <div class="inv-field">
                      <label>Phone or Email</label>
                      <input type="text" name="guest_contact" placeholder="Phone number or email"/>
                    </div>
                    <div class="inv-field">
                      <label>Will you be attending?</label>
                      <select name="attending">
                        <option value="yes">Joyfully Accepts</option>
                        <option value="no">Regretfully Declines</option>
                      </select>
                    </div>
                    <div class="inv-field">
                      <label>Number of Guests</label>
                      <select name="guests_count">
                        <option value="1">1 Guest</option>
                        <option value="2" selected>2 Guests</option>
                        <option value="3">3 Guests</option>
                        <option value="4">4 Guests</option>
                        <option value="5">5+ Family Members</option>
                      </select>
                    </div>
                    <div class="inv-field">
                      <label>Wishes for the Couple</label>
                      <textarea name="message" rows="3" placeholder="Share your heartfelt blessings..."></textarea>
                    </div>
                    <button type="submit" class="inv-btn-primary" style="width:100%;">Send RSVP &amp; Wishes</button>
                  </form>
                </div>
              </section>
            ` : ''}

            <div class="inv-footer-credit">
              Crafted with ♥ on <a href="/">${esc(state.brandName)}</a>
            </div>
          </div>

          <!-- Bottom Floating Bar (Language toggle + Use This Design pill on demos) -->
          ${(p.bilingual || state.isDemo) ? `
            <div class="inv-floating-bar">
              ${p.bilingual ? `
                <button type="button" class="inv-floating-pill" data-action="toggle-lang">
                  🌐 ${state.lang === 'hi' ? 'English' : 'हिंदी'}
                </button>
              ` : '<span></span>'}
              ${state.isDemo ? `
                <a class="inv-floating-pill inv-pill-primary" href="/create?theme=${encodeURIComponent(state.themeId)}">
                  ✦ Use This Design
                </a>
              ` : '<span></span>'}
            </div>
          ` : ''}
        </div>
      `;

      bindEvents(theme, p, dateInfo);
      startCountdown(dateInfo.dt);
      if (!state.scratched) {
        initScratchHeart(theme, p);
      }
    }

    function openDoorsSequence() {
      if (state.opened) return;
      state.opened = true;
      const stage = container.querySelector('[data-el="hero-stage"]');
      if (!stage) return;

      music.playChime();
      music.start();
      updateMusicIcon();

      stage.classList.add('is-doors-open');
      setTimeout(() => {
        stage.classList.add('is-curtains-open');
      }, 420);
      setTimeout(() => {
        stage.classList.add('is-revealed');
      }, 980);
    }

    function updateMusicIcon() {
      const btn = container.querySelector('[data-action="toggle-music"]');
      if (!btn) return;
      btn.classList.toggle('is-playing', music.playing);
      btn.innerHTML = music.playing
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';
    }

    function bindEvents(theme, p, dateInfo) {
      const doors = container.querySelector('[data-action="open-doors"]');
      if (doors) {
        doors.addEventListener('click', openDoorsSequence);
        doors.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDoorsSequence();
          }
        });
      }

      const musicBtn = container.querySelector('[data-action="toggle-music"]');
      if (musicBtn) {
        musicBtn.addEventListener('click', () => {
          music.toggle();
          updateMusicIcon();
        });
      }

      const langBtn = container.querySelector('[data-action="toggle-lang"]');
      if (langBtn) {
        langBtn.addEventListener('click', () => {
          state.lang = state.lang === 'hi' ? 'en' : 'hi';
          render();
        });
      }

      const calBtn = container.querySelector('[data-action="toggle-cal"]');
      const calMenu = container.querySelector('[data-el="cal-menu"]');
      if (calBtn && calMenu) {
        calBtn.addEventListener('click', () => {
          calMenu.hidden = !calMenu.hidden;
        });
      }

      const icsBtn = container.querySelector('[data-action="download-ics"]');
      if (icsBtn) {
        icsBtn.addEventListener('click', () => downloadIcsFile(p, dateInfo));
      }

      const revealBtn = container.querySelector('[data-action="reveal-heart"]');
      if (revealBtn) {
        revealBtn.addEventListener('click', () => finishScratchReveal(theme, p));
      }

      // Carousel dots
      const track = container.querySelector('[data-el="carousel-track"]');
      const dots = container.querySelectorAll('[data-el="carousel-dots"] .inv-carousel-dot');
      if (track && dots.length) {
        dots.forEach((dot) => {
          dot.addEventListener('click', () => {
            const idx = Number(dot.dataset.slide || 0);
            track.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
          });
        });
        track.addEventListener('scroll', () => {
          const idx = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
          dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
        }, { passive: true });
      }

      // RSVP form
      const rsvpForm = container.querySelector('[data-el="rsvp-form"]');
      const rsvpCard = container.querySelector('[data-el="rsvp-card"]');
      if (rsvpForm && rsvpCard) {
        rsvpForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(rsvpForm);
          const guestName = String(fd.get('guest_name') || '').trim();
          const contact = String(fd.get('guest_contact') || '').trim();
          const attending = String(fd.get('attending') || 'yes');
          const guestsCount = Number(fd.get('guests_count') || 1);
          const message = String(fd.get('message') || '').trim();
          if (!guestName) return;

          const submitBtn = rsvpForm.querySelector('button[type="submit"]');
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending...';

          try {
            if (!state.isPreview && state.slug) {
              const resp = await fetch(`/api/invitations/${encodeURIComponent(state.slug)}/rsvp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  guest_name: guestName,
                  guest_email: contact.includes('@') ? contact : '',
                  guest_phone: contact.includes('@') ? '' : contact,
                  attending,
                  guests_count: guestsCount,
                  message
                })
              });
              if (!resp.ok) throw new Error('Could not save RSVP');
            }

            const waLink = p.rsvpWhatsapp
              ? `https://wa.me/${encodeURIComponent(p.rsvpWhatsapp.replace(/\D/g, ''))}?text=${encodeURIComponent(
                  `Hi ${p.groomName} & ${p.brideName}! This is ${guestName}. RSVP: ${attending === 'yes' ? `Attending (${guestsCount} guests)` : 'Unable to attend'}. ${message}`
                )}`
              : '';

            rsvpCard.innerHTML = `
              <div class="inv-rsvp-success">
                <h4>Thank You, ${esc(guestName)}!</h4>
                <p style="font-size:16px; color:${theme.inkMuted}; margin: 0 0 14px;">
                  ${attending === 'yes'
                    ? 'We are delighted that you will join our celebration!'
                    : 'Thank you for letting us know. Your blessings mean the world to us.'}
                </p>
                ${state.isPreview ? '<p style="font-size:12px; opacity:0.75;">(Preview mode — live guests\' RSVPs are saved to your dashboard)</p>' : ''}
                ${waLink ? `<a class="inv-btn-outline" href="${esc(waLink)}" target="_blank" rel="noopener">Also send wish on WhatsApp</a>` : ''}
              </div>
            `;
          } catch (err) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send RSVP & Wishes';
            alert(err.message || 'Could not submit RSVP');
          }
        });
      }
    }

    function startCountdown(targetDate) {
      const wrap = container.querySelector('[data-el="countdown"]');
      if (!wrap) return;
      const dEl = wrap.querySelector('[data-cd="days"]');
      const hEl = wrap.querySelector('[data-cd="hours"]');
      const mEl = wrap.querySelector('[data-cd="mins"]');
      const sEl = wrap.querySelector('[data-cd="secs"]');

      function tick() {
        const diff = Math.max(0, targetDate.getTime() - Date.now());
        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const mins = Math.floor((diff % 3600000) / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        dEl.textContent = String(days).padStart(2, '0');
        hEl.textContent = String(hours).padStart(2, '0');
        mEl.textContent = String(mins).padStart(2, '0');
        sEl.textContent = String(secs).padStart(2, '0');
      }
      tick();
      countdownTimer = setInterval(tick, 1000);
    }

    function drawHeartPath(ctx) {
      ctx.beginPath();
      ctx.moveTo(124, 208);
      ctx.bezierCurveTo(124, 208, 22, 146, 22, 76);
      ctx.bezierCurveTo(22, 38, 52, 16, 84, 16);
      ctx.bezierCurveTo(104, 16, 117, 27, 124, 40);
      ctx.bezierCurveTo(131, 27, 144, 16, 164, 16);
      ctx.bezierCurveTo(196, 16, 226, 38, 226, 76);
      ctx.bezierCurveTo(226, 146, 124, 208, 124, 208);
      ctx.closePath();
    }

    function initScratchHeart(theme, p) {
      const canvas = container.querySelector('[data-el="scratch-canvas"]');
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const w = canvas.width;
      const h = canvas.height;

      // Paint metallic glitter heart foil
      ctx.save();
      drawHeartPath(ctx);
      ctx.clip();

      const grad = ctx.createRadialGradient(w * 0.42, h * 0.36, 10, w * 0.5, h * 0.52, 140);
      grad.addColorStop(0, theme.heartFoil[3]);
      grad.addColorStop(0.45, theme.heartFoil[1]);
      grad.addColorStop(0.8, theme.heartFoil[0]);
      grad.addColorStop(1, theme.heartFoil[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle glitter speckles
      for (let i = 0; i < 650; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = Math.random() * 1.6 + 0.4;
        ctx.fillStyle = Math.random() > 0.45
          ? `rgba(255, 248, 228, ${Math.random() * 0.55})`
          : `rgba(255, 220, 150, ${Math.random() * 0.45})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      let drawing = false;
      let strokes = 0;

      function getPos(ev) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((ev.clientX - rect.left) / rect.width) * w,
          y: ((ev.clientY - rect.top) / rect.height) * h
        };
      }

      function scratchAt(ev) {
        if (!drawing || state.scratched) return;
        const pos = getPos(ev);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 24, 0, Math.PI * 2);
        ctx.fill();
        strokes++;
        if (strokes % 8 === 0) {
          checkScratchProgress();
        }
      }

      function checkScratchProgress() {
        const img = ctx.getImageData(40, 30, 168, 150).data;
        let transparent = 0;
        const total = img.length / 16;
        for (let i = 3; i < img.length; i += 16) {
          if (img[i] < 40) transparent++;
        }
        if (transparent / total > 0.46) {
          finishScratchReveal(theme, p);
        }
      }

      canvas.addEventListener('pointerdown', (e) => {
        drawing = true;
        canvas.setPointerCapture(e.pointerId);
        scratchAt(e);
      });
      canvas.addEventListener('pointermove', scratchAt);
      canvas.addEventListener('pointerup', () => {
        drawing = false;
        if (!state.scratched) checkScratchProgress();
      });
      canvas.addEventListener('pointercancel', () => { drawing = false; });
    }

    function finishScratchReveal(theme, p) {
      if (state.scratched) return;
      state.scratched = true;
      const canvas = container.querySelector('[data-el="scratch-canvas"]');
      const tip = container.querySelector('[data-el="scratch-tip"]');
      const title = container.querySelector('[data-el="scratch-title"]');
      if (canvas) canvas.classList.add('is-cleared');
      if (tip) tip.hidden = true;
      if (title) title.textContent = p.scratchRevealTitle || 'Our forever begins';
      fireConfetti(theme);
    }

    function fireConfetti(theme) {
      const c = container.querySelector('[data-el="confetti-canvas"]');
      if (!c) return;
      const rect = c.getBoundingClientRect();
      c.width = rect.width || 360;
      c.height = rect.height || 360;
      const ctx = c.getContext('2d');
      const particles = Array.from({ length: 64 }, () => ({
        x: c.width / 2 + (Math.random() - 0.5) * 140,
        y: 120 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -Math.random() * 5.5 - 1.2,
        size: Math.random() * 5 + 3.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: theme.confetti[Math.floor(Math.random() * theme.confetti.length)],
        life: 1
      }));

      function frame() {
        ctx.clearRect(0, 0, c.width, c.height);
        let alive = false;
        for (const pt of particles) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vy += 0.14;
          pt.rot += pt.vrot;
          pt.life -= 0.011;
          if (pt.life > 0) {
            alive = true;
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life);
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.rot);
            ctx.fillStyle = pt.color;
            ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.65);
            ctx.restore();
          }
        }
        if (alive) confettiAnim = requestAnimationFrame(frame);
      }
      confettiAnim = requestAnimationFrame(frame);
    }

    render();

    return {
      update(next) {
        if (next.themeId) state.themeId = next.themeId;
        if (next.payload) state.payload = next.payload;
        if (typeof next.opened === 'boolean') state.opened = next.opened;
        if (typeof next.scratched === 'boolean') state.scratched = next.scratched;
        render();
      },
      replayDoors() {
        state.opened = false;
        state.scratched = false;
        render();
      },
      destroy() {
        destroyTimers();
        music.stop();
      }
    };
  }

  global.createInvitationRenderer = createInvitationRenderer;
})(window);

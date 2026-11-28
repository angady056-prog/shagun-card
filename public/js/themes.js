(function (global) {
  'use strict';

  const THEMES = {
    'sage-garden': {
      id: 'sage-garden',
      name: 'Sage Garden',
      subtitle: 'Botanical Courtyard & Fountain',
      badge: 'Most Popular',
      doorBg: 'linear-gradient(155deg, #8b9a77 0%, #768663 52%, #637352 100%)',
      doorPatternStroke: 'rgba(54, 65, 42, 0.34)',
      doorPatternHighlight: 'rgba(229, 236, 215, 0.28)',
      doorSeam: 'linear-gradient(180deg, #b89b5e, #e5cf9b 30%, #9f8145 65%, #dfc78e)',
      cordColor: '#2d3726',
      sealBg: 'linear-gradient(160deg, #f9f3e5 0%, #ede0c4 100%)',
      sealBorder: '#b79759',
      sealText: '#5e5038',
      curtainBase: '#efe2c7',
      curtainFoldLight: '#f9f1de',
      curtainFoldDark: '#d5be94',
      curtainTrim: '#b99757',
      paperBg: '#f6f1e6',
      paperSurface: '#fcf9f2',
      ink: '#3a3328',
      inkMuted: '#6d6455',
      accent: '#5d6e4c',
      accentDark: '#3f4e32',
      gold: '#b89452',
      heartFoil: ['#6c7e5a', '#8c9d78', '#526243', '#a9b896'],
      confetti: ['#b89452', '#738560', '#e5cfa0', '#d4a38c', '#4f5f3f'],
      pillBg: '#3f4e32',
      pillText: '#faf6ec',
      floraPrimary: '#d8a68e',
      floraSecondary: '#f3e5d5',
      foliageDark: '#47593b',
      foliageLight: '#7d916a',
      stoneLight: '#ede5d5',
      stoneDark: '#c5b9a3',
      waterColor: '#9ab6b8'
    },
    'royal-maroon': {
      id: 'royal-maroon',
      name: 'Royal Maroon & Gold',
      subtitle: 'Heritage Palace & Velvet Gold',
      badge: 'Royal Classic',
      doorBg: 'linear-gradient(155deg, #6e1d2b 0%, #551220 55%, #3d0b16 100%)',
      doorPatternStroke: 'rgba(218, 177, 99, 0.28)',
      doorPatternHighlight: 'rgba(255, 224, 155, 0.2)',
      doorSeam: 'linear-gradient(180deg, #c9a14e, #f4dca0 35%, #a87e30 70%, #eccd86)',
      cordColor: '#26080f',
      sealBg: 'linear-gradient(160deg, #fcf4e1 0%, #ebd6a6 100%)',
      sealBorder: '#c59944',
      sealText: '#5c1824',
      curtainBase: '#f3e2c3',
      curtainFoldLight: '#fbf2e0',
      curtainFoldDark: '#d8bc89',
      curtainTrim: '#c59944',
      paperBg: '#faf3e8',
      paperSurface: '#fffaf2',
      ink: '#3c1c20',
      inkMuted: '#724d51',
      accent: '#7a1f2e',
      accentDark: '#551220',
      gold: '#c2923c',
      heartFoil: ['#7a1f2e', '#9c3243', '#56131f', '#c2923c'],
      confetti: ['#c59944', '#7a1f2e', '#f0cf89', '#d97a4a', '#551220'],
      pillBg: '#631724',
      pillText: '#fcf5e8',
      floraPrimary: '#b53848',
      floraSecondary: '#f3c26b',
      foliageDark: '#4a5534',
      foliageLight: '#7c8755',
      stoneLight: '#f1dfc2',
      stoneDark: '#c9a675',
      waterColor: '#8baeb8'
    },
    'blush-garden': {
      id: 'blush-garden',
      name: 'Blush Rose & Ivory',
      subtitle: 'Romantic Peonies & Rose Gold',
      badge: 'Romantic',
      doorBg: 'linear-gradient(155deg, #c99a9e 0%, #b48287 55%, #9b6b70 100%)',
      doorPatternStroke: 'rgba(116, 67, 73, 0.28)',
      doorPatternHighlight: 'rgba(255, 240, 242, 0.34)',
      doorSeam: 'linear-gradient(180deg, #cc9b87, #f4d6c8 35%, #b17d6a 70%, #ecc7b7)',
      cordColor: '#5c3c40',
      sealBg: 'linear-gradient(160deg, #fff9f7 0%, #f5e3df 100%)',
      sealBorder: '#c48f7e',
      sealText: '#6a4448',
      curtainBase: '#f8ece9',
      curtainFoldLight: '#fff7f5',
      curtainFoldDark: '#e3cbc4',
      curtainTrim: '#c48f7e',
      paperBg: '#fdf7f5',
      paperSurface: '#ffffff',
      ink: '#463235',
      inkMuted: '#7d6367',
      accent: '#a86e74',
      accentDark: '#7b4c51',
      gold: '#c28b79',
      heartFoil: ['#ba8489', '#d3a2a6', '#946166', '#e0b8b0'],
      confetti: ['#c28b79', '#d69aa0', '#f0d5cd', '#9ca88e', '#a86e74'],
      pillBg: '#7b4c51',
      pillText: '#fff9f8',
      floraPrimary: '#e2a3aa',
      floraSecondary: '#fceae8',
      foliageDark: '#697b62',
      foliageLight: '#97ab8e',
      stoneLight: '#f5ece8',
      stoneDark: '#d5c3bc',
      waterColor: '#a9c4c8'
    },
    'midnight-emerald': {
      id: 'midnight-emerald',
      name: 'Midnight Emerald',
      subtitle: 'Jewel Forest & Antique Gold',
      badge: 'Luxury Gala',
      doorBg: 'linear-gradient(155deg, #1d4a3f 0%, #13362e 55%, #0c2620 100%)',
      doorPatternStroke: 'rgba(214, 179, 108, 0.27)',
      doorPatternHighlight: 'rgba(247, 224, 166, 0.18)',
      doorSeam: 'linear-gradient(180deg, #c7a052, #f3da9b 35%, #9f7932 70%, #e7c97f)',
      cordColor: '#071713',
      sealBg: 'linear-gradient(160deg, #fbf5e7 0%, #ead8b2 100%)',
      sealBorder: '#c69e4f',
      sealText: '#14372e',
      curtainBase: '#efe4cc',
      curtainFoldLight: '#faf3e4',
      curtainFoldDark: '#d4be94',
      curtainTrim: '#c69e4f',
      paperBg: '#f6f2e8',
      paperSurface: '#fcfaf4',
      ink: '#1f2e29',
      inkMuted: '#536660',
      accent: '#184439',
      accentDark: '#0e2d25',
      gold: '#c29947',
      heartFoil: ['#184439', '#276052', '#0e2b24', '#c29947'],
      confetti: ['#c69e4f', '#1d4a3f', '#ead49e', '#8aa99e', '#0e2d25'],
      pillBg: '#14382f',
      pillText: '#faf5e8',
      floraPrimary: '#e4c99b',
      floraSecondary: '#f8f4eb',
      foliageDark: '#163d33',
      foliageLight: '#3d6e60',
      stoneLight: '#ebe4d6',
      stoneDark: '#bfb5a1',
      waterColor: '#78a5a1'
    }
  };

  function getTheme(id) {
    return THEMES[id] || THEMES['sage-garden'];
  }

  function embossedDoorSvg(theme) {
    const s = theme.doorPatternStroke;
    const h = theme.doorPatternHighlight;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <!-- Main sculpted botanical vine with light/shadow relief -->
        <path d="M90 8 C84 54, 96 108, 87 162 C82 190, 93 206, 90 220" stroke="${s}" stroke-width="2.1"/>
        <path d="M91.5 9 C85.5 55, 97.5 109, 88.5 163" stroke="${h}" stroke-width="1.2"/>
        <!-- Sculpted leaves with highlight offset -->
        <path d="M89 48 C64 43, 45 29, 34 15 C52 21, 71 32, 89 48Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <path d="M88 47 C66 42, 49 30, 39 19" stroke="${s}" stroke-width="0.9" opacity="0.7"/>
        <path d="M91 66 C118 58, 138 43, 152 27 C132 35, 111 47, 91 66Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <path d="M92 65 C115 57, 134 44, 146 31" stroke="${s}" stroke-width="0.9" opacity="0.7"/>
        <path d="M88 104 C60 99, 38 85, 22 68 C44 76, 67 87, 88 104Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <path d="M91 124 C120 117, 141 103, 159 86 C138 94, 115 107, 91 124Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <path d="M87 166 C58 161, 39 149, 22 135 C44 142, 67 151, 87 166Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <path d="M90 184 C118 177, 139 165, 156 150 C134 157, 113 167, 90 184Z" stroke="${s}" stroke-width="1.5" fill="${h}"/>
        <!-- Multi-petal embossed roses -->
        <g transform="translate(42,54)"><circle r="11" stroke="${s}" stroke-width="1.4" fill="${h}"/><circle r="6.5" stroke="${s}" stroke-width="1.1"/><circle r="2.6" fill="${s}"/></g>
        <g transform="translate(140,70)"><circle r="12" stroke="${s}" stroke-width="1.4" fill="${h}"/><circle r="7" stroke="${s}" stroke-width="1.1"/><circle r="2.8" fill="${s}"/></g>
        <g transform="translate(35,118)"><circle r="9.5" stroke="${s}" stroke-width="1.3" fill="${h}"/><circle r="4.8" stroke="${s}" stroke-width="1"/></g>
        <g transform="translate(143,134)"><circle r="10" stroke="${s}" stroke-width="1.3" fill="${h}"/><circle r="5" stroke="${s}" stroke-width="1"/></g>
        <g transform="translate(44,186)"><circle r="10.5" stroke="${s}" stroke-width="1.3" fill="${h}"/><circle r="5.5" stroke="${s}" stroke-width="1"/></g>
        <g transform="translate(138,196)"><circle r="8.5" stroke="${s}" stroke-width="1.3" fill="${h}"/><circle r="4" stroke="${s}" stroke-width="1"/></g>
        <!-- Delicate corner tendrils & buds -->
        <path d="M12 20 C24 44, 18 76, 8 102 M168 14 C156 40, 164 74, 174 104 M14 132 C26 156, 20 188, 10 212 M166 128 C154 154, 162 188, 172 214" stroke="${s}" stroke-width="1.2"/>
        <circle cx="24" cy="34" r="2.2" fill="${h}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="156" cy="48" r="2.2" fill="${h}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="20" cy="162" r="2.2" fill="${h}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="158" cy="172" r="2.2" fill="${h}" stroke="${s}" stroke-width="0.9"/>
      </g>
    </svg>`;
    return `url('data:image/svg+xml,${encodeURIComponent(svg)}')`;
  }

  function curtainSwagSvg(theme) {
    return `
      <svg viewBox="0 0 430 140" preserveAspectRatio="none" class="inv-curtain-swag-svg" aria-hidden="true">
        <defs>
          <linearGradient id="swagGrad-${theme.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${theme.curtainFoldDark}"/>
            <stop offset="45%" stop-color="${theme.curtainBase}"/>
            <stop offset="100%" stop-color="${theme.curtainFoldLight}"/>
          </linearGradient>
          <linearGradient id="swagShadow-${theme.id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(50,35,15,0.22)"/>
            <stop offset="100%" stop-color="rgba(50,35,15,0)"/>
          </linearGradient>
        </defs>
        <!-- Left draped swag -->
        <path d="M0,0 L215,0 C192,48 145,86 82,102 C48,110 22,118 0,136 Z" fill="url(#swagGrad-${theme.id})" stroke="${theme.curtainTrim}" stroke-width="1.4"/>
        <path d="M0,0 C28,36 74,72 152,62 C110,82 55,96 0,112 Z" fill="${theme.curtainFoldDark}" opacity="0.32"/>
        <path d="M22,0 C55,26 108,48 178,34" fill="none" stroke="${theme.curtainFoldLight}" stroke-width="2" opacity="0.7"/>
        <path d="M0,18 C48,54 112,72 192,42" fill="none" stroke="${theme.curtainFoldDark}" stroke-width="1.5" opacity="0.45"/>
        <!-- Right draped swag -->
        <path d="M430,0 L215,0 C238,48 285,86 348,102 C382,110 408,118 430,136 Z" fill="url(#swagGrad-${theme.id})" stroke="${theme.curtainTrim}" stroke-width="1.4"/>
        <path d="M430,0 C402,36 356,72 278,62 C320,82 375,96 430,112 Z" fill="${theme.curtainFoldDark}" opacity="0.32"/>
        <path d="M408,0 C375,26 322,48 252,34" fill="none" stroke="${theme.curtainFoldLight}" stroke-width="2" opacity="0.7"/>
        <path d="M430,18 C382,54 318,72 238,42" fill="none" stroke="${theme.curtainFoldDark}" stroke-width="1.5" opacity="0.45"/>
        <!-- Center royal trim tassel -->
        <path d="M215,0 C195,46 146,85 84,102 M215,0 C235,46 284,85 346,102" fill="none" stroke="${theme.curtainTrim}" stroke-width="2.2" stroke-dasharray="3 2"/>
        <circle cx="215" cy="14" r="5" fill="${theme.curtainTrim}"/>
        <path d="M215,19 L211,34 L219,34 Z" fill="${theme.curtainTrim}" opacity="0.88"/>
        <!-- Side tie-back tassels -->
        <circle cx="28" cy="116" r="4.5" fill="${theme.curtainTrim}"/>
        <path d="M28,120 L23,138 L33,138 Z" fill="${theme.curtainTrim}"/>
        <circle cx="402" cy="116" r="4.5" fill="${theme.curtainTrim}"/>
        <path d="M402,120 L397,138 L407,138 Z" fill="${theme.curtainTrim}"/>
      </svg>`;
  }

  function courtyardArtSvg(theme) {
    const uid = theme.id;
    const isRoyal = theme.id === 'royal-maroon';
    return `
      <svg viewBox="0 0 430 245" preserveAspectRatio="xMidYMax slice" class="inv-courtyard-svg" aria-hidden="true">
        <defs>
          <linearGradient id="skyFade-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${theme.paperBg}" stop-opacity="0"/>
            <stop offset="100%" stop-color="${theme.stoneLight}" stop-opacity="0.55"/>
          </linearGradient>
          <linearGradient id="water-${uid}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${theme.waterColor}" stop-opacity="0.55"/>
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.85"/>
            <stop offset="100%" stop-color="${theme.waterColor}" stop-opacity="0.65"/>
          </linearGradient>
          <radialGradient id="roseGrad-${uid}" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stop-color="${theme.floraSecondary}"/>
            <stop offset="65%" stop-color="${theme.floraPrimary}"/>
            <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0.7"/>
          </radialGradient>
        </defs>

        <rect x="0" y="90" width="430" height="155" fill="url(#skyFade-${uid})"/>

        <!-- Subtle Architectural Balustrade / Courtyard Arch -->
        ${isRoyal ? `
          <path d="M0,185 L0,75 Q26,48 56,75 L56,185 Z" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.2" opacity="0.85"/>
          <path d="M430,185 L430,75 Q404,48 374,75 L374,185 Z" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.2" opacity="0.85"/>
          <path d="M10,185 L10,88 Q28,68 46,88 L46,185 Z" fill="${theme.paperBg}" stroke="${theme.gold}" stroke-width="1" opacity="0.9"/>
          <path d="M420,185 L420,88 Q402,68 384,88 L384,185 Z" fill="${theme.paperBg}" stroke="${theme.gold}" stroke-width="1" opacity="0.9"/>
        ` : ''}

        <!-- Tall Slender Mediterranean Cypress Trees (Left & Right) -->
        <g opacity="0.92">
          <path d="M24,188 C16,138 18,74 28,28 C38,74 40,138 33,188 Z" fill="${theme.foliageDark}"/>
          <path d="M52,190 C46,148 48,100 56,64 C64,100 66,148 60,190 Z" fill="${theme.foliageLight}"/>
          <path d="M84,195 C80,164 81,132 87,108 C93,132 94,164 90,195 Z" fill="${theme.foliageDark}" opacity="0.72"/>

          <path d="M406,188 C414,138 412,74 402,28 C392,74 390,138 397,188 Z" fill="${theme.foliageDark}"/>
          <path d="M378,190 C384,148 382,100 374,64 C366,100 364,148 370,190 Z" fill="${theme.foliageLight}"/>
          <path d="M346,195 C350,164 349,132 343,108 C337,132 336,164 340,195 Z" fill="${theme.foliageDark}" opacity="0.72"/>
        </g>

        <!-- Low Stone Courtyard Terrace Wall -->
        <rect x="0" y="182" width="430" height="63" fill="${theme.stoneLight}" opacity="0.6"/>
        <line x1="0" y1="182" x2="430" y2="182" stroke="${theme.stoneDark}" stroke-width="1.4" opacity="0.7"/>

        <!-- Classic Tiered Stone Garden Fountain (Center) -->
        <g transform="translate(215, 198)">
          <!-- Animated gentle water arcs -->
          <path d="M0,-62 C-12,-74 -24,-62 -26,-44" fill="none" stroke="${theme.waterColor}" stroke-width="1.5" stroke-dasharray="3 2" class="inv-water-arc"/>
          <path d="M0,-62 C12,-74 24,-62 26,-44" fill="none" stroke="${theme.waterColor}" stroke-width="1.5" stroke-dasharray="3 2" class="inv-water-arc"/>
          <path d="M-24,-40 C-38,-32 -46,-16 -48,-4" fill="none" stroke="${theme.waterColor}" stroke-width="1.4" stroke-dasharray="3 2" class="inv-water-arc"/>
          <path d="M24,-40 C38,-32 46,-16 48,-4" fill="none" stroke="${theme.waterColor}" stroke-width="1.4" stroke-dasharray="3 2" class="inv-water-arc"/>

          <!-- Top finial & upper bowl -->
          <ellipse cx="0" cy="-60" rx="4" ry="7" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1"/>
          <path d="M-24,-44 Q0,-33 24,-44 L18,-37 Q0,-30 -18,-37 Z" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.2"/>
          <rect x="-5" y="-54" width="10" height="12" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1"/>

          <!-- Mid pedestal & basin -->
          <path d="M-8,-36 L-12,-8 L12,-8 L8,-36 Z" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.1"/>
          <ellipse cx="0" cy="-4" rx="68" ry="15" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.6"/>
          <ellipse cx="0" cy="-4" rx="58" ry="10.5" fill="url(#water-${uid})"/>
          <path d="M-68,-4 L-62,14 Q0,27 62,14 L68,-4 Q0,11 -68,-4 Z" fill="${theme.stoneLight}" stroke="${theme.stoneDark}" stroke-width="1.4"/>
          <ellipse cx="0" cy="-4" rx="34" ry="4.5" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.8"/>
        </g>

        <!-- Lush Botanical Rose & Foliage Clusters (Left Foreground) -->
        <g>
          <path d="M-6,242 C18,214 50,192 94,196 C72,216 42,235 -6,242 Z" fill="${theme.foliageDark}"/>
          <path d="M18,244 C48,216 86,204 128,212 C102,230 68,242 18,244 Z" fill="${theme.foliageLight}"/>
          <path d="M84,224 C98,200 116,184 134,178" fill="none" stroke="${theme.foliageDark}" stroke-width="1.6"/>
          <!-- Roses left -->
          <g transform="translate(34,218)"><circle r="17" fill="url(#roseGrad-${uid})"/><circle r="11" fill="none" stroke="${theme.floraSecondary}" stroke-width="1.5" opacity="0.75"/><circle r="5" fill="${theme.floraSecondary}" opacity="0.85"/></g>
          <g transform="translate(68,206)"><circle r="14" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1.2"/><circle r="7" fill="${theme.floraPrimary}" opacity="0.55"/></g>
          <g transform="translate(98,224)"><circle r="15" fill="url(#roseGrad-${uid})"/><circle r="8" fill="none" stroke="${theme.floraSecondary}" stroke-width="1.3"/></g>
          <g transform="translate(128,232)"><circle r="11" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1"/><circle r="4.5" fill="${theme.gold}" opacity="0.7"/></g>
          <g transform="translate(14,192)"><circle r="12" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1"/><circle r="5" fill="${theme.floraPrimary}" opacity="0.6"/></g>
        </g>

        <!-- Lush Botanical Rose & Foliage Clusters (Right Foreground) -->
        <g>
          <path d="M436,242 C412,214 380,192 336,196 C358,216 388,235 436,242 Z" fill="${theme.foliageDark}"/>
          <path d="M412,244 C382,216 344,204 302,212 C328,230 362,242 412,244 Z" fill="${theme.foliageLight}"/>
          <path d="M346,224 C332,200 314,184 296,178" fill="none" stroke="${theme.foliageDark}" stroke-width="1.6"/>
          <!-- Roses right -->
          <g transform="translate(396,218)"><circle r="17" fill="url(#roseGrad-${uid})"/><circle r="11" fill="none" stroke="${theme.floraSecondary}" stroke-width="1.5" opacity="0.75"/><circle r="5" fill="${theme.floraSecondary}" opacity="0.85"/></g>
          <g transform="translate(362,206)"><circle r="14" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1.2"/><circle r="7" fill="${theme.floraPrimary}" opacity="0.55"/></g>
          <g transform="translate(332,224)"><circle r="15" fill="url(#roseGrad-${uid})"/><circle r="8" fill="none" stroke="${theme.floraSecondary}" stroke-width="1.3"/></g>
          <g transform="translate(302,232)"><circle r="11" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1"/><circle r="4.5" fill="${theme.gold}" opacity="0.7"/></g>
          <g transform="translate(416,192)"><circle r="12" fill="${theme.floraSecondary}" stroke="${theme.floraPrimary}" stroke-width="1"/><circle r="5" fill="${theme.floraPrimary}" opacity="0.6"/></g>
        </g>

        <!-- Golden Sparkle Dots -->
        <g fill="${theme.gold}" opacity="0.65">
          <circle cx="118" cy="164" r="1.8"/><circle cx="312" cy="158" r="1.8"/>
          <circle cx="152" cy="142" r="1.3"/><circle cx="282" cy="138" r="1.3"/>
          <circle cx="72" cy="152" r="1.5"/><circle cx="358" cy="148" r="1.5"/>
        </g>
      </svg>`;
  }

  function floralDividerSvg(theme) {
    return `
      <svg viewBox="0 0 240 28" class="inv-divider-svg" aria-hidden="true">
        <line x1="8" y1="14" x2="88" y2="14" stroke="${theme.gold}" stroke-width="0.8" opacity="0.55"/>
        <line x1="152" y1="14" x2="232" y2="14" stroke="${theme.gold}" stroke-width="0.8" opacity="0.55"/>
        <path d="M96,14 C104,7 112,7 120,14 C128,7 136,7 144,14 C136,21 128,21 120,14 C112,21 104,21 96,14 Z" fill="none" stroke="${theme.gold}" stroke-width="1.1"/>
        <circle cx="120" cy="14" r="2.6" fill="${theme.accent}"/>
      </svg>`;
  }

  function defaultGallerySlideHtml(theme, index, payload) {
    const slides = [
      {
        title: `${payload.groomName || 'Aryan'} & ${payload.brideName || 'Meera'}`,
        subtitle: 'Two hearts, one timeless promise',
        motif: 'rings'
      },
      {
        title: payload.venueName || 'The Royal Gardens',
        subtitle: payload.venueCity || 'A celebration of love & tradition',
        motif: 'arch'
      },
      {
        title: 'Forever Begins Here',
        subtitle: 'We cannot wait to celebrate with you',
        motif: 'bouquet'
      }
    ];
    const item = slides[index % slides.length];
    return `
      <div class="inv-gallery-art-card" style="background: linear-gradient(155deg, ${theme.paperSurface} 0%, ${theme.curtainBase} 100%); border-color: ${theme.gold}44;">
        <div class="inv-gallery-art-inner" style="border-color: ${theme.gold}55;">
          <svg viewBox="0 0 120 70" width="96" height="56" aria-hidden="true">
            ${item.motif === 'rings' ? `
              <circle cx="48" cy="36" r="18" fill="none" stroke="${theme.gold}" stroke-width="2.2"/>
              <circle cx="72" cy="36" r="18" fill="none" stroke="${theme.accent}" stroke-width="2.2"/>
              <polygon points="72,13 77,19 72,22 67,19" fill="${theme.gold}"/>
            ` : item.motif === 'arch' ? `
              <path d="M26,62 L26,34 Q60,2 94,34 L94,62" fill="none" stroke="${theme.gold}" stroke-width="2"/>
              <path d="M36,62 L36,37 Q60,14 84,37 L84,62" fill="none" stroke="${theme.accent}" stroke-width="1.3" opacity="0.7"/>
              <circle cx="60" cy="34" r="5" fill="${theme.floraPrimary}"/>
            ` : `
              <path d="M60,56 C46,44 36,30 42,20 C48,14 58,20 60,28 C62,20 72,14 78,20 C84,30 74,44 60,56 Z" fill="${theme.floraPrimary}" opacity="0.85"/>
              <path d="M32,48 C44,44 52,48 60,58 C68,48 76,44 88,48" fill="none" stroke="${theme.foliageDark}" stroke-width="1.8"/>
            `}
          </svg>
          <div class="inv-gallery-art-title" style="color:${theme.ink}">${item.title}</div>
          <div class="inv-gallery-art-sub" style="color:${theme.inkMuted}">${item.subtitle}</div>
        </div>
      </div>`;
  }

  global.NoorThemes = {
    THEMES,
    list: Object.values(THEMES),
    getTheme,
    embossedDoorSvg,
    curtainSwagSvg,
    courtyardArtSvg,
    floralDividerSvg,
    defaultGallerySlideHtml
  };
})(window);

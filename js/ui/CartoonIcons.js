// Кастомные рисованные мультяшные SVG-иконки с чёрной обводкой (#1c120b) — без системных смайликов!

const INK = '#1c120b';

export const ICONS = {
  coin: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <circle cx="14" cy="14" r="11" fill="#ffd447" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="14" cy="14" r="7.2" fill="#f3a81e" stroke="${INK}" stroke-width="1.8"/>
    <path d="M14 9v10M11 11.5h5.5M11 16.5h5.5" stroke="#fff7cc" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  wheat: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M14 25V7" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <ellipse cx="10.5" cy="17" rx="3.4" ry="2.2" transform="rotate(-35 10.5 17)" fill="#f5c23b" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="17.5" cy="17" rx="3.4" ry="2.2" transform="rotate(35 17.5 17)" fill="#f5c23b" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="10.5" cy="11.5" rx="3.4" ry="2.2" transform="rotate(-35 10.5 11.5)" fill="#ffda57" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="17.5" cy="11.5" rx="3.4" ry="2.2" transform="rotate(35 17.5 11.5)" fill="#ffda57" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="14" cy="6.2" rx="2.6" ry="3.8" fill="#ffe678" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  bread: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M4 17c0-6 4.5-10 10-10s10 4 10 10c0 3-2 5-5 5H9c-3 0-5-2-5-5z" fill="#e89a38" stroke="${INK}" stroke-width="2.4"/>
    <path d="M9 12l2.5 3.5M14 10.5l2.5 3.5M19 12.5l1.8 2.5" stroke="#fff2c4" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  shop: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M4 11h20v12H4z" fill="#f7e3b5" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M3 11l2.5-6h17L25 11c0 2-1.8 3-3.5 3S18 13 18 11c0 2-2 3-4 3s-4-1-4-3c0 2-1.8 3-3.5 3S3 13 3 11z" fill="#e34736" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="10.5" y="15" width="7" height="8" rx="1.5" fill="#8b5a2b" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  gear: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M12 3h4l.8 3.2a8 8 0 0 1 2.2 1.2l3.1-1 2 3.5-2.3 2.3c.2.9.2 2.7 0 3.6l2.3 2.3-2 3.5-3.1-1a8 8 0 0 1-2.2 1.2L16 25h-4l-.8-3.2a8 8 0 0 1-2.2-1.2l-3.1 1-2-3.5 2.3-2.3a8 8 0 0 1 0-3.6L3.9 9.9l2-3.5 3.1 1a8 8 0 0 1 2.2-1.2z" fill="#7fc8f8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="3.8" fill="#fff6df" stroke="${INK}" stroke-width="2.2"/>
  </svg>`,

  field: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <rect x="3.5" y="5" width="21" height="18" rx="4" fill="#6cc04a" stroke="${INK}" stroke-width="2.4"/>
    <path d="M4 16c5-2.5 10-2.5 20 0v5.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#f3be3b" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  rusty_scythe: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M19 24L11 7" stroke="#8b5a2b" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M19 24L11 7" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M11 7C6 7 3.5 10.5 3.5 14c3.5-2.4 7.5-2.5 11.5-2.2z" fill="#b3886c" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  steel_scythe: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M20 24L11 6" stroke="#6b4423" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M11 6C5 6.5 2.5 11 2.5 15c4.2-2.8 8.8-3 13-2.5z" fill="#9cd0f5" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  golden_scythe: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M20 24L11 6" stroke="#7d2520" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M11 6C4.5 6.5 2 11 2 15.5c4.5-3 9.2-3.2 13.5-2.7z" fill="#ffd23f" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M13 10.5C8 11 5.5 14 5 17.5c3.2-1.8 6.8-2 10-1.6z" fill="#ffea85" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  brushcutter: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M21 6L9 19" stroke="#cbd5e1" stroke-width="3.4" stroke-linecap="round"/>
    <rect x="17" y="3.5" width="7" height="6" rx="2" fill="#e64833" stroke="${INK}" stroke-width="2"/>
    <circle cx="8.5" cy="20" r="5.5" fill="#ffd23f" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="8.5" cy="20" r="2" fill="${INK}"/>
  </svg>`,

  mini_tractor: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <rect x="5" y="10" width="15" height="8" rx="2" fill="#de3d2e" stroke="${INK}" stroke-width="2.2"/>
    <rect x="12" y="5" width="7" height="6" rx="1.5" fill="#8ed4ff" stroke="${INK}" stroke-width="2"/>
    <circle cx="9" cy="20" r="3.6" fill="#333" stroke="${INK}" stroke-width="2"/>
    <circle cx="19" cy="19" r="4.6" fill="#333" stroke="${INK}" stroke-width="2"/>
    <circle cx="19" cy="19" r="1.8" fill="#ffd23f"/>
  </svg>`,

  combine_harvester: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <rect x="8" y="8" width="15" height="10" rx="2" fill="#f4a81d" stroke="${INK}" stroke-width="2.2"/>
    <rect x="9" y="5" width="7" height="5" rx="1.5" fill="#8ed4ff" stroke="${INK}" stroke-width="2"/>
    <circle cx="5.5" cy="16" r="3.8" fill="#de3d2e" stroke="${INK}" stroke-width="2"/>
    <circle cx="13" cy="20.5" r="3.5" fill="#333" stroke="${INK}" stroke-width="2"/>
    <circle cx="20.5" cy="20.5" r="3" fill="#333" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  lock: `<svg viewBox="0 0 24 24" class="svg-ico" aria-hidden="true">
    <rect x="5" y="10" width="14" height="10" rx="2.5" fill="#c9b48d" stroke="${INK}" stroke-width="2.2"/>
    <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="${INK}" stroke-width="2.2"/>
  </svg>`,

  check: `<svg viewBox="0 0 24 24" class="svg-ico" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#2a8a28" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  crown: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M4 20L6 9l5.5 5L14 7l2.5 7L22 9l2 11z" fill="#ffd23f" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  fish: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M22 14c-3.5-5.2-10-6.2-14.5-2.2L3.5 8.8v10.4l4-3c4.5 4 11 3 14.5-2.2z" fill="#4aa8d8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="17.5" cy="12.5" r="1.5" fill="${INK}"/>
  </svg>`,

  rod: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M5 23C9 15 14 8 22 5" fill="none" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/>
    <path d="M5 23C9 15 14 8 22 5" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M22 5v11.5" fill="none" stroke="#cbd5e1" stroke-width="1.6" stroke-dasharray="2 1.5"/>
    <circle cx="22" cy="18.5" r="3" fill="#e64833" stroke="${INK}" stroke-width="1.8"/>
    <path d="M19.5 18.5h5" stroke="#fff7ed" stroke-width="1.5"/>
  </svg>`,

  honey: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <rect x="8" y="4.5" width="12" height="4" rx="1.5" fill="#d6a43a" stroke="${INK}" stroke-width="2"/>
    <path d="M7.5 9.5h13c1.6 0 2.5 1.4 2.5 3.4v7.2c0 2.6-1.8 4.4-4.5 4.4h-9c-2.7 0-4.5-1.8-4.5-4.4v-7.2c0-2 0.9-3.4 2.5-3.4z" fill="#f7b322" stroke="${INK}" stroke-width="2.1"/>
    <path d="M8.5 14.5h11" stroke="#ffe484" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="11" cy="18.5" r="1.4" fill="#fff2b2"/>
  </svg>`,

  beehive: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M4.5 11.5L14 4.5l9.5 7z" fill="#b85636" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>
    <rect x="7" y="11.5" width="14" height="11" rx="1.5" fill="#f0dfa8" stroke="${INK}" stroke-width="2.1"/>
    <rect x="10.5" y="16.5" width="7" height="2.4" rx="1" fill="${INK}"/>
    <path d="M9 22.5v3M19 22.5v3" stroke="#8d5b32" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,

  windmill: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M9.5 24l1.5-12h6l1.5 12z" fill="#efe3c8" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M14 11L6 4M14 11l8-7M14 11l8 7M14 11l-8 7" stroke="#8d5b32" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="14" cy="11" r="2.2" fill="#e2b13c" stroke="${INK}" stroke-width="1.6"/>
  </svg>`,

  mail: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <rect x="3" y="6" width="22" height="16" rx="3.2" fill="#fff6df" stroke="#1c120b" stroke-width="2.4"/>
    <path d="M4.2 8 L14 15.5 L23.8 8" fill="none" stroke="#1c120b" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="14" cy="15.2" r="2.7" fill="#d9382e" stroke="#1c120b" stroke-width="1.5"/>
  </svg>`,
  radio: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M7 10L19 4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="4" y="10" width="20" height="13" rx="3" fill="#b86b3a" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="10.5" cy="16.5" r="3.6" fill="#3a2a1d" stroke="${INK}" stroke-width="1.8"/>
    <rect x="16.5" y="13" width="5" height="2.4" rx="1" fill="#ffe082" stroke="${INK}" stroke-width="1.4"/>
    <circle cx="19" cy="18.8" r="1.7" fill="#ffd23f" stroke="${INK}" stroke-width="1.4"/>
  </svg>`,

  clock: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <circle cx="8" cy="6.5" r="3" fill="#e2b13c" stroke="${INK}" stroke-width="2"/>
    <circle cx="20" cy="6.5" r="3" fill="#e2b13c" stroke="${INK}" stroke-width="2"/>
    <rect x="5" y="7.5" width="18" height="15" rx="4.5" fill="#c63527" stroke="${INK}" stroke-width="2.2"/>
    <rect x="8" y="10.5" width="12" height="9" rx="2.2" fill="#f7edd6" stroke="${INK}" stroke-width="1.8"/>
    <path d="M14 15v-3M14 15l2.6 1.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  telescope: `<svg viewBox="0 0 28 28" class="svg-ico" aria-hidden="true">
    <path d="M13 15l-4.5 9M13 15l4.5 9M13 15v8.5" stroke="#6b4326" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M5 13.5l14.5-6.5 2.5 5.2-14.5 6.5z" fill="#dca83e" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>
    <path d="M19 6.5l3.5-1.5 2.5 5.4-3.5 1.5z" fill="#438e80" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="7" cy="6.5" r="2.2" fill="#ffe678" stroke="${INK}" stroke-width="1.5"/>
  </svg>`
};

export function iconHtml(name) {
  return ICONS[name] || '';
}

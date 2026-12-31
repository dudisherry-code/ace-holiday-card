/* Tab logos, drawn small and simple so they read at 16px. Real apps are approximated; invented ones are our own. */
const box = { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true } as const;

export const FavWhatsApp = () => (
  <svg {...box} className="fav-svg">
    <path d="M8 1.2a6.8 6.8 0 0 0-5.86 10.25L1.2 14.8l3.43-.9A6.8 6.8 0 1 0 8 1.2Z" fill="#25d366" />
    <path d="M5.9 4.6c.15 0 .3 0 .42.32l.55 1.33c.05.12.02.26-.06.36l-.4.47c-.08.1-.09.23-.02.34.33.56.98 1.27 1.85 1.7.12.06.26.03.34-.07l.46-.56c.1-.12.26-.15.4-.09l1.3.62c.15.07.23.23.2.39-.1.6-.6 1.2-1.3 1.25-1.92.12-4.6-2.3-4.66-4.2-.02-.7.43-1.3.92-1.86Z" fill="#fff" />
  </svg>
);

export const FavPinterest = () => (
  <svg {...box} className="fav-svg">
    <circle cx="8" cy="8" r="7.4" fill="#e60023" />
    <path d="M8.3 3.3c-2.7 0-4.1 1.9-4.1 3.5 0 1 .37 1.85 1.17 2.17.13.05.25 0 .29-.15l.12-.46c.04-.14.02-.2-.09-.32-.24-.28-.39-.65-.39-1.17 0-1.5 1.12-2.85 2.92-2.85 1.6 0 2.47.97 2.47 2.27 0 1.71-.76 3.15-1.88 3.15-.62 0-1.08-.51-.93-1.14.18-.75.52-1.56.52-2.1 0-.48-.26-.89-.8-.89-.63 0-1.14.66-1.14 1.53 0 .56.19.94.19.94l-.76 3.2c-.22.95-.03 2.12-.02 2.24.01.07.1.09.14.03.06-.07.8-.99 1.05-1.9l.4-1.57c.2.38.79.72 1.41.72 1.86 0 3.12-1.7 3.12-3.97 0-1.72-1.45-3.32-3.66-3.32Z" fill="#fff" />
  </svg>
);

export const FavGoogle = () => (
  <svg {...box} className="fav-svg">
    <path d="M15.2 8.17c0-.52-.05-1.02-.13-1.5H8v2.85h4.05a3.47 3.47 0 0 1-1.5 2.27v1.88h2.43c1.42-1.31 2.22-3.24 2.22-5.5Z" fill="#4285f4" />
    <path d="M8 15.5c2.03 0 3.73-.67 4.98-1.83l-2.43-1.88c-.67.45-1.53.72-2.55.72-1.96 0-3.62-1.32-4.21-3.1H1.28v1.94A7.5 7.5 0 0 0 8 15.5Z" fill="#34a853" />
    <path d="M3.79 9.41a4.5 4.5 0 0 1 0-2.82V4.65H1.28a7.5 7.5 0 0 0 0 6.7l2.51-1.94Z" fill="#fbbc05" />
    <path d="M8 3.48c1.1 0 2.1.38 2.88 1.13l2.15-2.15A7.2 7.2 0 0 0 8 .5a7.5 7.5 0 0 0-6.72 4.15l2.51 1.94C4.38 4.8 6.04 3.48 8 3.48Z" fill="#ea4335" />
  </svg>
);

/** Gmail (real name since Dec 31; no Gmail logo): a plain envelope in red. */
export const FavWrenMail = () => (
  <svg {...box} className="fav-svg">
    <rect x=".8" y=".8" width="14.4" height="14.4" rx="3.6" fill="#d93025" />
    <path d="M4 5.6h8v5.2H4z" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="m4.2 5.9 3.8 2.7 3.8-2.7" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Invented shops: a shopping bag in the store's color. */
export const FavShop = ({ color = '#6b5b4f' }: { color?: string }) => (
  <svg {...box} className="fav-svg">
    <rect x=".8" y=".8" width="14.4" height="14.4" rx="3.6" fill={color} />
    <path d="M4.6 6.2h6.8l-.5 5.6H5.1z" fill="none" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M6.3 6.2V5.4a1.7 1.7 0 0 1 3.4 0v.8" fill="none" stroke="#fff" strokeWidth="1.2" />
  </svg>
);

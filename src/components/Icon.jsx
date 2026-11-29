import React from 'react';

// Pure, zero-dependency SVG icons that render instantaneously without downloading webfonts
export function Icon({ name, size = 18, color = 'currentColor', fill = 'none', style = {} }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: fill === 'currentColor' || fill === true ? color : fill,
    stroke: color,
    strokeWidth: fill === 'none' ? 2 : 0,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }
  };

  switch (name) {
    case 'shopping_bag':
    case 'bag':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      );

    case 'favorite':
    case 'heart':
      return (
        <svg
          {...props}
          fill={fill === true || fill === 'currentColor' ? color : 'none'}
          strokeWidth={fill === true || fill === 'currentColor' ? 0 : 2}
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      );

    case 'search':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );

    case 'chat':
    case 'whatsapp':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );

    case 'local_shipping':
    case 'truck':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );

    case 'check':
      return (
        <svg {...props} fill="none" strokeWidth={2.5}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );

    case 'check_circle':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );

    case 'close':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );

    case 'add':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );

    case 'delete':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );

    case 'spa':
    case 'lotus':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M12 2C9 6 5 9 5 13a7 7 0 0 0 14 0c0-4-4-7-7-11z" />
          <path d="M12 22V12" />
        </svg>
      );

    case 'lock':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );

    case 'manage_search':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      );

    case 'chevron_left':
      return (
        <svg {...props} fill="none" strokeWidth={2.5}>
          <polyline points="15 18 9 12 15 6" />
        </svg>
      );

    case 'chevron_right':
      return (
        <svg {...props} fill="none" strokeWidth={2.5}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );

    case 'user':
    case 'person':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );

    case 'location':
    case 'pin':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );

    case 'logout':
      return (
        <svg {...props} fill="none" strokeWidth={2}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );

    default:
      return null;
  }
}
export default Icon;

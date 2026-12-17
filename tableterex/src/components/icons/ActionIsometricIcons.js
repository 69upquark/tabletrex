'use client';
import React from 'react';

/**
 * 3D Isometric Action Icons matching TableTerex's stacked-layer isometric icon style.
 * Uses #E06830 -> #C9561E brand orange, #2A2A28 -> #111110 obsidian, and #FFFFFF -> #E8E0D0 ivory depth layers.
 */

export function IsometricCartIcon({
  size = 28,
  showArrow = true,
  isSuccess = false,
  className = '',
  ...props
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="tt_iso_cart_org" x1="8" y1="8" x2="34" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E06830" />
          <stop offset="1" stopColor="#C9561E" />
        </linearGradient>
        <linearGradient id="tt_iso_cart_obs" x1="8" y1="10" x2="32" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2A2A28" />
          <stop offset="1" stopColor="#111110" />
        </linearGradient>
        <linearGradient id="tt_iso_cart_crm" x1="12" y1="11" x2="33" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E8E0D0" />
        </linearGradient>
      </defs>

      {/* Isometric floor shadow */}
      <ellipse cx="21" cy="34.5" rx="11.5" ry="2.2" fill="#D4C9B5" fillOpacity="0.65" />

      {/* 3D Extruded Rear/Bottom Basket Depth */}
      <path
        d="M11.5 16L14.5 27.5H29.5L33.5 17.5L11.5 16Z"
        fill="#9C3F13"
        opacity="0.35"
        transform="translate(1.2, 1.5)"
      />

      {/* Cart Handle & Stem (3D Obsidian with Orange Grip) */}
      <path
        d="M6.5 10.5H10.2L13.4 25.2H28.8"
        stroke="url(#tt_iso_cart_obs)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="4.5" y="9" width="4.4" height="2.8" rx="1.4" fill="url(#tt_iso_cart_org)" />

      {/* 3D Isometric Basket Left/Front Face */}
      <path
        d="M11.4 14.2L32.8 14.2L29.6 24.2H13.5L11.4 14.2Z"
        fill="url(#tt_iso_cart_obs)"
      />
      {/* 3D Orange Isometric Side/Bevel Accent Panel */}
      <path
        d="M27.2 14.2H32.8L29.6 24.2H24.6L27.2 14.2Z"
        fill="url(#tt_iso_cart_org)"
      />
      {/* Top Rim Highlight */}
      <path
        d="M12.2 15.2H31.8"
        stroke="url(#tt_iso_cart_crm)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Subtle Geometric Basket Ribs */}
      <path d="M16.5 17V22" stroke="#E8E0D0" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />
      <path d="M21 17V22" stroke="#E8E0D0" strokeWidth="1.2" strokeLinecap="round" opacity="0.45" />

      {/* 3D Wheels (Obsidian Outer + Orange Hub) */}
      <circle cx="15.8" cy="30.2" r="2.7" fill="#111110" />
      <circle cx="15.8" cy="30.2" r="1.1" fill="#E06830" />
      <circle cx="27.2" cy="30.2" r="2.7" fill="#111110" />
      <circle cx="27.2" cy="30.2" r="1.1" fill="#E06830" />

      {/* Optional 3D Action Arrow (Resting State) */}
      {showArrow && !isSuccess && (
        <g className="nl-cart-arrow">
          <path
            d="M21.5 6.2V12.2"
            stroke="#E06830"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M18.6 9.8L21.5 12.8L24.4 9.8"
            stroke="#E06830"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* 3D Success Checkmark */}
      <path
        d="M17.2 19.2L20.4 22.4L26.2 16.4"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`nl-cart-checkmark ${isSuccess ? 'is-visible' : ''}`}
      />
    </svg>
  );
}

export function IsometricHeartIcon({
  size = 22,
  active = false,
  className = '',
  ...props
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="tt_iso_heart_active_top" x1="8" y1="6" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF5A47" />
          <stop offset="0.55" stopColor="#E06830" />
          <stop offset="1" stopColor="#C9561E" />
        </linearGradient>
        <linearGradient id="tt_iso_heart_idle_top" x1="8" y1="6" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E8E0D0" />
        </linearGradient>
      </defs>

      {/* Stacked 3D Isometric Extrusion Layers */}
      <path
        d="M18 30.6C18 30.6 6.2 22.9 6.2 14.3C6.2 10.4 9.2 7.5 12.9 7.5C15.1 7.5 17 8.6 18 10.3C19 8.6 20.9 7.5 23.1 7.5C26.8 7.5 29.8 10.4 29.8 14.3C29.8 22.9 18 30.6 18 30.6Z"
        fill={active ? '#8F2D0E' : '#7D7669'}
        transform="translate(0, 2.4)"
      />
      <path
        d="M18 30.6C18 30.6 6.2 22.9 6.2 14.3C6.2 10.4 9.2 7.5 12.9 7.5C15.1 7.5 17 8.6 18 10.3C19 8.6 20.9 7.5 23.1 7.5C26.8 7.5 29.8 10.4 29.8 14.3C29.8 22.9 18 30.6 18 30.6Z"
        fill={active ? '#B33C18' : '#B3AA99'}
        transform="translate(0, 1.2)"
      />

      {/* Top 3D Heart Face */}
      <path
        d="M18 30.2C18 30.2 6.2 22.5 6.2 13.9C6.2 10 9.2 7.1 12.9 7.1C15.1 7.1 17 8.2 18 9.9C19 8.2 20.9 7.1 23.1 7.1C26.8 7.1 29.8 10 29.8 13.9C29.8 22.5 18 30.2 18 30.2Z"
        fill={active ? 'url(#tt_iso_heart_active_top)' : 'url(#tt_iso_heart_idle_top)'}
        stroke={active ? '#FF8775' : '#FFFFFF'}
        strokeWidth="0.9"
      />

      {/* 3D Specular Highlight Arc on Left Lobe */}
      <path
        d="M10.1 12.9C10.1 11.2 11.4 10 13 10"
        stroke={active ? '#FFD2C9' : '#E06830'}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity={active ? 0.9 : 0.75}
      />
    </svg>
  );
}

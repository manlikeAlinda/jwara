// Single SVG sprite used across the site (social + system icons)
export default function UiSprite() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" style={{ display: 'none' }}>
      {/* System */}
      <symbol id="icon-user" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </symbol>
      <symbol id="icon-cart" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 12.39A2 2 0 0 0 9.62 15h8.76a2 2 0 0 0 2-1.61L23 6H6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-heart" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 22l7.8-8.6 1-1a5.5 5.5 0 0 0 0-7.8z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
      <symbol id="icon-star" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 17.3l-5.6 3 1.1-6.4-4.6-4.5 6.4-.9 2.9-5.8 2.9 5.8 6.4.9-4.6 4.5 1.1 6.4z" />
      </symbol>

      {/* Social (new, polished) */}
      <symbol id="i-wa" viewBox="0 0 24 24">
        <path fill="currentColor" d="M20.5 12.1A8.5 8.5 0 0 1 3.8 18l-1.5 3.1a.6.6 0 0 0 .8.8l3.1-1.4a8.5 8.5 0 1 0 14.3-8.4z"/>
        <path fill="#fff" d="M9.2 7.8a.9.9 0 0 0-1.3 0c-2.1 2.1-1.4 4.8.7 7.2 2.2 2.5 5.1 3.6 7.1 2.1a.9.9 0 0 0 .1-1.3l-1-1a.9.9 0 0 0-1.2-.1l-1.1.8c-1.5-.5-3.1-1.8-3.9-3.2l.8-1.1a.9.9 0 0 0-.1-1.2l-1.1-1.2z"/>
      </symbol>
      <symbol id="i-ig" viewBox="0 0 24 24">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1.5" />
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <path fill="currentColor" d="M18 2h3l-7.5 8.6L22 22h-6.9l-5.4-7.1L3.6 22H.6l8-9.2L2 2h7l4.9 6.5L18 2z" />
      </symbol>
    </svg>
  );
}

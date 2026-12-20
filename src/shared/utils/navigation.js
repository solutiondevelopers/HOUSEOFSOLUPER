/**
 * Returns true when url is a valid http(s) link rather than a '#' placeholder.
 */
export function isValidExternalUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

/**
 * Smoothly scrolls to the footer ContactSection if mounted.
 */
export function scrollToContact() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('contact-section');
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

const paths = {
  cal: '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-8 15-8 16 0"/>',
  heart: '<path d="M12 20S3 14.500 3 8.500C3 4 9 3 12 7c3-4 9-3 9 1.500C21 14.500 12 20 12 20z"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>'
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[n]}</svg>`;
export const logo = '<svg class="logo" viewBox="0 0 80 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><circle cx="40" cy="24" r="20"/><circle cx="56" cy="24" r="20"/></svg>';

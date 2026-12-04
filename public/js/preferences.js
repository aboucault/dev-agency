/* User choices stay in this browser; no personal data leaves the machine. */
const OfficePreferences = {
  load() {
    try {
      const theme = localStorage.getItem('jojo-theme');
      return { theme: ['office', 'backrooms', 'poolrooms'].includes(theme) ? theme : 'office',
        brioche: localStorage.getItem('jojo-brioche') === 'true',
        pria: localStorage.getItem('jojo-pria') === 'true' };
    } catch { return { theme: 'office', brioche: false, pria: false }; }
  },
  save(settings) {
    try {
      for (const key of ['theme', 'brioche', 'pria']) localStorage.setItem('jojo-' + key, String(settings[key]));
    } catch { /* Browser storage can be disabled. Choices still apply to this session. */ }
  }
};

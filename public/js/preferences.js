const defaultAgencyName = () => typeof AGENCY_CONFIG === 'undefined' ? 'Agence Jojo 117' : AGENCY_CONFIG.agencyName;
/* User choices stay in this browser; no personal data leaves the machine. */
const OfficePreferences = {
  load() {
    try {
      const theme = localStorage.getItem('jojo-theme');
      return { theme: ['office', 'backrooms', 'poolrooms'].includes(theme) ? theme : 'office',
        brioche: localStorage.getItem('jojo-brioche') === 'true',
        pria: localStorage.getItem('jojo-pria') === 'true',
        agencyName: (localStorage.getItem('jojo-agencyName') || '').trim() || defaultAgencyName() };
    } catch { return { theme: 'office', brioche: false, pria: false, agencyName: defaultAgencyName() }; }
  },
  save(settings) {
    try {
      for (const key of ['theme', 'brioche', 'pria', 'agencyName']) localStorage.setItem('jojo-' + key, String(key === 'agencyName' ? (settings[key] || '').trim() || defaultAgencyName() : settings[key]));
    } catch { /* Browser storage can be disabled. Choices still apply to this session. */ }
  }
};

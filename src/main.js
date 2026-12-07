import { initApp } from './features/app.js';

// Bundled fonts (offline-first): no runtime Google Fonts request.
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/latin-400-italic.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';

// Initialize the app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initApp();
  });
} else {
  initApp();
}

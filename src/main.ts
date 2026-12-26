import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-900.css';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';

import './styles/main.css';

import { initAmbient } from './modules/ambient';
import { initCapabilities } from './modules/capabilities';
import { initCursor } from './modules/cursor';
import { initMotion } from './modules/motion';
import { initNavigation } from './modules/navigation';
import { initPipeline } from './modules/pipeline';
import { initProjects } from './modules/projects';
import { initRlLab } from './modules/rlLab';

const year = document.getElementById('year');
if (year) {
  year.textContent = String(new Date().getFullYear());
}

initNavigation();
initMotion();
initProjects();
initCapabilities();
initPipeline();
initRlLab();
initAmbient();
initCursor();

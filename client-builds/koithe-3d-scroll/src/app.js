// Entry: smooth scrolling first, then the site router.
import './smooth.js';
import './site.js';

const ld = document.getElementById('loader');
if (ld) setTimeout(() => ld.classList.add('done'), 400);

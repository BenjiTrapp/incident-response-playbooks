'use strict';
// Keep the prototype's autosave and panel dimensions isolated from the app.
const localStorage = {
  getItem: key => window.localStorage.getItem('studio:' + key),
  setItem: (key, value) => window.localStorage.setItem('studio:' + key, value),
  removeItem: key => window.localStorage.removeItem('studio:' + key)
};
window.addEventListener('load', () => {
  const app = window.app;
  if (!localStorage.getItem('raccoon-ir-autosave')) {
    app.studio.load(window.offlineExamples[0]);
  }
  app._switchTab('impact');
  const target = [...document.querySelectorAll('[data-module]')].find(
    b => b.dataset.module === location.hash.slice(1)
  );
  target?.click();
});

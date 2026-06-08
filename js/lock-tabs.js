// lock-tabs.js
(function() {
  function initLockTabs() {
    const tabs = document.querySelectorAll('.lock-tab');
    const contents = document.querySelectorAll('.lock-tab-content');
    if (!tabs.length) return;
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        contents.forEach(content => content.classList.remove('active'));
        const activeContent = target === 'login' ? document.getElementById('tab-login') : document.getElementById('tab-about');
        if (activeContent) activeContent.classList.add('active');
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLockTabs);
  } else {
    initLockTabs();
  }
})();
/*
 * Stories link, step 1. Inside Instagram's built-in browser, the page only asks the visitor
 * to open the next page (data-target) in the phone's browser. In any other browser it goes
 * straight to the next page. Every visitor gets the same page and the same link.
 * Nothing is sent to any server.
 */
(function () {
  'use strict';

  var script = document.currentScript;
  var target = new URL(script.getAttribute('data-target'), location.href).href;
  var ua = navigator.userAgent || '';
  var platform = !/Instagram/i.test(ua) ? '' : /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : '';

  if (!platform) {
    location.replace(target);
    return;
  }

  var next = new URL(target);
  var open = document.getElementById('bridge-open');
  var help = document.getElementById('bridge-help');
  var copy = document.getElementById('bridge-copy');
  var status = document.getElementById('bridge-status');

  open.href = platform === 'android'
    ? 'intent://' + next.host + next.pathname + next.search +
      '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' +
      encodeURIComponent(target) + ';end'
    : 'instagram://extbrowser/?url=' + encodeURIComponent(target);

  open.addEventListener('click', function () {
    window.setTimeout(function () { help.hidden = false; }, 1500);
  });

  function copied() { status.textContent = 'Link copied. Paste it into your browser.'; }
  function copyByHand() {
    var field = document.createElement('textarea');
    field.className = 'inapp-url';
    field.value = target;
    field.readOnly = true;
    field.rows = 2;
    status.parentNode.insertBefore(field, status);
    field.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (ok) { field.remove(); copied(); }
    else { status.textContent = 'Press and hold the link above to copy it.'; }
    copy.disabled = !ok;
  }
  copy.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(target).then(copied, copyByHand);
    } else {
      copyByHand();
    }
  });
}());

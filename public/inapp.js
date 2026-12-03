/*
 * Inside Instagram's built-in browser, asks the visitor to open the page in the phone's
 * browser. The card cannot be closed. Every visitor gets the same page and the same links.
 * Nothing is sent to any server.
 */
(function () {
  'use strict';

  var ua = navigator.userAgent || '';
  if (!/Instagram/i.test(ua)) return;
  var platform = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : '';
  if (!platform) return;

  // The hash is left out: "#" would break the Android intent syntax.
  var url = location.origin + location.pathname + location.search;
  var openHref = platform === 'android'
    ? 'intent://' + location.host + location.pathname + location.search +
      '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' +
      encodeURIComponent(url) + ';end'
    : 'instagram://extbrowser/?url=' + encodeURIComponent(url);

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  var overlay = make('div', 'inapp-overlay');
  var card = make('section', 'inapp-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'inapp-title');
  card.setAttribute('aria-describedby', 'inapp-text');
  card.tabIndex = -1;

  var title = make('h2', '', 'Open in your browser');
  title.id = 'inapp-title';
  var text = make('p', '', 'To continue, open this page in your phone’s browser.');
  text.id = 'inapp-text';
  var open = make('a', 'primary-button', 'Open in browser');
  open.id = 'inapp-open';
  open.href = openHref;
  var help = make('p', 'inapp-help',
    'Didn’t open? Tap the menu (⋯ or ⋮) at the top right and choose the option to open in your external browser.');
  help.hidden = true;
  var copy = make('button', 'secondary-button', 'Copy link');
  copy.type = 'button';
  copy.id = 'inapp-copy';
  var status = make('p', 'inapp-help');
  status.setAttribute('aria-live', 'polite');

  [title, text, open, help, copy, status].forEach(function (el) { card.appendChild(el); });
  overlay.appendChild(card);

  Array.prototype.forEach.call(document.body.children, function (el) { el.inert = true; });
  document.body.appendChild(overlay);
  card.focus({ preventScroll: true });

  function copied() { status.textContent = 'Link copied. Paste it into your browser.'; }
  function copyByHand() {
    var field = make('textarea', 'inapp-url');
    field.value = url;
    field.readOnly = true;
    field.rows = 2;
    card.insertBefore(field, status);
    field.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    if (ok) { field.remove(); copied(); }
    else { status.textContent = 'Press and hold the link above to copy it.'; }
    copy.disabled = !ok;
  }

  open.addEventListener('click', function () {
    window.setTimeout(function () { help.hidden = false; }, 1500);
  });
  copy.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(copied, copyByHand);
    } else {
      copyByHand();
    }
  });
}());

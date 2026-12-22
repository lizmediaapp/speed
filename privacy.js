// No ad loader and no consent record are shipped by this site. Only a configured
// Google CMP may present advertising choices. Local actions work independently.
(() => {
  const site = document.currentScript.dataset.site;
  const zh = document.documentElement.lang === 'zh-CN';
  const languageKey = site === 'tools' ? 'liztools.site.language' : 'lizmedia.' + site + '.language';
  const label = (en, cn) => zh ? cn : en;
  let dialog, status, revoke, listening = false;

  // API availability alone says nothing about the user's choice. Never infer
  // consent from location, the site's language or any of our preference keys.
  function listen() {
    if (listening || !dialog || typeof window.__tcfapi !== 'function' ||
        typeof window.googlefc?.showRevocationMessage !== 'function') return;
    listening = true;
    try {
      window.__tcfapi('addEventListener', 2, (data, ok) => {
        const applies = ok === true && data?.gdprApplies === true && data.cmpStatus === 'loaded' &&
          typeof window.googlefc?.showRevocationMessage === 'function';
        if (applies && !revoke) {
          revoke = action(label('Review or withdraw ad consent', '查看或撤回广告同意'), () => {
            try {
              window.googlefc.showRevocationMessage();
              dialog.close();
            } catch {
              status.textContent = label('The consent service is unavailable. Try again later.', '同意管理服务暂不可用，请稍后重试。');
            }
          });
          status.before(revoke);
        } else if (!applies && revoke) {
          revoke.remove();
          revoke = null;
        }
      });
    } catch { listening = false; }
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }
  function action(text, fn) {
    const button = element('button', text);
    button.type = 'button';
    button.addEventListener('click', fn);
    dialog.append(button);
    return button;
  }
  function clear(key, confirmation) {
    try {
      localStorage.removeItem(key);
      if (key === languageKey) document.dispatchEvent(new Event('lizmedia:language-reset'));
      status.textContent = confirmation;
    } catch {
      status.textContent = label('Storage is unavailable. Check site data in your browser.', '无法访问本地存储，请检查浏览器的网站数据设置。');
    }
  }

  function createDialog(href) {
    dialog = element('dialog');
    dialog.className = 'liz-privacy';
    dialog.setAttribute('aria-labelledby', 'liz-privacy-title');
    const title = element('h2', label('Privacy and cookie settings', '隐私与 Cookie 设置'));
    title.id = 'liz-privacy-title';
    dialog.append(title, element('p', label(
      'These controls apply to this site in this browser. Website ads are off. Installed apps have their own settings.',
      '以下设置只影响当前浏览器中的这个网站。网页广告已关闭，已安装的应用有独立设置。')));
    action(label('Reset saved language', '清除已保存的语言偏好'), () => {
      clear(languageKey, label('Language reset. The next visit to the homepage will follow your browser.', '已清除偏好。下次直接访问首页时将跟随浏览器语言。'));
    });
    if (site === 'music') action(label('Clear APK version cache', '清除 APK 版本缓存'), () => {
      clear('lizmedia_release_cache', label('Saved release details cleared.', '已清除保存的版本信息。'));
    });
    status = element('p');
    status.setAttribute('role', 'status');
    const policy = element('a', label('Read the website privacy notice', '阅读网站隐私政策'));
    policy.href = href;
    policy.addEventListener('click', () => dialog.close());
    dialog.append(status, policy);
    action(label('Close', '关闭'), () => dialog.close()).className = 'liz-close';
    document.body.append(dialog);
    // Use only an installed consent service. Never create a local CMP object.
    try {
      window.googlefc?.callbackQueue?.push({ CONSENT_API_READY: listen });
    } catch { /* Browser settings stay usable if the service is blocked. */ }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-privacy-choices]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || typeof window.HTMLDialogElement?.prototype.showModal !== 'function') return;
    if (!dialog) createDialog(link.href);
    listen();
    status.textContent = '';
    dialog.showModal();
    event.preventDefault();
  });
})();

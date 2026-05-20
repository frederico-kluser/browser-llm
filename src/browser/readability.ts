/**
 * JavaScript injected into every WebView to extract clean page text on demand.
 *
 * MVP note: this uses a lightweight heuristic (largest <article>/<main> or
 * document.body innerText, with script/style/nav stripped). Phase 3 will
 * replace this with Mozilla's Readability.js bundle for higher fidelity.
 *
 * Communication protocol:
 *   - Native sends:  window.__BLLM_extract()
 *   - Page replies:  window.ReactNativeWebView.postMessage(JSON.stringify({
 *       type: 'extract',
 *       payload: { url, title, textContent, byline?, excerpt? }
 *     }))
 */
export const READABILITY_INJECTION = `
(function () {
  if (window.__BLLM_installed) return;
  window.__BLLM_installed = true;

  function clean(node) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('script,style,noscript,template,iframe,svg,nav,footer,header,aside,form,button').forEach(function (el) {
      el.parentNode && el.parentNode.removeChild(el);
    });
    return clone;
  }

  function score(el) {
    var text = (el.innerText || '').trim();
    if (!text) return 0;
    var pCount = el.querySelectorAll('p').length;
    return text.length + pCount * 80;
  }

  function pickRoot() {
    var candidates = Array.prototype.slice.call(
      document.querySelectorAll('article, main, [role=main], #content, .content, .post, .article')
    );
    if (!candidates.length) candidates = [document.body];
    var best = candidates[0];
    var bestScore = score(best);
    for (var i = 1; i < candidates.length; i++) {
      var s = score(candidates[i]);
      if (s > bestScore) { best = candidates[i]; bestScore = s; }
    }
    return best || document.body;
  }

  function getByline() {
    var meta = document.querySelector('meta[name=author], meta[property=article:author]');
    if (meta && meta.content) return meta.content;
    var el = document.querySelector('[rel=author], .byline, .author');
    if (el && el.innerText) return el.innerText.trim();
    return undefined;
  }

  function getExcerpt() {
    var meta = document.querySelector('meta[name=description], meta[property=og:description]');
    if (meta && meta.content) return meta.content;
    return undefined;
  }

  window.__BLLM_extract = function () {
    try {
      var root = pickRoot();
      var cleaned = clean(root);
      var text = (cleaned.innerText || '').replace(/\\n{3,}/g, '\\n\\n').trim();
      var payload = {
        url: location.href,
        title: document.title || '',
        textContent: text,
        byline: getByline(),
        excerpt: getExcerpt(),
      };
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'extract', payload: payload })
      );
    } catch (e) {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(
        JSON.stringify({ type: 'extract_error', message: String(e && e.message || e) })
      );
    }
  };

  true;
})();
true;
`;

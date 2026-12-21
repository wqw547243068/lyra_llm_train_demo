// main.js — page behaviour: copy buttons, smooth scroll, language and theme toggles.

(function () {
    'use strict';

    const STORE_THEME = 'lyra-theme';
    const STORE_LANG = 'lyra-lang';

    function readStore(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function writeStore(key, val) {
        try { localStorage.setItem(key, val); } catch (e) {}
    }

    // ------------------------------------------------------------------
    // Language
    // ------------------------------------------------------------------
    // The Chinese copy is the source of truth: it lives inline in the HTML and
    // is cached here on first load, so switching back to Chinese is exact.

    const zhCache = new Map();   // element -> { text, html, title, aria }

    function cacheOriginal() {
        document.querySelectorAll('[data-i18n], [data-i18n-html], [data-i18n-title], [data-i18n-aria]')
            .forEach(el => {
                zhCache.set(el, {
                    text: el.getAttribute('data-i18n') ? el.textContent : null,
                    html: el.getAttribute('data-i18n-html') ? el.innerHTML : null,
                    title: el.getAttribute('data-i18n-title') ? (el.getAttribute('title') || '') : null,
                    aria: el.getAttribute('data-i18n-aria') ? (el.getAttribute('aria-label') || '') : null
                });
            });
    }

    const META = {
        zh: {
            title: 'Lyra-326M · 技术文档',
            description: 'Lyra-326M 技术文档：一个在单张 RTX 3060 Ti 上从零训练的 Transformer。',
            copy: '复制',
            copied: '已复制',
            langLabel: 'EN',
            langAria: '切换到英文'
        },
        en: {
            title: 'Lyra-326M · Technical Documentation',
            description: 'Technical documentation for Lyra-326M, a from-scratch Transformer trained on a single RTX 3060 Ti.',
            copy: 'Copy',
            copied: 'Copied!',
            langLabel: '中文',
            langAria: 'Switch to Chinese'
        }
    };

    let lang = 'zh';

    // A missing key must fall back to the inline Chinese copy. Note `dict[key]`
    // yields `null` (not `undefined`) when the dictionary itself is absent, so a
    // plain `!== undefined` check would blank the element.
    function lookup(dict, key) {
        return (dict && Object.prototype.hasOwnProperty.call(dict, key)) ? dict[key] : undefined;
    }

    function applyLang(next) {
        const meta = META[next];
        if (!meta) return;
        const dict = (next === 'en' && window.I18N && window.I18N.en) ? window.I18N.en : null;

        document.documentElement.lang = next === 'en' ? 'en' : 'zh-CN';

        zhCache.forEach((orig, el) => {
            const keyText = el.getAttribute('data-i18n');
            const keyHtml = el.getAttribute('data-i18n-html');

            if (keyText) {
                const val = lookup(dict, keyText);
                el.textContent = val !== undefined ? val : orig.text;
            }
            if (keyHtml) {
                const val = lookup(dict, keyHtml);
                el.innerHTML = val !== undefined ? val : orig.html;
            }
            const keyTitle = el.getAttribute('data-i18n-title');
            if (keyTitle) {
                const val = lookup(dict, keyTitle);
                el.setAttribute('title', val !== undefined ? val : orig.title);
            }
            const keyAria = el.getAttribute('data-i18n-aria');
            if (keyAria) {
                const val = lookup(dict, keyAria);
                el.setAttribute('aria-label', val !== undefined ? val : orig.aria);
            }
        });

        document.title = lookup(dict, 'doc.title') || meta.title;
        const desc = document.querySelector('meta[name="description"]');
        if (desc) desc.setAttribute('content', lookup(dict, 'doc.description') || meta.description);

        const langBtn = document.getElementById('langToggle');
        if (langBtn) {
            langBtn.textContent = meta.langLabel;
            langBtn.setAttribute('aria-label', meta.langAria);
            langBtn.setAttribute('title', meta.langAria);
        }

        lang = next;
        document.documentElement.dataset.lang = next;
        refreshCopyButtons();
    }

    // ------------------------------------------------------------------
    // Copy buttons (labels follow the active language)
    // ------------------------------------------------------------------
    function refreshCopyButtons() {
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.dataset.label = META[lang].copy;
            if (!btn.dataset.done) btn.textContent = META[lang].copy;
        });
    }

    function addCopyButtons() {
        document.querySelectorAll('pre').forEach(pre => {
            if (pre.querySelector('.copy-btn')) return;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'copy-btn';
            btn.dataset.label = META[lang].copy;
            btn.textContent = META[lang].copy;

            btn.addEventListener('click', () => {
                const code = pre.querySelector('code');
                const text = code ? code.innerText : pre.innerText;

                const done = () => {
                    btn.dataset.done = '1';
                    btn.textContent = META[lang].copied;
                    setTimeout(() => {
                        delete btn.dataset.done;
                        btn.textContent = META[lang].copy;
                    }, 2000);
                };

                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(done).catch(fallback);
                } else {
                    fallback();
                }

                function fallback() {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); done(); } catch (e) {}
                    document.body.removeChild(ta);
                }
            });

            pre.appendChild(btn);
        });
    }

    // ------------------------------------------------------------------
    // Theme
    // ------------------------------------------------------------------
    const THEMES = ['light', 'dark'];

    function applyTheme(next) {
        if (THEMES.indexOf(next) === -1) next = 'light';
        document.documentElement.dataset.theme = next;
        writeStore(STORE_THEME, next);

        const btn = document.getElementById('themeToggle');
        if (btn) {
            const label = next === 'light'
                ? (lang === 'en' ? 'Switch to dark theme' : '切换到深色主题')
                : (lang === 'en' ? 'Switch to light theme' : '切换到浅色主题');
            btn.setAttribute('aria-label', label);
            btn.setAttribute('title', label);
        }
    }

    // ------------------------------------------------------------------
    // Boot
    // ------------------------------------------------------------------
    document.addEventListener('DOMContentLoaded', () => {
        cacheOriginal();

        // Restore the language chosen on a previous visit; Chinese is the default.
        const storedLang = readStore(STORE_LANG);
        applyLang(storedLang === 'en' ? 'en' : 'zh');

        // The inline <script> in <head> already set the attribute; this keeps the
        // toggle icon/label in sync and defaults to light.
        applyTheme(readStore(STORE_THEME) === 'dark' ? 'dark' : 'light');

        addCopyButtons();
        refreshCopyButtons();

        const langBtn = document.getElementById('langToggle');
        if (langBtn) {
            langBtn.addEventListener('click', () => {
                const next = lang === 'zh' ? 'en' : 'zh';
                applyLang(next);
                writeStore(STORE_LANG, next);
                applyTheme(document.documentElement.dataset.theme || 'light'); // refresh label
            });
        }

        const themeBtn = document.getElementById('themeToggle');
        if (themeBtn) {
            themeBtn.addEventListener('click', () => {
                const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
                applyTheme(next);
            });
        }

        // Smooth scroll for in-page anchors.
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                const href = this.getAttribute('href');
                if (href === '#') return;
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });

        // Keep the copy labels in sync when the page is printed/exported.
        window.addEventListener('beforeprint', refreshCopyButtons);
    });
})();

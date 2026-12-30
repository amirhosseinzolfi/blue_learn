// ─── Rich Markdown renderer: responsive tables + lazy Mermaid diagrams ─────────

const MERMAID_SRC = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
let __mermaidPromise = null;

// Loads Mermaid only on first use (keeps initial page load light)
function loadMermaid() {
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (__mermaidPromise) return __mermaidPromise;
    __mermaidPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = MERMAID_SRC;
        s.async = true;
        s.onload = () => {
            window.mermaid.initialize({
                startOnLoad: false,
                securityLevel: 'strict',
                suppressErrorRendering: true,
                theme: 'base',
                fontFamily: 'Vazirmatn, Inter, system-ui, sans-serif',
                themeVariables: {
                    darkMode: true,
                    background: 'transparent',
                    fontSize: '14px',
                    primaryColor: '#2a2140',
                    primaryTextColor: '#f1f5f9',
                    primaryBorderColor: '#a855f7',
                    secondaryColor: '#1e293b',
                    tertiaryColor: '#1a1625',
                    lineColor: '#8b7aa8',
                    textColor: '#e2e8f0',
                    mainBkg: '#2a2140',
                    nodeBorder: '#a855f7',
                    clusterBkg: 'rgba(168,85,247,0.06)',
                    clusterBorder: 'rgba(168,85,247,0.3)',
                    edgeLabelBackground: '#1a1625',
                    titleColor: '#f8fafc',
                    actorBkg: '#2a2140',
                    actorBorder: '#a855f7',
                    actorTextColor: '#f1f5f9',
                    signalColor: '#c4b5fd',
                    signalTextColor: '#e2e8f0',
                    noteBkgColor: '#312e81',
                    noteTextColor: '#e0e7ff',
                    noteBorderColor: '#6366f1',
                    pie1: '#a855f7', pie2: '#6366f1', pie3: '#06b6d4', pie4: '#10b981',
                    pie5: '#f59e0b', pie6: '#ec4899', pie7: '#8b5cf6', pie8: '#14b8a6',
                    pieStrokeColor: '#110f17',
                    pieOuterStrokeColor: 'transparent',
                    pieTitleTextColor: '#f8fafc',
                    pieSectionTextColor: '#ffffff',
                    pieLegendTextColor: '#cbd5e1',
                },
                flowchart: { useMaxWidth: false, htmlLabels: true, curve: 'basis', padding: 12 },
                sequence: { useMaxWidth: false },
                timeline: { useMaxWidth: false },
                mindmap: { useMaxWidth: false },
            });
            resolve(window.mermaid);
        };
        s.onerror = () => { __mermaidPromise = null; reject(new Error('mermaid load failed')); };
        document.head.appendChild(s);
    });
    return __mermaidPromise;
}

// Wrap every table in a horizontal scroll container (mobile friendly)
function enhanceMarkdownHtml(html) {
    return html
        .replace(/<table>/g, '<div class="md-table-wrap"><table>')
        .replace(/<\/table>/g, '</table></div>');
}

let __mermaidSeq = 0;

function MarkdownContent({ content = '', className = '' }) {
    const ref = React.useRef(null);
    const html = React.useMemo(() => enhanceMarkdownHtml(marked.parse(content || '')), [content]);

    React.useEffect(() => {
        const root = ref.current;
        if (!root) return;
        const blocks = Array.from(root.querySelectorAll('pre > code.language-mermaid'));
        if (!blocks.length) return;
        let cancelled = false;

        // Replace raw code with a placeholder immediately (no ugly code flash)
        const jobs = blocks.map(code => {
            const pre = code.parentElement;
            const src = code.textContent.trim();
            const box = document.createElement('div');
            box.className = 'md-mermaid is-loading';
            box.setAttribute('dir', 'ltr');
            pre.replaceWith(box);
            return { box, pre, src };
        });

        loadMermaid().then(async mermaid => {
            for (const { box, pre, src } of jobs) {
                if (cancelled) return;
                try {
                    const ok = await mermaid.parse(src, { suppressErrors: true });
                    if (!ok) throw new Error('invalid');
                    const { svg } = await mermaid.render(`md-mmd-${++__mermaidSeq}`, src);
                    if (cancelled) return;
                    box.innerHTML = svg;
                    const el = box.querySelector('svg');
                    if (el) {
                        const vb = (el.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
                        const w = vb[2] || el.getBoundingClientRect().width || 600;
                        el.removeAttribute('width');
                        el.removeAttribute('height');
                        el.style.maxWidth = '';
                        el.style.setProperty('--mmd-w', `${Math.round(w)}px`);
                        el.style.setProperty('--mmd-mw', `${Math.round(Math.min(w, 720))}px`);
                    }
                    box.classList.remove('is-loading');
                } catch (e) {
                    // Fallback: show the original source as a normal code block
                    if (!cancelled && box.isConnected) box.replaceWith(pre);
                }
            }
        }).catch(() => {
            jobs.forEach(({ box, pre }) => { if (box.isConnected) box.replaceWith(pre); });
        });

        return () => { cancelled = true; };
    }, [html]);

    return <div ref={ref} className={`md-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

window.MarkdownContent = MarkdownContent;

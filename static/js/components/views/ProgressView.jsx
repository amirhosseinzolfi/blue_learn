const {
    BarChart, Clock, CheckCircle, Trophy, Zap, Bot,
    BookOpen, User, Sparkles, RefreshCw, Loader2,
    Play, ChevronLeft, X, MoreVertical, Settings, Target,
    Maximize, Minimize, Search
} = window.Icons;

const Chart = window.ReactApexChart;
const { useState, useEffect, useCallback, useRef } = window.React;

// ── Mastery palette (Obsidian-style: luminous dots + soft radial glow) ───────
function masteryTheme(score) {
    if (score >= 0.7) {
        return {
            name: 'تسلط بالا',
            main: '#34d399',
            ring: '#6ee7b7',
            glow: 'rgba(52,211,153,0.55)',
            halo: 'rgba(16,185,129,0.22)',
            soft: 'rgba(52,211,153,0.14)',
            edgeActive: 'rgba(110,231,183,0.88)',
            grad: 'linear-gradient(90deg, #10b981, #34d399)',
        };
    }
    if (score >= 0.3) {
        return {
            name: 'در حال یادگیری',
            main: '#60a5fa',
            ring: '#93c5fd',
            glow: 'rgba(96,165,250,0.55)',
            halo: 'rgba(59,130,246,0.22)',
            soft: 'rgba(96,165,250,0.14)',
            edgeActive: 'rgba(147,197,253,0.88)',
            grad: 'linear-gradient(90deg, #3b82f6, #38bdf8)',
        };
    }
    return {
        name: 'مقدماتی',
        main: '#c084fc',
        ring: '#e9d5ff',
        glow: 'rgba(192,132,252,0.55)',
        halo: 'rgba(168,85,247,0.22)',
        soft: 'rgba(192,132,252,0.14)',
        edgeActive: 'rgba(216,180,254,0.88)',
        grad: 'linear-gradient(90deg, #a855f7, #c084fc)',
    };
}

// ── Ultra-Modern Glassmorphic Hover Card for Graph Nodes ─────────────────────
function GraphNodeTooltip({ info, boxSize }) {
    if (!info) return null;
    const { node, x, y, prereqCount = 0, nextCount = 0, connections = 0 } = info;
    const t = masteryTheme(node.mastery_score);
    const pct = Math.round((node.mastery_score || 0) * 100);
    const W = 264;
    const left = Math.min(Math.max(10, x - W / 2), Math.max(10, boxSize.w - W - 10));
    const placeBelow = y < 195;
    const top = placeBelow ? y + 24 : y - 16;

    const diff = node.difficulty_level || 'مقدماتی';
    const diffStyle = diff === 'پیشرفته'
        ? 'bg-rose-500/15 text-rose-300'
        : diff === 'متوسط'
            ? 'bg-indigo-500/15 text-indigo-300'
            : 'bg-sky-500/15 text-sky-300';

    return (
        <div
            className="absolute z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150"
            style={{ left, top, width: W, transform: placeBelow ? 'none' : 'translateY(-100%)', direction: 'rtl' }}
        >
            <div className="relative rounded-2xl bg-[#0b0b15]/95 backdrop-blur-2xl p-3.5 shadow-[0_22px_55px_rgba(0,0,0,0.78)] ring-1 ring-white/[0.09] overflow-hidden">
                {/* Top glowing accent strip */}
                <div className="absolute top-0 inset-x-0 h-[2px]" style={{ background: t.grad }} />

                {/* Header: Title + Mastery Badge */}
                <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-white/[0.05] text-slate-300 truncate max-w-[130px]">
                                {node.category || 'عمومی'}
                            </span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${diffStyle}`}>
                                {diff}
                            </span>
                        </div>
                        <p className="text-[13px] font-extrabold text-white leading-snug">{node.concept}</p>
                    </div>
                    <div
                        className="shrink-0 px-2.5 py-1 rounded-xl text-[13px] font-black tabular-nums flex flex-col items-center leading-none"
                        style={{ color: t.main, background: t.soft }}
                    >
                        <span>{pct}%</span>
                        <span className="text-[8px] font-semibold opacity-80 mt-0.5">تسلط</span>
                    </div>
                </div>

                {/* Slim Glowing Progress Bar */}
                <div className="mt-2.5 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.max(4, pct)}%`, background: t.grad, boxShadow: `0 0 10px ${t.glow}` }}
                    />
                </div>

                {/* Status & Connections Strip */}
                <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: t.main, boxShadow: `0 0 6px ${t.main}` }} />
                        {t.name}
                    </span>
                    <span className="text-slate-400">
                        {prereqCount > 0 || nextCount > 0
                            ? `${prereqCount} پیش‌نیاز · ${nextCount} وابسته`
                            : `${connections} پیوند مرتبط`}
                    </span>
                </div>

                {/* Key Terms Micro-Pills */}
                {node.key_terms && node.key_terms.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/[0.05] flex flex-wrap gap-1">
                        {node.key_terms.slice(0, 3).map((k, i) => (
                            <span key={i} className="text-[9.5px] px-2 py-0.5 rounded-md bg-white/[0.04] text-slate-300">
                                {k}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Obsidian-Style Interactive Knowledge Graph ───────────────────────────────
function ConstellationGraph({ nodes, onNodeSelect, selectedNode, fullscreen = false, onToggleFullscreen = null }) {
    const wrapRef = useRef(null);
    const containerRef = useRef(null);
    const networkRef = useRef(null);
    const dataRef = useRef(null);
    const dragTimerRef = useRef(null);
    const activeFocusRef = useRef(null);
    const baseRef = useRef({ nodeStyle: {}, edgeStyle: {}, neighbors: {}, degree: {}, prereqCount: {}, nextCount: {} });
    const onSelectRef = useRef(onNodeSelect);
    onSelectRef.current = onNodeSelect;
    const [hoverInfo, setHoverInfo] = useState(null);
    const [boxSize, setBoxSize] = useState({ w: 640, h: 420 });

    // Obsidian Local-Focus: illuminate focused node + direct constellation & crisp lines, dim background
    const applyFocus = useCallback((focusId) => {
        activeFocusRef.current = focusId || null;
        const d = dataRef.current;
        if (!d) return;
        const { nodeStyle, edgeStyle, neighbors } = baseRef.current;
        const near = focusId ? new Set([focusId, ...(neighbors[focusId] || [])]) : null;
        const focusTheme = focusId && nodeStyle[focusId] ? nodeStyle[focusId] : null;

        d.nodes.update(Object.keys(nodeStyle).map(id => {
            const s = nodeStyle[id];
            const isCenter = id === focusId;
            const dim = near && !near.has(id);
            return {
                id,
                color: dim
                    ? { background: 'rgba(100,116,139,0.14)', border: 'rgba(100,116,139,0.20)' }
                    : {
                        background: s.main,
                        border: isCenter ? '#ffffff' : s.ring,
                        highlight: { background: s.main, border: '#ffffff' },
                        hover: { background: s.main, border: '#ffffff' }
                    },
                borderWidth: isCenter ? 2.5 : 1.2,
                shadow: dim
                    ? { enabled: false }
                    : { enabled: true, color: s.glow, size: isCenter ? 26 : 13, x: 0, y: 0 },
                font: {
                    color: dim ? 'rgba(148,163,184,0.18)' : (isCenter ? '#ffffff' : 'rgba(226,232,240,0.88)'),
                    size: isCenter ? s.fontSize + 1 : s.fontSize,
                    face: 'Vazirmatn, Inter, sans-serif',
                    strokeWidth: 3.5,
                    strokeColor: '#07070f'
                }
            };
        }));

        d.edges.update(Object.keys(edgeStyle).map(id => {
            const e = edgeStyle[id];
            const direct = focusId && (e.from === focusId || e.to === focusId);
            const activeColor = focusTheme ? focusTheme.edgeActive : e.accent;
            const color = !focusId ? e.base : (direct ? activeColor : 'rgba(255,255,255,0.02)');
            return {
                id,
                color: { color, highlight: activeColor, hover: activeColor },
                width: direct ? (e.kind === 'prereq' ? 2.1 : 1.45) : e.width,
                dashes: e.dashes || false,
            };
        }));
    }, []);

    useEffect(() => {
        if (!containerRef.current || !nodes || nodes.length === 0) return;

        const nodeStyle = {}, edgeStyle = {}, neighbors = {}, degree = {}, prereqCount = {}, nextCount = {};
        const visNodes = [], visEdges = [];
        const concepts = new Set(nodes.map(n => n.concept));
        const addNeighbor = (a, b) => {
            (neighbors[a] = neighbors[a] || new Set()).add(b);
            (neighbors[b] = neighbors[b] || new Set()).add(a);
            degree[a] = (degree[a] || 0) + 1;
            degree[b] = (degree[b] || 0) + 1;
        };

        // 1) Primary Prerequisite Edges — taut, luminous Obsidian lines with subtle micro-arrow
        nodes.forEach(n => {
            (n.prerequisites || []).forEach(pre => {
                if (!concepts.has(pre) || pre === n.concept) return;
                const id = `p:${pre}->${n.concept}`;
                if (edgeStyle[id]) return;
                edgeStyle[id] = {
                    from: pre,
                    to: n.concept,
                    kind: 'prereq',
                    base: 'rgba(167,139,250,0.34)',
                    accent: '#ddd6fe',
                    width: 1.15,
                    arrows: { to: { enabled: true, scaleFactor: 0.28, type: 'arrow' } },
                    dashes: false,
                };
                prereqCount[n.concept] = (prereqCount[n.concept] || 0) + 1;
                nextCount[pre] = (nextCount[pre] || 0) + 1;
                addNeighbor(pre, n.concept);
            });
        });

        // 2) Subtle Obsidian Constellation Threads (same-category hub links so clusters form organic constellations)
        const byCat = {};
        nodes.forEach(n => {
            const cat = n.category || '-';
            (byCat[cat] = byCat[cat] || []).push(n);
        });
        Object.values(byCat).forEach(list => {
            if (list.length < 2) return;
            // Sort by mastery descending so the strongest concept in a category acts as a natural hub
            const sorted = [...list].sort((a, b) => (b.mastery_score || 0) - (a.mastery_score || 0));
            const hub = sorted[0].concept;
            for (let i = 1; i < sorted.length; i++) {
                const target = sorted[i].concept;
                if (edgeStyle[`p:${hub}->${target}`] || edgeStyle[`p:${target}->${hub}`]) continue;
                const id = `c:${hub}~${target}`;
                edgeStyle[id] = {
                    from: hub,
                    to: target,
                    kind: 'cluster',
                    base: 'rgba(148,163,184,0.13)',
                    accent: 'rgba(203,213,225,0.75)',
                    width: 0.75,
                    arrows: { to: { enabled: false } },
                    dashes: false,
                };
                addNeighbor(hub, target);
            }
        });

        nodes.forEach(n => {
            const t = masteryTheme(n.mastery_score);
            const deg = degree[n.concept] || 0;
            const baseSize = fullscreen ? 7.5 : 6.5;
            const size = baseSize + (n.mastery_score || 0) * 9.5 + Math.min(deg, 7) * 1.25;
            const fontSize = fullscreen ? 12 : 11;
            nodeStyle[n.concept] = {
                main: t.main,
                ring: t.ring,
                glow: t.glow,
                halo: t.halo,
                edgeActive: t.edgeActive,
                fontSize,
                size,
                score: n.mastery_score || 0,
            };
            visNodes.push({
                id: n.concept,
                label: n.concept,
                shape: 'dot',
                size,
                color: {
                    background: t.main,
                    border: t.ring,
                    highlight: { background: t.main, border: '#ffffff' },
                    hover: { background: t.main, border: '#ffffff' }
                },
                shadow: { enabled: true, color: t.glow, size: 14, x: 0, y: 0 },
                borderWidth: 1.2,
                borderWidthSelected: 2.5,
                font: {
                    color: 'rgba(226,232,240,0.88)',
                    size: fontSize,
                    face: 'Vazirmatn, Inter, sans-serif',
                    strokeWidth: 3.5,
                    strokeColor: '#07070f',
                    vadjust: 2
                }
            });
        });

        Object.entries(edgeStyle).forEach(([id, e]) => {
            visEdges.push({
                id,
                from: e.from,
                to: e.to,
                width: e.width,
                dashes: e.dashes,
                color: { color: e.base, highlight: e.accent, hover: e.accent },
                // Taut, nearly-straight Obsidian-style lines
                smooth: { enabled: true, type: 'continuous', roundness: 0.05 },
                selectionWidth: 1.6,
                hoverWidth: 0.7,
                arrows: e.arrows
            });
        });

        baseRef.current = {
            nodeStyle,
            edgeStyle,
            neighbors: Object.fromEntries(Object.entries(neighbors).map(([k, v]) => [k, [...v]])),
            degree,
            prereqCount,
            nextCount,
        };
        const visNodesSet = new window.vis.DataSet(visNodes);
        const visEdgesSet = new window.vis.DataSet(visEdges);
        dataRef.current = { nodes: visNodesSet, edges: visEdgesSet };

        const network = new window.vis.Network(containerRef.current, { nodes: visNodesSet, edges: visEdgesSet }, {
            nodes: {
                scaling: { label: { enabled: true, min: 9, max: 17, drawThreshold: fullscreen ? 3 : 6, maxVisible: 24 } }
            },
            edges: { selectionWidth: 1.5, hoverWidth: 0.7 },
            physics: {
                solver: 'forceAtlas2Based',
                forceAtlas2Based: {
                    gravitationalConstant: fullscreen ? -52 : -42,
                    centralGravity: 0.011,
                    springLength: fullscreen ? 120 : 98,
                    springConstant: 0.055,
                    damping: 0.65,
                    avoidOverlap: 0.75
                },
                stabilization: { enabled: true, iterations: 180, fit: true }
            },
            interaction: {
                hover: true,
                hoverConnectedEdges: false,
                zoomView: true,
                dragView: true,
                dragNodes: true,
                tooltipDelay: 999999,
                zoomSpeed: 0.75
            }
        });
        networkRef.current = network;

        // Custom 2D canvas soft radial halos behind nodes (Obsidian ambient starlight effect)
        network.on('beforeDrawing', (ctx) => {
            const focusId = activeFocusRef.current;
            const near = focusId ? new Set([focusId, ...(baseRef.current.neighbors[focusId] || [])]) : null;
            const positions = network.getPositions();
            Object.keys(positions).forEach((id) => {
                const st = baseRef.current.nodeStyle[id];
                if (!st) return;
                if (near && !near.has(id)) return;
                const pos = positions[id];
                const isFocused = id === focusId;
                if (!isFocused && st.score < 0.35) return;
                const outerR = st.size * (isFocused ? 3.4 : 2.3);
                const grad = ctx.createRadialGradient(pos.x, pos.y, st.size * 0.3, pos.x, pos.y, outerR);
                grad.addColorStop(0, isFocused ? st.glow : st.halo);
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.beginPath();
                ctx.fillStyle = grad;
                ctx.arc(pos.x, pos.y, outerR, 0, Math.PI * 2);
                ctx.fill();
            });
        });

        network.once('stabilizationIterationsDone', () => {
            network.setOptions({ physics: { enabled: false } });
        });

        const showHover = (id) => {
            const node = nodes.find(n => n.concept === id);
            if (!node) return;
            const p = network.canvasToDOM(network.getPosition(id));
            const r = (visNodesSet.get(id)?.size || 8) * network.getScale();
            setHoverInfo({
                node,
                x: p.x,
                y: p.y - r,
                connections: (baseRef.current.neighbors[id] || []).length,
                prereqCount: baseRef.current.prereqCount[id] || 0,
                nextCount: baseRef.current.nextCount[id] || 0,
            });
            if (!network.getSelectedNodes().length) applyFocus(id);
            if (containerRef.current) containerRef.current.style.cursor = 'pointer';
        };

        network.on('hoverNode', e => showHover(e.node));
        network.on('blurNode', () => {
            setHoverInfo(null);
            const sel = network.getSelectedNodes()[0];
            applyFocus(sel || null);
            if (containerRef.current) containerRef.current.style.cursor = 'default';
        });
        // Tactile Obsidian spring feel when dragging a node, then smooth freeze
        network.on('dragStart', (params) => {
            setHoverInfo(null);
            if (params.nodes && params.nodes.length > 0) {
                if (dragTimerRef.current) clearTimeout(dragTimerRef.current);
                network.setOptions({ physics: { enabled: true } });
            }
        });
        network.on('dragEnd', (params) => {
            if (params.nodes && params.nodes.length > 0) {
                if (dragTimerRef.current) clearTimeout(dragTimerRef.current);
                dragTimerRef.current = setTimeout(() => {
                    if (networkRef.current) networkRef.current.setOptions({ physics: { enabled: false } });
                }, 900);
            }
        });
        network.on('zoom', () => setHoverInfo(null));
        network.on('selectNode', p => {
            const node = nodes.find(n => n.concept === p.nodes[0]);
            if (node) {
                setHoverInfo(null);
                onSelectRef.current(node);
                applyFocus(node.concept);
            }
        });
        network.on('deselectNode', () => {
            onSelectRef.current(null);
            applyFocus(null);
        });

        const ro = new ResizeObserver(() => {
            if (!wrapRef.current) return;
            const r = wrapRef.current.getBoundingClientRect();
            setBoxSize({ w: r.width, h: r.height });
            if (networkRef.current) networkRef.current.redraw();
        });
        if (wrapRef.current) ro.observe(wrapRef.current);

        return () => {
            ro.disconnect();
            if (dragTimerRef.current) clearTimeout(dragTimerRef.current);
            if (networkRef.current) { networkRef.current.destroy(); networkRef.current = null; }
        };
    }, [nodes, fullscreen]);

    // Sync external node selection (from sidebar list or prerequisite chips)
    useEffect(() => {
        const net = networkRef.current;
        if (!net) return;
        try {
            if (selectedNode && baseRef.current.nodeStyle[selectedNode.concept]) {
                net.selectNodes([selectedNode.concept]);
                net.focus(selectedNode.concept, { scale: fullscreen ? 1.3 : 1.12, animation: { duration: 650, easingFunction: 'easeInOutQuad' } });
                applyFocus(selectedNode.concept);
            } else {
                net.unselectAll();
                applyFocus(null);
            }
        } catch (err) { /* ignore transient mount race */ }
    }, [selectedNode]);

    const fit = () => networkRef.current && networkRef.current.fit({ animation: { duration: 550, easingFunction: 'easeInOutQuad' } });
    const zoom = (f) => {
        const n = networkRef.current;
        if (n) n.moveTo({ scale: n.getScale() * f, animation: { duration: 220, easingFunction: 'easeInOutQuad' } });
    };

    return (
        <div ref={wrapRef} className={`w-full h-full ${fullscreen ? '' : 'min-h-[380px] md:min-h-[450px] rounded-[1.75rem]'} bg-[#07070f] relative overflow-hidden ${fullscreen ? '' : 'ring-1 ring-white/[0.06]'}`}>
            {/* Deep space Obsidian radial atmosphere + subtle dot matrix */}
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 25% 20%, rgba(139,92,246,0.11), transparent 55%), radial-gradient(ellipse at 78% 82%, rgba(16,185,129,0.08), transparent 55%)' }} />
            <div className="absolute inset-0 pointer-events-none opacity-55" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

            <div ref={containerRef} className="w-full h-full absolute inset-0 z-10" style={{ direction: 'ltr' }} />

            <GraphNodeTooltip info={hoverInfo} boxSize={boxSize} />

            {/* Minimal Mastery Legend (Bottom-Left) */}
            <div className="absolute bottom-3.5 left-3.5 z-20 flex items-center gap-3 bg-[#0e0e1a]/75 backdrop-blur-xl rounded-xl px-3 py-1.5 ring-1 ring-white/[0.07] pointer-events-none">
                {[['#c084fc', 'مقدماتی'], ['#60a5fa', 'در حال یادگیری'], ['#34d399', 'تسلط بالا']].map(([c, l]) => (
                    <span key={l} className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-300">
                        <span className="w-2 h-2 rounded-full" style={{ background: c, boxShadow: `0 0 7px ${c}` }} />
                        {l}
                    </span>
                ))}
            </div>
        </div>
    );
}

// ── Reusable Node Inspector Card (used in both inline sidebar & fullscreen drawer) ──
function GraphNodeInspector({ selectedNode, allNodes, onSelectNode, onClose, onStartCourse = null }) {
    if (!selectedNode) return null;
    const t = masteryTheme(selectedNode.mastery_score);
    const pct = Math.round((selectedNode.mastery_score || 0) * 100);
    const diff = selectedNode.difficulty_level || 'مقدماتی';
    const diffClass = diff === 'پیشرفته'
        ? 'bg-rose-500/15 text-rose-300'
        : diff === 'متوسط'
            ? 'bg-indigo-500/15 text-indigo-300'
            : 'bg-sky-500/15 text-sky-300';

    // Find dependent next-step concepts that list this node as a prerequisite
    const dependentNodes = (allNodes || []).filter(n =>
        Array.isArray(n.prerequisites) && n.prerequisites.includes(selectedNode.concept)
    );

    return (
        <div className="flex flex-col h-full justify-between gap-4">
            <div className="space-y-4 overflow-y-auto custom-scrollbar pr-1">
                {/* Header */}
                <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-300">
                                {selectedNode.category}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${diffClass}`}>
                                {diff}
                            </span>
                        </div>
                        <h4 className="text-base font-extrabold text-white mt-2 leading-snug">
                            {selectedNode.concept}
                        </h4>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-7 h-7 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-slate-400 hover:text-white transition-colors shrink-0"
                        title="بستن جزئیات"
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Mastery Progress */}
                <div className="bg-white/[0.03] p-3.5 rounded-2xl space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-[11px] text-slate-400 font-semibold">سطح تسلط مفهومی</span>
                        <span className="text-xs font-black" style={{ color: t.main }}>{pct}% · {t.name}</span>
                    </div>
                    <div className="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
                        <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${Math.max(4, pct)}%`, background: t.grad, boxShadow: `0 0 10px ${t.glow}` }}
                        />
                    </div>
                </div>

                {/* Key Terms */}
                {selectedNode.key_terms && selectedNode.key_terms.length > 0 && (
                    <div className="space-y-1.5">
                        <span className="text-[10.5px] text-slate-400 font-bold block">اصطلاحات و مباحث کلیدی</span>
                        <div className="flex flex-wrap gap-1.5">
                            {selectedNode.key_terms.map((term, tIdx) => (
                                <span key={tIdx} className="text-[10.5px] font-medium bg-white/[0.04] text-slate-200 px-2.5 py-1 rounded-lg">
                                    {term}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Direct Prerequisites */}
                <div className="space-y-1.5">
                    <span className="text-[10.5px] text-slate-400 font-bold block">پیش‌نیازهای مستقیم</span>
                    {selectedNode.prerequisites && selectedNode.prerequisites.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {selectedNode.prerequisites.map((prereq, pIdx) => {
                                const prereqNode = (allNodes || []).find(n => n.concept === prereq);
                                return (
                                    <button
                                        key={pIdx}
                                        type="button"
                                        onClick={() => prereqNode && onSelectNode(prereqNode)}
                                        disabled={!prereqNode}
                                        className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all flex items-center gap-1 disabled:opacity-50"
                                    >
                                        <span>{prereq}</span>
                                        {prereqNode && <ChevronLeft size={10} />}
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-[11px] text-slate-500">مفهوم پایه‌ای (بدون پیش‌نیاز ثبت‌شده)</p>
                    )}
                </div>

                {/* Dependent / Unlocked Next Concepts */}
                {dependentNodes.length > 0 && (
                    <div className="space-y-1.5">
                        <span className="text-[10.5px] text-slate-400 font-bold block">مفاهیم وابسته بعدی</span>
                        <div className="flex flex-wrap gap-1.5">
                            {dependentNodes.map((dep, dIdx) => (
                                <button
                                    key={dIdx}
                                    type="button"
                                    onClick={() => onSelectNode(dep)}
                                    className="bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all flex items-center gap-1"
                                >
                                    <span>{dep.concept}</span>
                                    <ChevronLeft size={10} />
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Action / Coach Advice */}
            <div className="pt-3 border-t border-white/[0.05] space-y-2.5">
                <p className="text-[10.5px] text-slate-400 leading-relaxed">
                    {selectedNode.mastery_score < 0.5
                        ? `برای ارتقای تسلط در «${selectedNode.concept}»، تمرین عملی و مرور جلسات مرتبط پیشنهاد می‌شود.`
                        : `تسلط شما بر «${selectedNode.concept}» مناسب است؛ می‌توانید سراغ مفاهیم پیشرفته مرتبط بروید.`}
                </p>
                {onStartCourse && (
                    <button
                        type="button"
                        onClick={() => onStartCourse(
                            `می‌خواهم یک دوره جامع و کاربردی برای تسلط عمیق بر «${selectedNode.concept}» (${selectedNode.category || ''}) یاد بگیرم.`,
                            selectedNode.mastery_score >= 0.65 ? 'expert' : 'intermediate'
                        )}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all"
                    >
                        <Sparkles size={12} />
                        <span>ساخت دوره تخصصی در این مبحث</span>
                    </button>
                )}
            </div>
        </div>
    );
}

// ── Full-Screen Obsidian Knowledge Graph Modal ───────────────────────────────
function KnowledgeGraphFullscreenModal({ nodes, selectedNode, setSelectedNode, onClose, onStartCourse }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const categories = Array.from(new Set((nodes || []).map(n => n.category).filter(Boolean)));

    const visibleNodes = (nodes || []).filter(n => {
        if (activeCategory !== 'all' && n.category !== activeCategory) return false;
        return true;
    });

    const searchMatches = searchQuery.trim()
        ? visibleNodes.filter(n =>
            n.concept.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (n.category || '').toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 8)
        : [];

    return (
        <div className="fixed inset-0 z-[99990] bg-[#07070f] flex flex-col overflow-hidden animate-in fade-in duration-200" dir="rtl">
            {/* Floating Minimal Top Bar */}
            <header className="absolute top-4 inset-x-4 z-30 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
                {/* Brand & Stats */}
                <div className="pointer-events-auto flex items-center gap-3 bg-[#0e0e1a]/85 backdrop-blur-2xl px-4 py-2.5 rounded-2xl ring-1 ring-white/[0.08] shadow-2xl">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                        <BookOpen size={16} />
                    </div>
                    <div>
                        <h2 className="text-sm font-extrabold text-white leading-tight">نقشه کهکشانی دانش</h2>
                        <p className="text-[10.5px] text-slate-400">{visibleNodes.length} مفهوم · نمای تعاملی کامل</p>
                    </div>
                </div>

                {/* Search + Category Filter + Close */}
                <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
                    {/* Quick Node Search Jump */}
                    <div className="relative">
                        <div className="flex items-center bg-[#0e0e1a]/85 backdrop-blur-2xl rounded-2xl ring-1 ring-white/[0.08] px-3 py-2 w-52 sm:w-64 shadow-xl">
                            <Search size={14} className="text-slate-400 ml-2 shrink-0" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="جستجو و پرش به مفهوم..."
                                className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                            />
                            {searchQuery && (
                                <button type="button" onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-white">
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                        {searchMatches.length > 0 && (
                            <div className="absolute top-full mt-2 right-0 w-full bg-[#111120]/95 backdrop-blur-2xl rounded-2xl ring-1 ring-white/[0.09] shadow-2xl overflow-hidden z-50 p-1">
                                {searchMatches.map((m, idx) => {
                                    const mt = masteryTheme(m.mastery_score);
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => { setSelectedNode(m); setSearchQuery(''); }}
                                            className="w-full text-right px-3 py-2 rounded-xl hover:bg-white/[0.06] flex items-center justify-between gap-2 text-xs transition-colors"
                                        >
                                            <span className="text-slate-200 font-semibold truncate">{m.concept}</span>
                                            <span className="text-[10px] font-black shrink-0" style={{ color: mt.main }}>
                                                {Math.round((m.mastery_score || 0) * 100)}%
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Category Filter Dropdown (compact) */}
                    {categories.length > 1 && (
                        <select
                            value={activeCategory}
                            onChange={e => { setActiveCategory(e.target.value); setSelectedNode(null); }}
                            className="bg-[#0e0e1a]/85 backdrop-blur-2xl text-xs font-semibold text-slate-200 rounded-2xl ring-1 ring-white/[0.08] px-3 py-2.5 focus:outline-none shadow-xl"
                        >
                            <option value="all" className="bg-[#0e0e1a]">همه دسته‌ها ({nodes.length})</option>
                            {categories.map(cat => (
                                <option key={cat} value={cat} className="bg-[#0e0e1a]">{cat}</option>
                            ))}
                        </select>
                    )}

                    {selectedNode && (
                        <button
                            type="button"
                            onClick={() => setSelectedNode(null)}
                            className="bg-[#0e0e1a]/85 backdrop-blur-2xl hover:bg-white/[0.08] text-slate-200 px-3 py-2.5 rounded-2xl ring-1 ring-white/[0.08] text-xs font-bold flex items-center gap-1.5 transition-all shadow-xl"
                        >
                            <RefreshCw size={12} />
                            <span>ریست تمرکز</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        title="بستن نمای تمام‌صفحه (Esc)"
                        className="w-10 h-10 rounded-2xl bg-[#0e0e1a]/85 backdrop-blur-2xl hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 ring-1 ring-white/[0.08] flex items-center justify-center transition-all shadow-xl"
                    >
                        <X size={18} />
                    </button>
                </div>
            </header>

            {/* Full-Bleed Interactive Graph Canvas */}
            <div className="flex-1 w-full h-full relative">
                <ConstellationGraph
                    nodes={visibleNodes}
                    onNodeSelect={setSelectedNode}
                    selectedNode={selectedNode}
                    fullscreen={true}
                    onToggleFullscreen={onClose}
                />

                {/* Floating Glass Inspector Drawer on Right when a node is selected */}
                {selectedNode && (
                    <aside className="absolute top-20 bottom-5 right-4 z-30 w-[300px] sm:w-[330px] max-h-[calc(100vh-6.5rem)] rounded-3xl bg-[#0d0d18]/92 backdrop-blur-2xl ring-1 ring-white/[0.09] shadow-[0_25px_70px_rgba(0,0,0,0.85)] p-5 overflow-hidden animate-in slide-in-from-right-4 duration-200">
                        <GraphNodeInspector
                            selectedNode={selectedNode}
                            allNodes={nodes}
                            onSelectNode={setSelectedNode}
                            onClose={() => setSelectedNode(null)}
                            onStartCourse={(prompt, lvl) => {
                                onClose();
                                if (onStartCourse) onStartCourse(prompt, lvl);
                            }}
                        />
                    </aside>
                )}
            </div>
        </div>
    );
}

const ALL_WIDGETS = [
    { id: 'chart', label: 'تحلیل فعالیت روزانه', defaultCol: 'main' },
    { id: 'insights', label: 'تحلیل هوشمند دانش (بینش‌ها)', defaultCol: 'main' },
    { id: 'knowledge_nodes', label: 'نقشه کهکشانی مفاهیم و ارتباطات', defaultCol: 'main' },
    { id: 'learning_style', label: 'سبک یادگیری شخصی', defaultCol: 'main' },
    { id: 'quizzes', label: 'نتایج آزمون‌های جلسات', defaultCol: 'side' },
    { id: 'exercises', label: 'نتایج تمرین‌های سازمانی و نمره‌دهی AI', defaultCol: 'side' },
    { id: 'cognitive', label: 'پروفایل شناختی و هوشمند کاربر', defaultCol: 'side' },
    { id: 'strengths', label: 'نقاط قوت و علایق', defaultCol: 'side' },
    { id: 'recommendations', label: 'مسیر یادگیری پیشنهادی', defaultCol: 'side' },
    { id: 'recent', label: 'جلسات اخیر', defaultCol: 'side' },
    { id: 'badges', label: 'نشان‌های افتخار', defaultCol: 'side' }
];

function ProgressView({ stats, insights, isInsightLoading, onGenerateInsight, onSessionClick, visibleSeries, setVisibleSeries, chartPopup, setChartPopup, popupHovered, setPopupHovered, fetchStats, showToast, onStartSuggestedCourse }) {

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [selectedNode, setSelectedNode] = useState(null);
    const [nodeSearch, setNodeSearch] = useState('');
    const [isGraphFullscreen, setIsGraphFullscreen] = useState(false);
    const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
    const [showAllStrengths, setShowAllStrengths] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleRefreshKnowledge = async () => {
        setIsMenuOpen(false);
        setIsSyncing(true);
        if (showToast) showToast('در حال شروع بازسازی کامل پایگاه دانش...', 'info');
        try {
            await api.rebuildProfile();
            if (fetchStats) await fetchStats();
            if (showToast) showToast('پایگاه دانش شما با موفقیت بازسازی و به روز شد!', 'success');
        } catch (e) {
            console.error(e);
            if (showToast) showToast('خطا در بازسازی پایگاه دانش. لطفا دوباره تلاش کنید.', 'error');
        } finally {
            setIsSyncing(false);
        }
    };

    const toggleWidgetVisibility = (widgetId) => {
        setLayout(prev => {
            const isCurrentlyVisible = prev.main.includes(widgetId) || prev.side.includes(widgetId);
            const newLayout = { main: [...prev.main], side: [...prev.side] };
            if (isCurrentlyVisible) {
                // Hide it
                newLayout.main = newLayout.main.filter(id => id !== widgetId);
                newLayout.side = newLayout.side.filter(id => id !== widgetId);
            } else {
                // Show it by adding it to its default column
                const widgetDef = ALL_WIDGETS.find(w => w.id === widgetId);
                const col = widgetDef ? widgetDef.defaultCol : 'side';
                newLayout[col].push(widgetId);
            }
            return newLayout;
        });
    };

    const activityData = stats.activity_data || [];
    const firstActiveIdx = activityData.findIndex(d => d.minutes > 0);
    const activeDays = firstActiveIdx !== -1 ? (activityData.length - firstActiveIdx) : 0;
    const totalMins = activityData.reduce((s, d) => s + d.minutes, 0);
    const avgMins = activeDays > 0 ? Math.round(totalMins / activeDays) : 0;

    const quizStats = stats.quiz_stats || { total_attempts: 0, unique_sessions_tested: 0, average_score: null, best_score: null, passed_count: 0, recent_attempts: [] };
    const exerciseStats = stats.exercise_stats || { total_submissions: 0, unique_exercises_submitted: 0, graded_count: 0, pending_count: 0, average_score: null, submissions: [] };

    const statCards = [
        { label: 'زمان کل مطالعه', value: formatTime(stats.total_study_time), icon: Clock, classes: 'bg-purple-500/10 border-purple-500/20 text-purple-500', glow: 'bg-purple-500/10' },
        { label: 'جلسات تکمیل شده', value: `${stats.total_completed_sessions} از ${stats.total_sessions}`, icon: CheckCircle, classes: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500', glow: 'bg-emerald-500/10' },
        { label: 'دوره‌های تمام‌شده', value: `${stats.completed_courses} از ${stats.total_courses}`, icon: Trophy, classes: 'bg-amber-500/10 border-amber-500/20 text-amber-500', glow: 'bg-amber-500/10' },
        { label: 'تسلط کلی', value: `${stats.total_sessions ? Math.round((stats.total_completed_sessions / stats.total_sessions) * 100) : 0}%`, icon: Zap, classes: 'bg-blue-500/10 border-blue-500/20 text-blue-500', glow: 'bg-blue-500/10' },
        { label: 'میانگین مطالعه روزانه', value: avgMins > 0 ? `${avgMins} دقیقه` : '—', icon: BarChart, classes: 'bg-rose-500/10 border-rose-500/20 text-rose-500', glow: 'bg-rose-500/10' },
        { label: 'میانگین نمرات آزمون', value: quizStats.average_score !== null && quizStats.average_score !== undefined ? `${Math.round(quizStats.average_score)}%` : '—', icon: Target, classes: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400', glow: 'bg-cyan-500/10' },
    ];

    const badges = [
        { id: 'early_bird', icon: Sparkles, label: 'پیشرو',   active: stats.total_completed_sessions >= 1,  color: 'text-purple-500', bg: 'bg-purple-500/10' },
        { id: 'consistent', icon: Clock,    label: 'مداوم',   active: stats.total_study_time >= 3600,         color: 'text-blue-500',   bg: 'bg-blue-500/10' },
        { id: 'expert',    icon: Trophy,   label: 'خبره',    active: stats.completed_courses >= 1,           color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
        { id: 'social',    icon: User,     label: 'فعال',    active: stats.total_sessions >= 10,             color: 'text-emerald-500',bg: 'bg-emerald-500/10' },
        { id: 'fast',      icon: Zap,      label: 'سریع',    active: false,                                  color: 'text-rose-500',   bg: 'bg-rose-500/10' },
        { id: 'scholar',   icon: BookOpen, label: 'دانشور',  active: stats.total_completed_sessions >= 50,   color: 'text-cyan-500',   bg: 'bg-cyan-500/10' },
    ];

    // Responsive design state
    const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth >= 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Layout configuration
    const defaultLayout = {
        main: ['chart', 'insights', 'knowledge_nodes', 'learning_style'],
        side: ['exercises', 'quizzes', 'cognitive', 'strengths', 'recommendations', 'recent', 'badges']
    };
    const [layout, setLayout] = useState(() => {
        try {
            const savedStr = localStorage.getItem('progressLayoutV4');
            if (savedStr) {
                const saved = JSON.parse(savedStr);
                const allNew = ['knowledge_nodes','user_info','quizzes','exercises','cognitive','strengths','recommendations','learning_style'];
                allNew.forEach(w => {
                    if (!saved.main.includes(w) && !saved.side.includes(w)) {
                        if (['knowledge_nodes','learning_style'].includes(w)) saved.main.push(w);
                        else saved.side.unshift(w);
                    }
                });
                return saved;
            }
        } catch(e) {}
        return defaultLayout;
    });

    useEffect(() => {
        localStorage.setItem('progressLayoutV4', JSON.stringify(layout));
    }, [layout]);

    const [statOrder, setStatOrder] = useState(() => {
        try {
            const saved = localStorage.getItem('progressStatOrderV3');
            if (saved) {
                const parsed = JSON.parse(saved).filter(idx => idx >= 0 && idx < 6);
                for (let i = 0; i < 6; i++) {
                    if (!parsed.includes(i)) parsed.push(i);
                }
                return parsed;
            }
        } catch(e) {}
        return [0, 1, 2, 3, 4, 5];
    });

    useEffect(() => {
        localStorage.setItem('progressStatOrderV3', JSON.stringify(statOrder));
    }, [statOrder]);

    const [draggedItem, setDraggedItem] = useState(null);
    const [dragReadyId, setDragReadyId] = useState(null);
    const [dragReadyStatIdx, setDragReadyStatIdx] = useState(null);
    const CHART_RANGES = [7, 14, 30, 90, 365];
    const [chartRangeDays, setChartRangeDays] = useState(14);
    const [chartOffsetDays, setChartOffsetDays] = useState(0);

    const zoomChartIn = () => {
        const idx = CHART_RANGES.indexOf(chartRangeDays);
        if (idx > 0) setChartRangeDays(CHART_RANGES[idx - 1]);
    };
    const zoomChartOut = () => {
        const idx = CHART_RANGES.indexOf(chartRangeDays);
        if (idx < CHART_RANGES.length - 1) {
            const nextRange = CHART_RANGES[idx + 1];
            setChartRangeDays(nextRange);
            if (nextRange === 365) setChartOffsetDays(0);
        }
    };
    const panChart = (dir) => {
        const step = Math.max(3, Math.round(chartRangeDays / 2));
        const maxOffset = Math.max(0, 365 - chartRangeDays);
        setChartOffsetDays(prev => Math.min(maxOffset, Math.max(0, prev + dir * step)));
    };

    const handleDropOnCard = (e, targetCol, targetIndex) => {
        e.preventDefault();
        e.stopPropagation();
        if (!draggedItem) return;
        const { id, col: sourceCol, index: sourceIndex } = draggedItem;
        if (sourceCol === targetCol && sourceIndex === targetIndex) return;

        setLayout(prev => {
            const newLayout = { main: [...prev.main], side: [...prev.side] };
            newLayout[sourceCol].splice(sourceIndex, 1);
            newLayout[targetCol].splice(targetIndex, 0, id);
            return newLayout;
        });
        setDraggedItem(null);
    };

    const handleDropOnColumn = (e, targetCol) => {
        e.preventDefault();
        if (!draggedItem) return;
        const { id, col: sourceCol, index: sourceIndex } = draggedItem;
        if (sourceCol === targetCol) {
            setDraggedItem(null);
            return;
        }

        setLayout(prev => {
            const newLayout = { main: [...prev.main], side: [...prev.side] };
            newLayout[sourceCol].splice(sourceIndex, 1);
            newLayout[targetCol].push(id);
            return newLayout;
        });
        setDraggedItem(null);
    };

    const handleStatDrop = (e, targetIndex) => {
        e.preventDefault();
        const sourceIndexStr = e.dataTransfer.getData('statIndex');
        if (!sourceIndexStr) return;
        const sourceIndex = parseInt(sourceIndexStr, 10);
        if (sourceIndex === targetIndex) return;

        setStatOrder(prev => {
            const newOrder = [...prev];
            const [item] = newOrder.splice(sourceIndex, 1);
            newOrder.splice(targetIndex, 0, item);
            return newOrder;
        });
    };

    // Resizer logic
    const [sideWidth, setSideWidth] = useState(() => {
        const saved = localStorage.getItem('progressSideWidth');
        return saved ? parseInt(saved, 10) : 32; // Default 32% for side col
    });
    const containerRef = useRef(null);
    const [isResizing, setIsResizing] = useState(false);

    const handleMouseMove = useCallback((e) => {
        if (!isResizing || !containerRef.current) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        let newSideWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;
        if (newSideWidth < 20) newSideWidth = 20;
        if (newSideWidth > 50) newSideWidth = 50;
        setSideWidth(Math.round(newSideWidth));
    }, [isResizing]);

    const handleMouseUp = useCallback(() => {
        setIsResizing(false);
    }, []);

    useEffect(() => {
        if (isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
        } else {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
        };
    }, [isResizing, handleMouseMove, handleMouseUp]);

    useEffect(() => {
        if (!isResizing) {
            localStorage.setItem('progressSideWidth', sideWidth.toString());
        }
    }, [isResizing, sideWidth]);

    const nowMs = Date.now();
    const chartMaxMs = nowMs - chartOffsetDays * 86400000;
    const chartMinMs = chartMaxMs - chartRangeDays * 86400000;

    const chartOptions = {
        chart: {
            type: 'area',
            id: 'activity-chart', toolbar: { show: false },
            zoom: { enabled: false },
            fontFamily: 'Vazirmatn, Inter, sans-serif', background: 'transparent',
            events: {
                dataPointMouseEnter: (event, chartContext, config) => {
                    const idx = config.dataPointIndex;
                    if (idx < 0) return;
                    const data = activityData[idx];
                    if (!data) return;
                    const firstActiveIdx = activityData.findIndex(d => d.minutes > 0);
                    const activeDays = firstActiveIdx !== -1 ? (activityData.length - firstActiveIdx) : 0;
                    const totalMins = activityData.reduce((s, d) => s + d.minutes, 0);
                    const allTimeAvg = activeDays > 0 ? Math.round(totalMins / activeDays) : 0;
                    setChartPopup({ visible: true, data: { ...data, avg_minutes: allTimeAvg }, x: event.clientX, y: event.clientY });
                },
                dataPointMouseLeave: () => {
                    if (!popupHovered) {
                        setChartPopup(p => ({ ...p, visible: false }));
                    }
                }
            }
        },
        xaxis: {
            type: 'datetime',
            min: chartMinMs,
            max: chartMaxMs,
            labels: {
                style: { colors: '#94a3b8', fontSize: '11px' },
                formatter: (val, ts) => ts
                    ? new Date(ts).toLocaleDateString('fa-IR', chartRangeDays >= 180 ? { month: 'short' } : { month: 'short', day: 'numeric' })
                    : ''
            },
            axisBorder: { show: false }, axisTicks: { show: false }, crosshairs: { show: false }, tooltip: { enabled: false }
        },
        yaxis: { labels: { style: { colors: '#94a3b8', fontSize: '11px' } }, crosshairs: { show: false } },
        dataLabels: { enabled: false },
        grid: { borderColor: 'rgba(255,255,255,0.05)', strokeDashArray: 4 },
        stroke: { curve: 'smooth', width: [2.5, 2], dashArray: [0, 8], colors: ['#a855f7', '#fb7185'] },
        fill: { 
            type: 'gradient', 
            gradient: { 
                shadeIntensity: 1, 
                inverseColors: false, 
                opacityFrom: 0.5, 
                opacityTo: 0.04, 
                stops: [0, 90, 100] 
            } 
        },
        colors: ['#a855f7', '#fb7185'],
        markers: { size: chartRangeDays > 90 ? [2, 1.5] : [4, 3], colors: ['#a855f7', '#fb7185'], strokeColors: '#1e1e2e', strokeWidth: 2, hover: { size: 7 } },
        theme: { mode: 'dark' }, legend: { show: false }, 
        tooltip: { 
            enabled: true, 
            shared: false, 
            intersect: true, 
            custom: () => '',
            fixed: { enabled: false }
        }
    };

    const chartSeries = [
        { name: 'مطالعه', type: 'area', data: visibleSeries.study ? activityData.map(d => [new Date(d.date).getTime(), d.minutes]) : [] },
        {
            name: 'میانگین کل', type: 'area',
            data: (() => {
                if (!visibleSeries.average) return [];
                let sum = 0, count = 0;
                let started = false;
                return activityData.map(d => {
                    if (d.minutes > 0) {
                        started = true;
                    }
                    if (started) {
                        sum += d.minutes;
                        count++;
                    }
                    return [new Date(d.date).getTime(), count > 0 ? Math.round(sum / count) : 0];
                });
            })()
        }
    ];

    const renderWidgetContent = (id) => {
        switch (id) {
            case 'chart': {
                const canZoomIn = CHART_RANGES.indexOf(chartRangeDays) > 0;
                const canZoomOut = CHART_RANGES.indexOf(chartRangeDays) < CHART_RANGES.length - 1;
                const maxOffset = Math.max(0, 365 - chartRangeDays);
                const rangeLabels = { 7: '۷ روز', 14: '۱۴ روز', 30: '۱ ماه', 90: '۳ ماه', 365: 'همه' };
                return (
                    <div className="bg-dark-lighter border border-white/[0.05] rounded-[2rem] p-5 sm:p-6 shadow-2xl overflow-hidden h-full min-h-[360px]">
                        <div className="flex flex-col gap-3 mb-4">
                            {/* Title + Series toggles */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pl-12">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <BarChart size={18} className="text-primary" /> تحلیل فعالیت روزانه
                                </h3>
                                <div className="flex items-center gap-3">
                                    {[
                                        { key: 'study', color: 'bg-primary', shadowColor: 'rgba(168,85,247,0.5)', label: 'مطالعه روزانه' },
                                        { key: 'average', color: 'bg-rose-500', shadowColor: 'rgba(244,63,94,0.5)', label: `میانگین (${avgMins}د)` },
                                    ].map(s => (
                                        <button key={s.key} onClick={() => setVisibleSeries(p => ({ ...p, [s.key]: !p[s.key] }))}
                                            className={`flex items-center gap-1.5 transition-all duration-300 ${visibleSeries[s.key] ? 'opacity-100' : 'opacity-30 grayscale'}`}>
                                            <div className={`w-2 h-2 rounded-full ${s.color} ${visibleSeries[s.key] ? `shadow-[0_0_8px_${s.shadowColor}]` : ''}`} />
                                            <span className="text-[10.5px] text-slate-400 font-bold hover:text-white transition-colors">{s.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Minimal Responsive Zoom & Date Range Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex items-center gap-0.5 bg-white/[0.03] p-1 rounded-xl">
                                    {CHART_RANGES.map(days => (
                                        <button
                                            key={days}
                                            type="button"
                                            onClick={() => { setChartRangeDays(days); if (days === 365) setChartOffsetDays(0); }}
                                            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-all ${
                                                chartRangeDays === days
                                                    ? 'bg-primary/20 text-primary'
                                                    : 'text-slate-400 hover:text-slate-200'
                                            }`}
                                        >
                                            {rangeLabels[days]}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setChartOffsetDays(0);
                                            setChartRangeDays(14);
                                            if (fetchStats) fetchStats();
                                        }}
                                        title="بازگشت به امروز و بروزرسانی"
                                        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-xl text-[10.5px] font-bold transition-all ${
                                            chartOffsetDays === 0 && chartRangeDays === 14
                                                ? 'bg-white/[0.03] text-slate-400 hover:text-white hover:bg-white/[0.06]'
                                                : 'bg-primary/15 text-primary hover:bg-primary/25'
                                        }`}
                                    >
                                        <RefreshCw size={12} />
                                        <span>امروز</span>
                                    </button>
                                    {chartRangeDays < 365 && (
                                        <div className="inline-flex items-center gap-0.5 bg-white/[0.03] p-0.5 rounded-xl ml-1">
                                            <button
                                                type="button"
                                                onClick={() => panChart(1)}
                                                disabled={chartOffsetDays >= maxOffset}
                                                title="روزهای قبل‌تر"
                                                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 transition-all"
                                            >
                                                <ChevronRight size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => panChart(-1)}
                                                disabled={chartOffsetDays <= 0}
                                                title="روزهای جدیدتر"
                                                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 transition-all"
                                            >
                                                <ChevronLeft size={14} />
                                            </button>
                                        </div>
                                    )}
                                    <div className="inline-flex items-center gap-0.5 bg-white/[0.03] p-0.5 rounded-xl">
                                        <button
                                            type="button"
                                            onClick={zoomChartOut}
                                            disabled={!canZoomOut}
                                            title="کوچک‌نمایی (گسترش بازه زمانی)"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 transition-all text-sm font-bold leading-none"
                                        >
                                            −
                                        </button>
                                        <button
                                            type="button"
                                            onClick={zoomChartIn}
                                            disabled={!canZoomIn}
                                            title="بزرگ‌نمایی (جزئیات بیشتر)"
                                            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.06] disabled:opacity-25 transition-all text-sm font-bold leading-none"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="h-[290px] w-full" dir="ltr">
                            <Chart type="area" options={chartOptions} series={chartSeries} height="100%" />
                        </div>
                    </div>
                );
            }
            case 'recent':
                return (
                    <div className="bg-dark-lighter border border-white/[0.05] rounded-[2rem] p-5 shadow-2xl flex flex-col h-full max-h-[500px]">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold text-white flex items-center gap-2">
                                <Clock size={16} className="text-slate-400" /> جلسات اخیر
                            </h3>
                            <span className="text-[10px] font-bold text-slate-500 bg-white/5 px-2 py-1 rounded-lg">{stats.recent_completed.length} جلسه</span>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                            {(() => {
                                const seen = new Set();
                                const unique = [...stats.recent_completed].reverse().filter(item => {
                                    if (seen.has(item.id)) return false;
                                    seen.add(item.id); return true;
                                });
                                return unique.length > 0 ? unique.map(item => (
                                    <div key={item.id} onClick={() => onSessionClick({ course_id: item.course_id, item_id: item.id })}
                                        className="flex items-center gap-2.5 p-2.5 rounded-xl border border-transparent hover:border-emerald-500/20 hover:bg-emerald-500/5 cursor-pointer transition-all group">
                                        <div className="w-6 h-6 shrink-0 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                                            <CheckCircle size={12} className="text-emerald-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold text-slate-200 truncate group-hover:text-emerald-300 transition-colors">{item.title}</p>
                                            <p className="text-[10px] text-slate-500 truncate">{item.course_title}</p>
                                        </div>
                                        {item.completed_at && (
                                            <span className="text-[9px] text-slate-600 font-mono shrink-0">
                                                {new Date(item.completed_at).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' })}
                                            </span>
                                        )}
                                    </div>
                                )) : (
                                    <div className="flex flex-col items-center justify-center h-full py-10 text-center">
                                        <Clock size={24} className="text-slate-700 mb-2" />
                                        <p className="text-xs text-slate-500">هنوز جلسه‌ای تکمیل نشده</p>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                );
            case 'insights':
                return (
                    <div className="bg-dark-lighter border border-purple-500/20 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden h-full">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-indigo-500 to-purple-500" />
                        <div className="flex justify-between items-center mb-8">
                            <div>
                                <h3 className="text-xl font-bold text-white flex items-center gap-3">
                                    <Sparkles size={22} className="text-primary animate-pulse" /> تحلیل هوشمند دانش شما
                                </h3>
                                <p className="text-slate-400 text-xs mt-1">بر اساس جلسات و دوره‌هایی که تا کنون گذرانده‌اید</p>
                            </div>
                            <button onClick={onGenerateInsight} disabled={isInsightLoading || stats.total_completed_sessions === 0}
                                className="bg-primary/20 hover:bg-primary text-primary hover:text-white border border-primary/30 px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group">
                                {isInsightLoading ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-500" />}
                                <span className="hidden sm:inline">تحلیل مجدد</span>
                            </button>
                        </div>
                        <div className="space-y-8 max-h-[400px] overflow-y-auto pr-2">
                            {insights.length > 0 ? insights.map((insight, idx) => (
                                <div key={insight.id} className={`relative pb-8 ${idx !== insights.length - 1 ? 'border-b border-white/[0.05]' : ''}`}>
                                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mb-4 font-mono">
                                        <Clock size={12} /> {new Date(insight.created_at).toLocaleDateString('fa-IR')} - {new Date(insight.created_at).toLocaleTimeString('fa-IR')}
                                    </div>
                                    <div className="prose prose-invert prose-sm max-w-none prose-p:text-slate-300 prose-headings:text-white prose-strong:text-primary leading-relaxed"
                                        dangerouslySetInnerHTML={{ __html: marked.parse(insight.content) }} />
                                </div>
                            )) : (
                                <div className="text-center py-20 bg-white/[0.02] rounded-[2rem] border border-dashed border-white/10">
                                    <Bot size={48} className="mx-auto text-slate-600 mb-4 opacity-50" />
                                    <p className="text-slate-400">هنوز هیچ بینشی تولید نشده است. برای دریافت تحلیل هوشمند روی دکمه بالا کلیک کنید.</p>
                                </div>
                            )}
                        </div>
                    </div>
                );
            case 'level':
                return null;
            case 'badges':
                return (
                    <div className="bg-dark-lighter border border-white/[0.05] rounded-[2.5rem] p-8 shadow-2xl h-full">
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                            <Zap size={22} className="text-yellow-500" /> نشان‌های افتخار
                        </h3>
                        <div className="grid grid-cols-3 gap-4">
                            {badges.map(badge => (
                                <div key={badge.id} className={`flex flex-col items-center gap-2 group ${badge.active ? 'opacity-100' : 'opacity-30 grayscale'}`}>
                                    <div className={`w-14 h-14 rounded-2xl ${badge.bg} border border-white/5 flex items-center justify-center transition-all duration-500 ${badge.active ? 'group-hover:scale-110 group-hover:rotate-12' : ''}`}>
                                        <badge.icon size={28} className={badge.color} />
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-400 text-center">{badge.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'cognitive': {
                const cp = stats.cognitive_profile || {};
                const uInfo = stats.user_info || {};
                
                // Progress calculations for integrated level road
                const levelNum = Math.floor((stats.total_study_time || 0) / 3600) + 1;
                const levelProgress = ((stats.total_study_time || 0) % 3600) / 36;
                const minsToNext = Math.max(0, Math.floor((3600 - ((stats.total_study_time || 0) % 3600)) / 60));
                const activeBadges = badges.filter(b => b.active);

                return (
                    <div className="bg-dark-lighter border border-indigo-500/15 rounded-[2rem] p-6 shadow-2xl relative overflow-hidden h-full flex flex-col gap-5">
                        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500/70 via-indigo-500/70 to-purple-500/70" />

                        {/* Header: User Identity */}
                        <div className="flex items-center gap-3.5">
                            {uInfo.avatar_url ? (
                                <img src={uInfo.avatar_url} alt={uInfo.name || 'پروفایل'} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-primary/30 shrink-0" />
                            ) : (
                                <div className="w-12 h-12 bg-primary/15 rounded-2xl flex items-center justify-center shrink-0">
                                    <User size={20} className="text-primary" />
                                </div>
                            )}
                            <div className="min-w-0 flex-1">
                                <h3 className="text-base font-extrabold text-white leading-tight truncate">{uInfo.name || 'کاربر مهمان'}</h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">پروفایل هوشمند و تحلیل شناختی</p>
                            </div>
                        </div>

                        {/* Deep Smart Personality & Learning Analysis (Clean Borderless Markdown) */}
                        <div className="flex-1">
                            {!stats.cognitive_profile || !cp.personality_summary ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center opacity-60">
                                    <Bot size={32} className="mb-2.5 text-indigo-400" />
                                    <p className="text-xs text-slate-200 font-bold">در حال تحلیل عمیق شخصیت یادگیری شما...</p>
                                    <p className="text-[11px] text-slate-500 mt-1">با تکمیل دروس و گفتگو با مربی بلو، تحلیل هوشمند شکل می‌گیرد.</p>
                                </div>
                            ) : (
                                <div className="bg-white/[0.025] rounded-2xl p-4 space-y-2">
                                    <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                                        <Sparkles size={13} className="text-primary" />
                                        <span>تحلیل عمیق شخصیت و یادگیری</span>
                                    </span>
                                    <div
                                        dangerouslySetInnerHTML={{ __html: marked.parse(cp.personality_summary) }}
                                        className="prose prose-sm prose-invert prose-purple max-w-none prose-p:text-slate-300 prose-p:my-1.5 prose-ul:my-1.5 prose-li:text-slate-300 prose-li:my-0.5 prose-strong:text-white text-[12px] leading-[1.85]"
                                    />
                                </div>
                            )}
                        </div>

                        {/* Minimal Level Progress Bar — Moved to Bottom of Card */}
                        <div className="pt-3 border-t border-white/[0.05] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                                    <Trophy size={13} className="text-amber-400" />
                                    <span>سطح {levelNum}</span>
                                    <span className="text-[10px] font-medium text-indigo-300/80 bg-indigo-500/10 px-2 py-0.5 rounded-md">جوینده مهارت</span>
                                </span>
                                <span className="text-[10.5px] text-slate-400">{minsToNext} دقیقه تا سطح بعد</span>
                            </div>
                            <div className="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
                                <div
                                    className="bg-gradient-to-l from-primary via-indigo-400 to-purple-400 h-full rounded-full transition-all duration-1000"
                                    style={{ width: `${Math.max(4, levelProgress)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                );
            }
            case 'user_info': {
                return null;
            }
            case 'knowledge_nodes': {
                const nodes = stats.knowledge_nodes || [];
                const filteredNodes = nodes.filter(n => 
                    n.concept.toLowerCase().includes(nodeSearch.toLowerCase()) || 
                    (n.category || '').toLowerCase().includes(nodeSearch.toLowerCase())
                );
                
                return (
                    <div className="bg-dark-lighter border border-emerald-500/15 rounded-[2rem] p-6 sm:p-7 shadow-2xl relative overflow-hidden h-full flex flex-col min-h-[540px]">
                        <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-emerald-500/80 via-teal-400/80 to-emerald-600/80" />
                        
                        {/* Header Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pl-12">
                            <div>
                                <h3 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2.5">
                                    <BookOpen size={20} className="text-emerald-400" />
                                    <span>نقشه کهکشانی مفاهیم و ارتباطات دانش</span>
                                </h3>
                                <p className="text-slate-400 text-xs mt-1">
                                    گراف تعاملی پیش‌نیازها، خوشه‌های مفهومی و میزان تسلط شما بر مباحث یادگرفته شده
                                </p>
                            </div>
                            
                            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                                {selectedNode && (
                                    <button
                                        type="button"
                                        onClick={() => setSelectedNode(null)}
                                        className="bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                    >
                                        <RefreshCw size={12} />
                                        <span>ریست تمرکز</span>
                                    </button>
                                )}
                                {nodes.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setIsGraphFullscreen(true)}
                                        className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                                        title="باز کردن گراف دانش در نمای تمام‌صفحه"
                                    >
                                        <Maximize size={13} />
                                        <span>تمام‌صفحه</span>
                                    </button>
                                )}
                            </div>
                        </div>
                        
                        {nodes.length === 0 ? (
                            <div className="flex flex-col items-center justify-center flex-1 text-center py-20 bg-white/[0.015] rounded-[1.75rem]">
                                <BookOpen size={44} className="mb-3.5 text-emerald-400/50 animate-pulse" />
                                <p className="text-sm text-white font-bold">هنوز مهارتی استخراج نشده است</p>
                                <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                                    با کامل کردن جلسات و دوره‌ها، هوش مصنوعی مفاهیم و شبکه ارتباطی دانش شما را در اینجا ترسیم می‌کند.
                                </p>
                            </div>
                        ) : (
                        <div className="flex-1 flex flex-col lg:flex-row gap-5">
                            {/* Obsidian Constellation Graph */}
                            <div className="w-full lg:w-[63%] h-[390px] md:h-[460px] flex flex-col relative">
                                <ConstellationGraph
                                    nodes={nodes}
                                    onNodeSelect={setSelectedNode}
                                    selectedNode={selectedNode}
                                    fullscreen={false}
                                    onToggleFullscreen={() => setIsGraphFullscreen(true)}
                                />
                            </div>
                            
                            {/* Minimal Contextual Sidebar Dashboard */}
                            <div className="w-full lg:w-[37%] flex flex-col bg-white/[0.02] p-4 sm:p-5 rounded-[1.75rem] h-[390px] md:h-[460px] overflow-hidden">
                                {!selectedNode ? (
                                    <div className="flex flex-col h-full">
                                        <div className="relative mb-3.5">
                                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                            <input 
                                                type="text" 
                                                value={nodeSearch}
                                                onChange={(e) => setNodeSearch(e.target.value)}
                                                placeholder="جستجوی مفاهیم و مهارت‌ها..." 
                                                className="w-full bg-white/[0.03] rounded-xl py-2.5 px-3.5 pl-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all font-medium"
                                            />
                                        </div>
                                        
                                        <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                                            {filteredNodes.length > 0 ? filteredNodes.map((node, idx) => {
                                                const scorePct = Math.round((node.mastery_score || 0) * 100);
                                                const nt = masteryTheme(node.mastery_score);
                                                return (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => setSelectedNode(node)}
                                                        className="w-full text-right p-2.5 rounded-xl bg-white/[0.015] hover:bg-white/[0.05] cursor-pointer flex items-center justify-between transition-all group"
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0 flex-1 pl-2">
                                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: nt.main, boxShadow: `0 0 6px ${nt.main}` }} />
                                                            <div className="flex flex-col min-w-0">
                                                                <span className="text-xs font-bold text-slate-200 group-hover:text-white truncate">{node.concept}</span>
                                                                <span className="text-[9.5px] text-slate-500 truncate">{node.category}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            <span className="text-[10.5px] font-black px-2 py-0.5 rounded-lg" style={{ color: nt.main, background: nt.soft }}>
                                                                {scorePct}%
                                                            </span>
                                                            <ChevronLeft size={12} className="text-slate-600 group-hover:text-slate-300 transition-colors" />
                                                        </div>
                                                    </button>
                                                );
                                            }) : (
                                                <div className="text-center py-10 opacity-50">
                                                    <p className="text-xs text-slate-400">مهارتی با این عبارت یافت نشد.</p>
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div className="mt-3 pt-2.5 border-t border-white/[0.04] flex items-center justify-between text-[10px] text-slate-500">
                                            <span>برای تمرکز روی هر گره کلیک کنید</span>
                                            <span>{nodes.length} مفهوم</span>
                                        </div>
                                    </div>
                                ) : (
                                    <GraphNodeInspector
                                        selectedNode={selectedNode}
                                        allNodes={nodes}
                                        onSelectNode={setSelectedNode}
                                        onClose={() => setSelectedNode(null)}
                                        onStartCourse={onStartSuggestedCourse}
                                    />
                                )}
                            </div>
                        </div>
                        )}
                    </div>
                );
            }
            case 'learning_style': {
                const cp2 = stats.cognitive_profile || {};
                const ls = cp2.cognitive_data?.learning_style || {};
                const styleSummary = cp2.learning_style_summary || '';
                const styleItems = [
                    { key: 'hands_on', label: 'عملی / پروژه‌محور', color: 'from-indigo-600 to-indigo-400', icon: '🔧' },
                    { key: 'visual', label: 'بصری / نموداری', color: 'from-blue-600 to-blue-400', icon: '📈' },
                    { key: 'theoretical', label: 'نظری / مفهومی', color: 'from-purple-600 to-purple-400', icon: '📚' },
                    { key: 'self_directed', label: 'مستقل / خودراه', color: 'from-sky-600 to-sky-400', icon: '🎯' },
                ];
                return (
                    <div className="bg-dark-lighter border border-indigo-500/20 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden h-full">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-indigo-500 to-blue-500" />
                        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                            <Sparkles size={22} className="text-primary-light" /> سبک یادگیری شخصی
                        </h3>
                        {!stats.cognitive_profile ? (
                            <div className="flex flex-col items-center justify-center py-10 text-center opacity-50">
                                <Sparkles size={40} className="mb-3 text-primary-light" />
                                <p className="text-sm text-slate-400">پس از تکمیل دروس مشخص می‌شود.</p>
                            </div>
                        ) : (
                        <div className="space-y-5">
                            {styleSummary && (
                                <div className="bg-indigo-500/5 border border-indigo-500/15 rounded-2xl p-4">
                                    <p className="text-[11px] text-indigo-200/80 leading-relaxed">{styleSummary}</p>
                                </div>
                            )}
                            {styleItems.map(({ key, label, color, icon }) => {
                                const val = Math.round((ls[key] || 0) * 100);
                                return (
                                    <div key={key}>
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-xs text-slate-300 font-medium">{icon} {label}</span>
                                            <span className="text-xs font-black text-white">{val}%</span>
                                        </div>
                                        <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden">
                                            <div className={`bg-gradient-to-r ${color} h-full rounded-full transition-all duration-700`} style={{ width: `${val}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        )}
                    </div>
                );
            }
            case 'strengths': {
                const cp3 = stats.cognitive_profile || {};
                const strengths = cp3.strength_areas || [];
                const interests = cp3.interests || [];
                
                const visibleStrengths = showAllStrengths ? strengths : strengths.slice(0, 4);
                const visibleInterests = showAllStrengths ? interests : interests.slice(0, 4);

                return (
                    <div className="bg-dark-lighter border border-emerald-500/20 rounded-[2.5rem] p-7 shadow-2xl relative overflow-hidden h-full">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
                        <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-3">
                            <Trophy size={20} className="text-emerald-400" /> نقاط قوت و علایق
                        </h3>
                        <div className="space-y-4">
                            {strengths.length > 0 && (
                                <div>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-3">🏆 حوزه‌های قدرت</p>
                                    <div className="flex flex-wrap gap-2">
                                        {visibleStrengths.map((s, i) => (
                                            <span key={i} className="text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-3 py-1.5 rounded-xl">{s}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {interests.length > 0 && (
                                <div>
                                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-3">🔍 علایق برجسته</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {visibleInterests.map((interest, idx) => (
                                            <span key={idx} className="text-[10px] bg-purple-500/10 text-purple-300 border border-purple-500/20 px-2.5 py-1 rounded-lg">{interest}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {strengths.length === 0 && interests.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-8 text-center opacity-50">
                                    <Trophy size={36} className="mb-3 text-emerald-400" />
                                    <p className="text-xs text-slate-400">پس از تکمیل دروس مشخص می‌شود.</p>
                                </div>
                            )}
                            {(strengths.length > 4 || interests.length > 4) && (
                                <div className="pt-2 border-t border-white/[0.03] flex justify-end">
                                    <button 
                                        onClick={() => setShowAllStrengths(prev => !prev)}
                                        className="text-[10px] text-emerald-400 hover:text-emerald-300 font-bold transition-colors flex items-center gap-1 focus:outline-none"
                                    >
                                        <span>{showAllStrengths ? 'مشاهده کمتر' : 'مشاهده همه علایق و نقاط قوت...'}</span>
                                        <span className="text-[8px]">{showAllStrengths ? '▲' : '▼'}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            }
            case 'recommendations': {
                const cp4 = stats.cognitive_profile || {};
                const recs = (cp4.recommended_topics || []).map(raw => {
                    if (raw && typeof raw === 'object') {
                        const title = raw.title || raw.topic || '';
                        const focus_areas = Array.isArray(raw.focus_areas) ? raw.focus_areas.slice(0, 3) : [];
                        const areasClause = focus_areas.length ? ` شامل محورهای: ${focus_areas.join('، ')}.` : '';
                        return {
                            title,
                            reason: raw.reason || 'دوره جامع پیشنهادی بر اساس کل مسیر یادگیری شما',
                            level: raw.level || 'default',
                            focus_areas,
                            prompt: raw.prompt || `می‌خواهم یک دوره کامل، جامع و چندفصلی در مورد «${title}» یاد بگیرم.${areasClause} لطفاً بر اساس سطح، سابقه و هدف یادگیری من طراحی‌اش کن.`
                        };
                    }
                    const title = String(raw || '').trim();
                    return {
                        title,
                        reason: 'بر اساس پروفایل و پیشرفت یادگیری شما',
                        level: 'default',
                        prompt: `می‌خواهم یک دوره جامع و کاربردی در مورد «${title}» یاد بگیرم. لطفاً بر اساس سطح و هدف من طراحی‌اش کن.`
                    };
                }).filter(r => r.title);
                const levelNames = { beginner: 'مقدماتی', intermediate: 'متوسط', expert: 'پیشرفته', high_expert: 'فوق تخصصی' };
                const handleRefreshRecs = async () => {
                    try {
                        if (showToast) showToast('در حال به‌روزرسانی مسیر پیشنهادی...');
                        await api.refreshRecommendations();
                        if (fetchStats) await fetchStats();
                        if (showToast) showToast('مسیر یادگیری پیشنهادی به‌روزرسانی شد!');
                    } catch (err) {
                        if (showToast) showToast('خطا در به‌روزرسانی پیشنهادات', 'error');
                    }
                };
                return (
                    <div className="bg-dark-lighter border border-teal-500/20 rounded-[2.5rem] p-7 shadow-2xl relative overflow-hidden h-full">
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                                <Sparkles size={19} className="text-teal-400" />
                                <span>مسیر یادگیری پیشنهادی</span>
                            </h3>
                            <button
                                type="button"
                                onClick={handleRefreshRecs}
                                title="به‌روزرسانی هوشمند پیشنهادات"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-teal-500/15 border border-white/[0.06] hover:border-teal-500/30 text-[11px] font-bold text-slate-300 hover:text-teal-300 transition-all"
                            >
                                <RefreshCw size={12} />
                                <span className="hidden sm:inline">بروزرسانی</span>
                            </button>
                        </div>
                        {recs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center gap-3">
                                <Sparkles size={32} className="text-teal-400/60" />
                                <p className="text-xs text-slate-400 max-w-xs leading-relaxed">برای دریافت پیشنهاد دوره‌های متناسب با پروفایل و دپارتمان خود روی دکمه زیر بزنید.</p>
                                <button
                                    type="button"
                                    onClick={handleRefreshRecs}
                                    className="px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 text-xs font-bold transition-all"
                                >
                                    تولید پیشنهادهای هوشمند
                                </button>
                            </div>
                        ) : (
                        <div className="space-y-2">
                            {recs.map((rec, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => onStartSuggestedCourse && onStartSuggestedCourse(rec.prompt, rec.level)}
                                    className="w-full text-right bg-white/[0.025] hover:bg-teal-500/[0.08] p-3.5 rounded-2xl transition-all group flex flex-col gap-1.5"
                                >
                                    <div className="flex items-start gap-2.5 min-w-0">
                                        <div className="w-5 h-5 mt-0.5 rounded-md bg-teal-500/15 group-hover:bg-teal-500/25 flex items-center justify-center shrink-0 text-teal-400 text-[10px] font-black transition-colors">
                                            {idx + 1}
                                        </div>
                                        <p className="text-[12.5px] text-slate-100 group-hover:text-teal-200 font-bold leading-snug line-clamp-2 flex-1 min-w-0 transition-colors">
                                            {rec.title}
                                        </p>
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2 pr-7">
                                        {rec.reason}
                                    </p>
                                    <div className="flex items-center justify-between gap-2 pt-1 pr-7">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            {levelNames[rec.level] && (
                                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-300/90 shrink-0">
                                                    {levelNames[rec.level]}
                                                </span>
                                            )}
                                        </div>
                                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-teal-400/85 group-hover:text-teal-300 transition-colors shrink-0">
                                            <Sparkles size={11} />
                                            <span>ساخت دوره</span>
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                        )}
                    </div>
                );
            }
            case 'quizzes': {
                const attempts = quizStats.recent_attempts || [];
                return (
                    <div className="bg-dark-lighter border border-cyan-500/20 rounded-[2.5rem] p-7 shadow-2xl relative overflow-hidden h-full">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-primary to-indigo-500" />
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <h3 className="text-lg font-bold text-white flex items-center gap-3">
                                <Target size={20} className="text-cyan-400" /> نتایج آزمون‌های جلسات
                            </h3>
                            {quizStats.total_attempts > 0 && (
                                <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                    {quizStats.total_attempts} آزمون
                                </span>
                            )}
                        </div>

                        {quizStats.total_attempts === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center opacity-60">
                                <Target size={36} className="mb-3 text-cyan-400" />
                                <p className="text-xs text-slate-300 font-semibold">هنوز در هیچ آزمونی شرکت نکرده‌اید</p>
                                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                                    در پایان هر جلسه روی دکمه «آزمون تستی جلسه» کلیک کنید تا نمره شما اینجا ثبت و در پروفایل شناختی اعمال شود.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {/* Quick summary */}
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.05] text-center">
                                        <p className="text-[10px] text-slate-400 mb-1">میانگین</p>
                                        <p className="text-sm font-black text-cyan-400">{Math.round(quizStats.average_score)}%</p>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.05] text-center">
                                        <p className="text-[10px] text-slate-400 mb-1">بهترین نمره</p>
                                        <p className="text-sm font-black text-emerald-400">{Math.round(quizStats.best_score)}%</p>
                                    </div>
                                    <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.05] text-center">
                                        <p className="text-[10px] text-slate-400 mb-1">قبولی (≥۷۰٪)</p>
                                        <p className="text-sm font-black text-purple-300">{quizStats.passed_count} از {quizStats.total_attempts}</p>
                                    </div>
                                </div>

                                {/* Recent attempts list */}
                                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                                    {attempts.slice(0, 8).map((a) => {
                                        const badgeCls = a.score_percent >= 70
                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                            : a.score_percent >= 40
                                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                                : 'bg-rose-500/15 text-rose-300 border-rose-500/25';
                                        return (
                                            <button
                                                key={a.id}
                                                type="button"
                                                onClick={() => onSessionClick && onSessionClick({ course_id: a.course_id, item_id: a.item_id })}
                                                className="w-full text-right p-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.04] hover:border-cyan-500/25 transition-all flex items-center justify-between gap-3 group"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs font-bold text-slate-100 group-hover:text-cyan-300 truncate transition-colors">
                                                        {a.session_title}
                                                    </p>
                                                    <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                                        {a.course_title} • {a.correct_count}/{a.total_questions} صحیح
                                                    </p>
                                                </div>
                                                <span className={`text-xs font-black px-2.5 py-1 rounded-xl border shrink-0 ${badgeCls}`}>
                                                    {Math.round(a.score_percent)}%
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                );
            }
            case 'exercises': {
                const subs = exerciseStats.submissions || [];
                return (
                    <div className="bg-dark-lighter border border-primary/25 rounded-[2.5rem] p-7 shadow-2xl relative overflow-hidden h-full">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-primary to-indigo-500" />
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <h3 className="text-lg font-bold text-white flex items-center gap-3">
                                <Award size={20} className="text-primary" /> نتایج تمرین‌های سازمانی
                            </h3>
                            {exerciseStats.average_score !== null && exerciseStats.average_score !== undefined && (
                                <span className="text-[11px] font-black px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                                    میانگین: {Math.round(exerciseStats.average_score)}%
                                </span>
                            )}
                        </div>

                        {subs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center opacity-70">
                                <Award size={36} className="mb-3 text-primary" />
                                <p className="text-xs text-slate-300 font-semibold">هنوز تمرینی ارسال نشده است</p>
                                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                                    در دوره «هوش مصنوعی سازمانی»، تمرین دپارتمان خود را ارسال کنید تا نمره هوش مصنوعی و کلیدواژه‌های نقاط ضعف اینجا نمایش داده شوند.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                                {subs.map((ex) => {
                                    const badgeCls = ex.status === 'pending'
                                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25'
                                        : ex.status === 'failed'
                                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                                            : ex.score_percent >= 70
                                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                                : ex.score_percent >= 50
                                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/25';
                                    return (
                                        <div key={ex.id} className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.06] space-y-2.5">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-extrabold text-white truncate">{ex.exercise_title}</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">{ex.department || 'دپارتمان سازمانی'}</p>
                                                </div>
                                                <span className={`text-[11px] font-black px-2.5 py-1 rounded-xl border shrink-0 ${badgeCls}`}>
                                                    {ex.status === 'pending'
                                                        ? 'در حال نمره‌دهی...'
                                                        : ex.status === 'failed'
                                                            ? 'خطا در ارزیابی'
                                                            : `${Math.round(ex.score_percent)}%`}
                                                </span>
                                            </div>
                                            {ex.status === 'graded' && ex.weakness_keywords?.length > 0 && (
                                                <div className="space-y-1">
                                                    <div className="text-[10px] font-bold text-rose-300/90">نقاط ضعف (کلیدواژه):</div>
                                                    <div className="flex flex-wrap gap-1">
                                                        {ex.weakness_keywords.map((kw, idx) => (
                                                            <span key={idx} className="px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-200 text-[10px] font-semibold">
                                                                {kw}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {ex.feedback_summary && (
                                                <p className="text-[11px] text-slate-400 leading-relaxed">{ex.feedback_summary}</p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            }
            default:
                return null;
        }
    };

    const renderWidgetWrapper = (id, col, index) => {
        const isDraggable = dragReadyId === id;
        return (
            <div 
                key={id}
                draggable={isDraggable}
                onDragStart={e => {
                    if (!isDraggable) {
                        e.preventDefault();
                        return;
                    }
                    setDraggedItem({ id, col, index });
                    e.dataTransfer.setData('text/plain', id);
                    e.dataTransfer.effectAllowed = 'move';
                }}
                onDragEnd={() => {
                    setDraggedItem(null);
                    setDragReadyId(null);
                }}
                onDragOver={e => e.preventDefault()}
                onDrop={e => {
                    setDragReadyId(null);
                    handleDropOnCard(e, col, index);
                }}
                className={`relative group transition-transform duration-300 ${draggedItem?.id === id ? 'opacity-40 scale-[0.98]' : ''}`}
            >
                <div className="absolute top-3.5 left-3.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                    <div
                        onMouseDown={() => setDragReadyId(id)}
                        onMouseUp={() => setDragReadyId(null)}
                        onMouseLeave={() => { if (!draggedItem) setDragReadyId(null); }}
                        className="p-1.5 rounded-lg bg-black/45 text-slate-300 hover:text-white hover:bg-black/70 backdrop-blur-md shadow-lg cursor-grab active:cursor-grabbing select-none"
                        title="برای جابجایی از اینجا بکشید"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>
                    </div>
                    <button 
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWidgetVisibility(id); }}
                        className="p-1.5 rounded-lg bg-black/45 text-rose-400 hover:text-rose-300 hover:bg-black/70 backdrop-blur-md shadow-lg focus:outline-none"
                        title="پنهان کردن ابزارک"
                    >
                        <X size={12} />
                    </button>
                </div>
                {renderWidgetContent(id)}
            </div>
        );
    };

    return (
        <div className="flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Title row */}
            <div className="flex justify-between items-center">
                <h2 className="text-3xl font-bold flex items-center gap-3 text-white">
                    <BarChart className="text-primary" size={32} /> تابلوی پیشرفت
                </h2>
                <div className="flex items-center gap-3">
                    <div className="bg-dark-lighter border border-white/[0.05] px-4 py-2 rounded-2xl flex items-center gap-2">
                        <Zap className="text-yellow-500" size={18} />
                        <span className="text-sm font-bold text-white">{stats.total_completed_sessions * 10} امتیاز</span>
                    </div>
                    {/* Modern 3-Dot settings menu dropdown */}
                    <div className="relative" ref={menuRef}>
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            disabled={isSyncing}
                            className={`w-10 h-10 rounded-2xl bg-dark-lighter border border-white/[0.05] flex items-center justify-center text-slate-400 hover:text-white hover:border-white/10 hover:bg-dark-lightest active:scale-95 transition-all shadow-md ${isSyncing ? 'cursor-not-allowed opacity-50' : ''}`}
                            title="تنظیمات پلتفرم دانش"
                        >
                            {isSyncing ? (
                                <Loader2 className="animate-spin text-primary" size={20} />
                            ) : (
                                <MoreVertical size={20} />
                            )}
                        </button>
                        {isMenuOpen && (
                            <div className="absolute left-0 mt-2.5 w-64 bg-[#13131f]/95 backdrop-blur-xl border border-white/[0.08] rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="p-1.5 space-y-1">
                                    <button
                                        onClick={handleRefreshKnowledge}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-primary/10 border border-transparent hover:border-primary/20 text-right transition-all group"
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <RefreshCw size={14} className="text-primary group-hover:rotate-45 transition-transform" />
                                        </div>
                                        <div className="flex-1 text-right">
                                            <p className="text-[12px] font-bold text-slate-200 group-hover:text-primary transition-colors">بروزرسانی هسته دانش</p>
                                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">تحلیل هوش مصنوعی بر اساس تمام دوره‌ها، گفتگوها و فعالیت‌ها</p>
                                        </div>
                                    </button>
                                    
                                    <button
                                        onClick={() => { setIsMenuOpen(false); setIsWidgetModalOpen(true); }}
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl hover:bg-primary/10 border border-transparent hover:border-primary/20 text-right transition-all group"
                                    >
                                        <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <Settings size={14} className="text-primary animate-spin-slow" />
                                        </div>
                                        <div className="flex-1 text-right">
                                            <p className="text-[12px] font-bold text-slate-200 group-hover:text-primary transition-colors">مدیریت ابزارک‌ها</p>
                                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">نمایش یا پنهان‌سازی کارت‌های تابلوی پیشرفت</p>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {statOrder.map((statIndex, i) => {
                    const stat = statCards[statIndex];
                    if (!stat) return null;
                    const canDragStat = dragReadyStatIdx === i;
                    return (
                        <div 
                            key={stat.label}
                            draggable={canDragStat}
                            onDragStart={(e) => {
                                if (!canDragStat) {
                                    e.preventDefault();
                                    return;
                                }
                                e.dataTransfer.setData('statIndex', i.toString());
                                e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => setDragReadyStatIdx(null)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                setDragReadyStatIdx(null);
                                handleStatDrop(e, i);
                            }}
                            className="bg-dark-lighter border border-white/[0.05] px-4 py-3.5 rounded-2xl shadow-lg relative overflow-hidden group hover:bg-dark-lightest transition-colors"
                        >
                            <div
                                onMouseDown={() => setDragReadyStatIdx(i)}
                                onMouseUp={() => setDragReadyStatIdx(null)}
                                onMouseLeave={() => setDragReadyStatIdx(null)}
                                className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-20 text-white/50 hover:text-white bg-black/30 rounded-md p-0.5 cursor-grab active:cursor-grabbing select-none"
                                title="برای جابجایی از اینجا بکشید"
                            >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="12" r="1"></circle><circle cx="9" cy="5" r="1"></circle><circle cx="9" cy="19" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="15" cy="5" r="1"></circle><circle cx="15" cy="19" r="1"></circle></svg>
                            </div>
                            <div className={`absolute -right-4 -top-4 w-16 h-16 ${stat.glow} rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700`} />
                            <div className="relative z-10 flex flex-col gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <div className={`w-7 h-7 shrink-0 rounded-lg ${stat.classes} border flex items-center justify-center`}>
                                        <stat.icon size={14} />
                                    </div>
                                    <p className="text-slate-400 text-[11px] font-medium truncate">{stat.label}</p>
                                </div>
                                <p className="text-[15px] font-extrabold text-white tracking-tight truncate">{stat.value}</p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Draggable Layout Columns */}
            <div className="flex flex-col lg:flex-row gap-6 relative min-h-[500px]" ref={containerRef}>
                {/* Main Column */}
                <div 
                    className={`w-full flex flex-col gap-6 transition-all duration-300 ${isResizing ? 'pointer-events-none' : ''}`}
                    style={isDesktop ? { width: `calc(${100 - sideWidth}% - 12px)` } : {}}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => handleDropOnColumn(e, 'main')}
                >
                    {layout.main.map((id, index) => renderWidgetWrapper(id, 'main', index))}
                    {layout.main.length === 0 && (
                        <div className="border-2 border-dashed border-white/10 rounded-[2rem] flex items-center justify-center h-40 text-slate-500">
                            ابزارک‌ها را اینجا رها کنید
                        </div>
                    )}
                </div>

                {/* Resizer */}
                <div 
                    className="hidden lg:flex w-6 -mx-3 cursor-col-resize group flex-col items-center justify-center relative z-30"
                    onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
                    title="برای تغییر عرض بکشید"
                >
                    <div className={`w-1.5 h-32 rounded-full transition-all duration-300 ${isResizing ? 'bg-primary shadow-[0_0_15px_rgba(168,85,247,0.8)] scale-y-110' : 'bg-white/10 group-hover:bg-primary/50 group-hover:h-40'}`} />
                </div>

                {/* Side Column */}
                <div 
                    className={`w-full flex flex-col gap-6 transition-all duration-300 ${isResizing ? 'pointer-events-none' : ''}`}
                    style={isDesktop ? { width: `calc(${sideWidth}% - 12px)` } : {}}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => handleDropOnColumn(e, 'side')}
                >
                    {layout.side.map((id, index) => renderWidgetWrapper(id, 'side', index))}
                    {layout.side.length === 0 && (
                        <div className="border-2 border-dashed border-white/10 rounded-[2rem] flex items-center justify-center h-40 text-slate-500">
                            ابزارک‌ها را اینجا رها کنید
                        </div>
                    )}
                </div>
            </div>

            {/* Chart popup */}
            {chartPopup.visible && chartPopup.data && (
                <div id="chart-day-popup"
                    onMouseEnter={() => setPopupHovered(true)}
                    onMouseLeave={() => { setPopupHovered(false); setChartPopup(p => ({ ...p, visible: false })); }}
                    style={{ position: 'fixed', top: Math.min(chartPopup.y - 10, window.innerHeight - 340), left: Math.min(chartPopup.x + 16, window.innerWidth - 280), zIndex: 9999 }}
                    className="w-64 bg-[#13131f]/95 backdrop-blur-xl border border-purple-900/40 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.7)] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="px-5 py-4 border-b border-white/[0.06] bg-gradient-to-br from-white/[0.02] to-transparent">
                        <div className="flex items-center justify-between mb-3">
                            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                {new Date(chartPopup.data.date).toLocaleDateString('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' })}
                            </p>
                            <button onClick={() => { setChartPopup(p => ({ ...p, visible: false })); setPopupHovered(false); }}
                                className="w-6 h-6 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-500 hover:text-white transition-colors">
                                <X size={12} />
                            </button>
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] text-slate-400">مطالعه واقعی:</span>
                                <span className="text-sm font-black text-white">{chartPopup.data.minutes} دقیقه</span>
                            </div>
                        </div>
                    </div>
                    <div className="p-3 space-y-1">
                        <p className="text-[10px] text-slate-500 font-bold mb-2 px-2 flex items-center gap-1.5">
                            <CheckCircle size={10} className="text-emerald-500" /> جلسات تکمیل شده
                        </p>
                        {chartPopup.data.completed_sessions?.length > 0 ? (
                            chartPopup.data.completed_sessions.map((title, i) => {
                                const matched = stats.recent_completed.find(r => r.title === title);
                                return (
                                    <button key={i}
                                        onClick={() => { setChartPopup(p => ({ ...p, visible: false })); setPopupHovered(false); if (matched) onSessionClick({ course_id: matched.course_id, item_id: matched.id }); }}
                                        disabled={!matched}
                                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-2xl hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/20 text-right transition-all group disabled:opacity-40 disabled:cursor-default">
                                        <div className="w-5 h-5 shrink-0 rounded-lg bg-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <Play size={10} className="text-emerald-400" />
                                        </div>
                                        <span className="text-[11px] text-slate-200 group-hover:text-emerald-300 truncate transition-colors flex-1 text-right font-medium">{title}</span>
                                        {matched && <ChevronLeft size={12} className="text-slate-600 group-hover:text-emerald-400 shrink-0 transition-colors" />}
                                    </button>
                                );
                            })
                        ) : (
                            <div className="py-4 text-center">
                                <p className="text-[10px] text-slate-600 italic">جلسه‌ای در این روز تکمیل نشده</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
            {/* Full-Screen Obsidian Knowledge Graph Modal */}
            {isGraphFullscreen && (
                <KnowledgeGraphFullscreenModal
                    nodes={stats.knowledge_nodes || []}
                    selectedNode={selectedNode}
                    setSelectedNode={setSelectedNode}
                    onClose={() => setIsGraphFullscreen(false)}
                    onStartCourse={onStartSuggestedCourse}
                />
            )}

            {/* Widget management modal */}
            {isWidgetModalOpen && (
                <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[99999] p-4">
                    <div className="bg-[#12121f] border border-white/10 rounded-[2.5rem] p-6 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-white flex items-center gap-2">
                                <Settings size={20} className="text-primary" /> مدیریت و شخصی‌سازی ابزارک‌ها
                            </h3>
                            <button 
                                onClick={() => setIsWidgetModalOpen(false)} 
                                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>
                        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1 custom-scrollbar">
                            {ALL_WIDGETS.map(w => {
                                const isVisible = layout.main.includes(w.id) || layout.side.includes(w.id);
                                return (
                                    <div key={w.id} className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-colors" dir="rtl">
                                        <span className="text-xs font-semibold text-slate-200">{w.label}</span>
                                        <button 
                                            onClick={() => toggleWidgetVisibility(w.id)}
                                            className={`w-11 h-6 rounded-full transition-all relative focus:outline-none ${isVisible ? 'bg-primary' : 'bg-slate-700'}`}
                                        >
                                            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${isVisible ? 'right-6' : 'right-1'}`} />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                        <button 
                            onClick={() => setIsWidgetModalOpen(false)}
                            className="w-full mt-6 bg-primary hover:bg-primary-dark text-white font-bold py-3 rounded-2xl transition-all"
                        >
                            تایید و ذخیره چیدمان
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}


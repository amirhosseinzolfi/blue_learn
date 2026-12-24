const {
    Layout, Trophy, MoreVertical, Settings, Trash2,
    BarChart, BookOpen, ChevronRight, Clock, Play,
    CheckCircle, ChevronLeft, Zap, Bot, Loader2,
    RefreshCw, Copy, Sparkles, Maximize, Send, X,
    Star, Target, Flame, Lock
} = window.Icons;

// ── Chapter accordion in the sidebar ──────────────────────────────────────
function ChapterNav({ course, viewingItem, vColor, openChapters, setOpenChapters, onItemClick }) {
    const chapters = Object.entries(
        course.items.reduce((acc, item) => {
            const ch = item.chapter || 'سایر';
            if (!acc[ch]) acc[ch] = [];
            acc[ch].push(item); return acc;
        }, {})
    );
    return chapters.map(([chapter, items], cIdx) => {
        const isDone = items.every(i => i.is_completed);
        const isOpen = openChapters[chapter];
        return (
            <div key={chapter} className="shrink-0 rounded-2xl overflow-hidden flex flex-col border border-purple-900/15 bg-dark-lightest/30">
                <div onClick={() => setOpenChapters(p => ({ ...p, [chapter]: !p[chapter] }))}
                    className="p-3.5 px-4 cursor-pointer flex items-center justify-between transition-colors">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className={`flex items-center justify-center w-6 h-6 text-sm font-bold shrink-0 ${isDone ? 'text-green-400' : vColor.classes.text}`}>
                            {isDone ? <CheckCircle size={16} /> : cIdx + 1}
                        </span>
                        <span className="font-semibold text-[13px] truncate text-slate-200">{chapter}</span>
                    </div>
                    <ChevronLeft size={14} className={`text-slate-500 shrink-0 transition-transform duration-200 ${isOpen ? '-rotate-90' : ''}`} />
                </div>
                {isOpen && (
                    <div className="flex flex-col gap-0.5 px-3 pb-3">
                        {items.map((item, sIdx) => {
                            const isLocked = Boolean(item.is_locked);
                            return (
                                <div key={item.id} onClick={() => onItemClick(item)}
                                    title={isLocked ? 'برای باز شدن این جلسه، ابتدا آزمون جلسه قبلی را با حداقل نمره ۷۰٪ قبول شوید' : item.title}
                                    className={`py-2.5 px-2.5 rounded-xl text-xs font-medium transition-all flex items-center gap-2.5 ${
                                        isLocked
                                            ? 'text-slate-600 cursor-not-allowed opacity-70 hover:bg-white/[0.02]'
                                            : item.id === viewingItem?.id
                                                ? `${vColor.classes.text} cursor-pointer`
                                                : 'text-slate-400 hover:text-slate-300 hover:bg-white/[0.04] cursor-pointer'
                                    }`}>
                                    {isLocked ? (
                                        <Lock size={12} className="text-slate-500 shrink-0" />
                                    ) : item.is_completed ? (
                                        <CheckCircle size={12} className="text-green-500 shrink-0" />
                                    ) : (
                                        <span className={`w-4 text-center text-[10px] font-bold shrink-0 ${item.id === viewingItem?.id ? vColor.classes.text : 'text-slate-500'}`}>{sIdx + 1}</span>
                                    )}
                                    <span className="flex-1 leading-relaxed">{item.title}</span>
                                    {!isLocked && item.quiz_passed && (
                                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 shrink-0">
                                            {Math.round(item.best_quiz_score || 70)}%
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    });
}

// ── Roadmap (course outline view) ─────────────────────────────────────────
function CourseRoadmap({ course, sColor, onItemClick, viewingItem, batchGenState, onGenerateAll, onCancelGenerateAll }) {
    const totalItems = course.items.length;
    const completedCount = course.items.filter(i => i.is_completed).length;
    const ungeneratedCount = course.items.filter(i => !(i.content && i.content.trim())).length;
    const isBatchActiveHere = Boolean(batchGenState?.active && batchGenState?.courseId === course.id);

    // Find the next recommended lesson (first unlocked non-completed)
    const nextRecommended = course.items.find(i => !i.is_completed && !i.is_locked) || course.items.find(i => !i.is_locked);

    return (
        <div className={`bg-dark-lighter border ${sColor.classes.border} rounded-[2.5rem] p-6 md:p-12 shadow-[0_0_60px_rgba(0,0,0,0.6)] relative overflow-hidden`}>
            
            {/* Background decorative blurs using semantic color */}
            <div className={`absolute top-0 right-0 w-80 h-80 ${sColor.classes.glow} rounded-full blur-[120px] pointer-events-none opacity-20`} />
            <div className={`absolute bottom-0 left-0 w-96 h-96 ${sColor.classes.bgLight} rounded-full blur-[150px] pointer-events-none opacity-10`} />

            {/* Simplified Header + Optional Batch Generation Control */}
            <div className="flex flex-wrap items-center justify-between gap-5 mb-10 relative z-10">
                <div className="flex items-center gap-5">
                    <div className={`p-4 rounded-3xl ${sColor.classes.bgLight} shadow-xl border border-white/10 backdrop-blur-md`}>
                        <BookOpen className={sColor.classes.text} size={28} />
                    </div>
                    <div>
                        <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight">مسیر یادگیری هوشمند</h3>
                        <div className="flex flex-wrap items-center gap-3 mt-2">
                            <span className="text-sm text-slate-400 font-medium">سرفصل‌های این دوره آموزشی</span>
                            <div className="w-1 h-1 rounded-full bg-slate-600" />
                            <span className={`text-xs font-bold ${sColor.classes.text}`}>{totalItems} درس تخصصی</span>
                            {course.source_mode && course.source_mode !== 'ai' && (
                                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                                    {course.source_mode === 'strict_source' ? 'مبتنی بر منبع شخصی (وفادار)' : 'مبتنی بر منبع شخصی + تکمیل'}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {ungeneratedCount > 0 && onGenerateAll && !isBatchActiveHere && (
                    <button
                        type="button"
                        onClick={() => onGenerateAll(course.id)}
                        disabled={Boolean(batchGenState?.active)}
                        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r ${sColor.classes.from} ${sColor.classes.to} text-white text-xs font-bold shadow-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-45`}
                    >
                        <Sparkles size={15} />
                        <span>تولید یکجای همه جلسات ({ungeneratedCount} درس)</span>
                    </button>
                )}
            </div>

            {/* Live Batch Generation Progress Banner */}
            {isBatchActiveHere && (
                <div className="mb-10 p-5 rounded-3xl bg-primary/10 border border-primary/30 relative z-10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <Loader2 size={18} className="text-primary shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-white truncate">
                                    در حال تولید جلسه {batchGenState.index || 1} از {batchGenState.total || ungeneratedCount}: {batchGenState.currentTitle || '...'}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    هر جلسه بلافاصله ذخیره می‌شود؛ در صورت توقف نیز جلسات تولیدشده حفظ می‌شوند.
                                </p>
                            </div>
                        </div>
                        {onCancelGenerateAll && (
                            <button
                                type="button"
                                onClick={onCancelGenerateAll}
                                className="px-3.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-bold transition-colors shrink-0"
                            >
                                توقف تولید
                            </button>
                        )}
                    </div>
                    <div className="w-full h-2 rounded-full bg-black/30 overflow-hidden">
                        <div
                            className={`h-full bg-gradient-to-r ${sColor.classes.from} ${sColor.classes.to} transition-all duration-500`}
                            style={{ width: `${batchGenState.total ? Math.min(100, Math.round(((batchGenState.generated || 0) / batchGenState.total) * 100)) : 5}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Session Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 relative z-10">
                {course.items.map((item, idx) => {
                    const isActive = item.id === viewingItem?.id;
                    const isCompleted = item.is_completed;
                    const isLocked = Boolean(item.is_locked);
                    const isNext = !isLocked && nextRecommended && item.id === nextRecommended.id;
                    
                    return (
                        <div key={item.id} onClick={() => onItemClick(item)}
                            className={`group relative p-8 rounded-[2.5rem] border transition-all duration-500 overflow-hidden flex flex-col min-h-[220px]
                                ${isLocked
                                    ? 'bg-dark/40 border-white/[0.04] opacity-65 cursor-not-allowed hover:border-amber-500/20'
                                    : isCompleted 
                                        ? 'bg-green-500/[0.02] border-green-500/10 hover:border-green-500/30 cursor-pointer' 
                                        : isNext
                                            ? `bg-dark-lightest/40 ${sColor.classes.border} shadow-[0_20px_50px_rgba(0,0,0,0.4)] scale-[1.03] ring-1 ring-primary/30 cursor-pointer`
                                            : `bg-dark-lightest/15 border-white/5 hover:bg-dark-lightest/30 ${sColor.classes.hoverBorder} hover:shadow-2xl cursor-pointer`
                                }`}>
                            
                            {/* Visual Accents & Gamification Glows */}
                            {isNext && <div className={`absolute -top-10 -right-10 w-32 h-32 ${sColor.classes.glow} rounded-full blur-[60px] opacity-40 animate-pulse`} />}
                            
                            <div className="relative z-10 flex flex-col h-full">
                                {/* Top Badges Section */}
                                <div className="flex justify-between items-center mb-6">
                                    <div className="flex flex-col gap-1">
                                        <span className={`text-[9px] font-black uppercase tracking-[0.2em] opacity-60
                                            ${isLocked ? 'text-slate-500' : isCompleted ? 'text-green-500' : sColor.classes.text}`}>
                                            {item.chapter || 'بخش اصلی'}
                                        </span>
                                        <div className={`h-0.5 w-6 rounded-full transition-all duration-500 group-hover:w-12
                                            ${isLocked ? 'bg-slate-600/40' : isCompleted ? 'bg-green-500/40' : `bg-gradient-to-r ${sColor.classes.from} to-transparent opacity-50`}`} />
                                    </div>
                                    
                                    <div className="flex items-center gap-2">
                                        {isLocked && (
                                            <div className="bg-slate-800/80 text-slate-400 px-2.5 py-1 rounded-full text-[9px] font-bold border border-white/10 flex items-center gap-1">
                                                <Lock size={10} /> قفل‌شده
                                            </div>
                                        )}
                                        {!isLocked && item.best_quiz_score !== null && item.best_quiz_score !== undefined && (
                                            <div className={`px-2.5 py-1 rounded-full text-[9px] font-bold border ${
                                                item.quiz_passed
                                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                                            }`}>
                                                آزمون: {Math.round(item.best_quiz_score)}%
                                            </div>
                                        )}
                                        {isNext && (
                                            <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-[9px] font-bold border border-primary/20 flex items-center gap-1.5 animate-bounce-subtle">
                                                <Target size={10} /> پیشنهاد بعدی
                                            </div>
                                        )}
                                        {!isLocked && isCompleted && (
                                            <div className="bg-green-500/10 text-green-500 p-1.5 rounded-full border border-green-500/20">
                                                <CheckCircle size={14} />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Main Session Title */}
                                <h4 className={`text-lg font-bold leading-[1.6] mb-3 flex-1 transition-all duration-300
                                    ${isLocked ? 'text-slate-500' : isCompleted ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-100 group-hover:text-white'}
                                    ${isEnglish(item.title) ? 'ltr-content' : ''}`}>
                                    {item.title}
                                </h4>
                                
                                {/* Session Description */}
                                {item.description && (
                                    <p className={`text-xs text-slate-400 leading-relaxed mb-4 line-clamp-2 ${isEnglish(item.description) ? 'ltr-content' : ''}`}>
                                        {item.description}
                                    </p>
                                )}
                                


                                {/* Gamified Footer Section */}
                                <div className="mt-auto pt-6 border-t border-white/5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-3">
                                        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-dark/40 border border-white/5`}>
                                            <Star size={10} className={isCompleted ? 'text-yellow-500' : 'text-slate-500'} fill={isCompleted ? 'currentColor' : 'none'} />
                                            <span className="text-[10px] font-mono font-bold text-slate-400">10 XP</span>
                                        </div>
                                        {item.study_time > 0 && (
                                            <div className="flex items-center gap-1.5 opacity-50">
                                                <Clock size={11} className="text-slate-500" />
                                                <span className="text-[10px] font-mono text-slate-500">{Math.round(item.study_time / 60)}m</span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="flex items-center gap-3">
                                        {isLocked ? (
                                            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-slate-400">
                                                <Lock size={11} />
                                                <span className="text-[10px] font-bold">قبولی آزمون قبل (۷۰٪+)</span>
                                            </div>
                                        ) : !isCompleted ? (
                                            <div className={`flex items-center gap-1.5 px-4 py-1.5 rounded-2xl transition-all duration-300
                                                ${isNext 
                                                    ? `bg-gradient-to-r ${sColor.classes.from} ${sColor.classes.to} text-white shadow-lg` 
                                                    : 'bg-white/5 text-slate-400 group-hover:bg-primary/10 group-hover:text-primary'}`}>
                                                <span className="text-[10px] font-bold uppercase tracking-tight">
                                                    {item.content ? 'شروع یادگیری' : 'تولید درس'}
                                                </span>
                                                <Play size={10} fill="currentColor" className="rotate-180" />
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1.5 px-3 py-1 bg-green-500/5 rounded-full opacity-60">
                                                <Flame size={12} className="text-green-500" />
                                                <span className="text-[9px] font-bold text-green-500 uppercase">کامل شد</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

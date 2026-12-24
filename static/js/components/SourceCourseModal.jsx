// ─── Source-Grounded Course Creation Wizard Modal ────────────────────────────
function SourceCourseModal({ onClose, onCourseCreated, autoGenerateSessionCovers }) {
    const { useState, useRef } = React;
    const {
        X, FileText, Sparkles, Loader2, CheckCircle, Trash2,
        ChevronLeft, ChevronRight, Layers, BookOpen, BarChart, Clock, Palette, Zap, Globe, Video
    } = window.Icons;

    const ALLOWED_EXTS = ['.pdf', '.docx', '.txt', '.md', '.markdown'];
    const MAX_FILES = 10;
    const MAX_MB = 25;

    // Wizard step: 1 = Input Sources, 2 = Options, 3 = Review Outline
    const [step, setStep] = useState(1);

    // Step 1 state
    const [files, setFiles] = useState([]);
    const [rawText, setRawText] = useState('');
    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const [extractPreview, setExtractPreview] = useState(null);
    const [isExtracting, setIsExtracting] = useState(false);

    // Step 2 state
    const [sourceMode, setSourceMode] = useState('strict_source'); // strict_source | enriched_source
    const [level, setLevel] = useState('default');
    const [learningStyle, setLearningStyle] = useState('default');
    const [durationSessions, setDurationSessions] = useState(0);
    const [customInstructions, setCustomInstructions] = useState('');
    const [color, setColor] = useState('purple');

    // Step 3 state (draft outline returned from /analyze)
    const [draft, setDraft] = useState(null);
    const [generateAllAfterCreate, setGenerateAllAfterCreate] = useState(false);
    const [publishGlobally, setPublishGlobally] = useState(false);
    const [expandedMediaKey, setExpandedMediaKey] = useState(null);

    // Common status
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    const fileInputRef = useRef(null);

    const formatSize = (bytes) => {
        if (!bytes) return '0 KB';
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const addFiles = (incomingList) => {
        setError('');
        setExtractPreview(null);
        const list = Array.from(incomingList || []);
        const valid = [];
        for (const f of list) {
            const lower = (f.name || '').toLowerCase();
            const extOk = ALLOWED_EXTS.some(ext => lower.endsWith(ext));
            if (!extOk) {
                setError(`فرمت فایل «${f.name}» پشتیبانی نمی‌شود. فرمت‌های مجاز: PDF, DOCX, TXT, MD`);
                continue;
            }
            if (f.size > MAX_MB * 1024 * 1024) {
                setError(`حجم فایل «${f.name}» بیشتر از ${MAX_MB} مگابایت است.`);
                continue;
            }
            valid.push(f);
        }
        setFiles(prev => {
            const merged = [...prev];
            for (const f of valid) {
                if (merged.length >= MAX_FILES) {
                    setError(`حداکثر ${MAX_FILES} فایل قابل بارگذاری است.`);
                    break;
                }
                if (!merged.some(x => x.name === f.name && x.size === f.size)) {
                    merged.push(f);
                }
            }
            return merged;
        });
    };

    const removeFile = (idx) => {
        setFiles(prev => prev.filter((_, i) => i !== idx));
        setExtractPreview(null);
    };

    const buildFormData = (includeOptions = false) => {
        const fd = new FormData();
        files.forEach(f => fd.append('files', f));
        fd.append('raw_text', rawText || '');
        if (includeOptions) {
            fd.append('source_mode', sourceMode);
            fd.append('level', level);
            fd.append('duration_sessions', String(durationSessions || 0));
            fd.append('learning_style', learningStyle);
            fd.append('custom_instructions', customInstructions || '');
        }
        return fd;
    };

    const hasInput = files.length > 0 || rawText.trim().length >= 80;

    const handleExtractPreview = async () => {
        if (!files.length && !rawText.trim()) {
            setError('ابتدا فایل آپلود کنید یا متن خود را وارد نمایید.');
            return;
        }
        setError('');
        setIsExtracting(true);
        try {
            const res = await api.extractSourcePreview(buildFormData(false));
            setExtractPreview(res);
        } catch (err) {
            setError(err?.response?.data?.detail || 'خطا در استخراج متن از فایل‌ها.');
        } finally {
            setIsExtracting(false);
        }
    };

    const handleGoToStep2 = () => {
        setError('');
        if (!files.length && rawText.trim().length < 80) {
            setError('لطفاً حداقل یک فایل انتخاب کنید یا متنی با حداقل ۸۰ کاراکتر وارد نمایید.');
            return;
        }
        setStep(2);
    };

    const handleAnalyze = async () => {
        setError('');
        setIsAnalyzing(true);
        try {
            const res = await api.analyzeSourceCourse(buildFormData(true));
            setDraft(res);
            setStep(3);
        } catch (err) {
            const msg = err?.response?.data?.detail || 'خطا در تحلیل محتوا و ساخت سرفصل‌ها. لطفاً کلید API و متن منبع را بررسی کنید.';
            setError(msg);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const updateDraftCourseField = (field, value) => {
        setDraft(prev => prev ? ({
            ...prev,
            course_data: { ...prev.course_data, [field]: value }
        }) : prev);
    };

    const updateChapterTitle = (chIdx, value) => {
        setDraft(prev => {
            if (!prev) return prev;
            const chapters = prev.course_data.chapters.map((ch, idx) =>
                idx === chIdx ? { ...ch, title: value } : ch
            );
            return { ...prev, course_data: { ...prev.course_data, chapters } };
        });
    };

    const updateSessionField = (chIdx, sIdx, field, value) => {
        setDraft(prev => {
            if (!prev) return prev;
            const chapters = prev.course_data.chapters.map((ch, cI) => {
                if (cI !== chIdx) return ch;
                return {
                    ...ch,
                    sessions: ch.sessions.map((s, si) => si === sIdx ? { ...s, [field]: value } : s)
                };
            });
            return { ...prev, course_data: { ...prev.course_data, chapters } };
        });
    };

    const deleteSession = (chIdx, sIdx) => {
        setDraft(prev => {
            if (!prev) return prev;
            const chapters = prev.course_data.chapters
                .map((ch, cI) => {
                    if (cI !== chIdx) return ch;
                    return { ...ch, sessions: ch.sessions.filter((_, si) => si !== sIdx) };
                })
                .filter(ch => ch.sessions.length > 0);
            return { ...prev, course_data: { ...prev.course_data, chapters } };
        });
    };

    const handleConfirmCreate = async () => {
        if (!draft?.course_data) return;
        const cd = draft.course_data;
        const totalSessions = (cd.chapters || []).reduce((sum, ch) => sum + (ch.sessions?.length || 0), 0);
        if (!cd.title?.trim()) {
            setError('عنوان دوره نمی‌تواند خالی باشد.');
            return;
        }
        if (totalSessions === 0) {
            setError('دوره باید حداقل یک جلسه داشته باشد.');
            return;
        }

        setError('');
        setIsSaving(true);
        try {
            const payload = {
                title: cd.title,
                short_title: cd.short_title || cd.title,
                level: cd.level || 'متوسط',
                total_estimated_hours: cd.total_estimated_hours || Math.max(1, Math.round(totalSessions / 2)),
                target_user_summary: cd.target_user_summary || '',
                course_goal: cd.course_goal || '',
                course_description: cd.course_description || '',
                learning_outcomes: cd.learning_outcomes || [],
                prerequisites: cd.prerequisites || [],
                chapters: cd.chapters,
                source_mode: draft.source_mode || sourceMode,
                sources: draft.sources || [],
                chunks: draft.chunks || [],
                color,
                generate_cover: Boolean(autoGenerateSessionCovers),
                is_published: Boolean(publishGlobally),
            };
            const created = await api.confirmSourceCourse(payload);
            if (onCourseCreated) {
                onCourseCreated(created, generateAllAfterCreate);
            }
        } catch (err) {
            setError(err?.response?.data?.detail || 'خطا در ذخیره دوره جدید.');
        } finally {
            setIsSaving(false);
        }
    };

    const totalDraftSessions = draft?.course_data?.chapters
        ? draft.course_data.chapters.reduce((acc, ch) => acc + (ch.sessions?.length || 0), 0)
        : 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/90 backdrop-blur-md p-3 sm:p-5" dir="rtl">
            <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-dark-lighter border border-purple-500/20 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden">

                {/* Header */}
                <div className="px-6 py-4 border-b border-white/[0.06] bg-black/20 flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                            <FileText size={20} />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-extrabold text-white truncate">ساخت دوره از محتوای خودم</h2>
                            <p className="text-[11px] text-slate-400 truncate">جزوه، PDF، فایل Word یا یادداشت خود را به یک دوره تعاملی تبدیل کنید</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isAnalyzing || isSaving}
                        className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors disabled:opacity-40"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Stepper */}
                <div className="px-6 py-3 bg-white/[0.015] border-b border-white/[0.05] flex items-center justify-center gap-2 sm:gap-4 text-xs shrink-0">
                    {[
                        { n: 1, label: '۱. بارگذاری محتوا' },
                        { n: 2, label: '۲. تنظیمات دوره' },
                        { n: 3, label: '۳. بررسی و تایید سرفصل' },
                    ].map((s, idx) => (
                        <React.Fragment key={s.n}>
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold transition-all ${
                                step === s.n
                                    ? 'bg-primary/20 text-primary border border-primary/35'
                                    : step > s.n
                                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                                        : 'text-slate-500'
                            }`}>
                                {step > s.n && <CheckCircle size={13} />}
                                <span>{s.label}</span>
                            </div>
                            {idx < 2 && <div className="w-6 h-px bg-white/10 hidden sm:block" />}
                        </React.Fragment>
                    ))}
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs font-medium flex items-center justify-between gap-3 shrink-0">
                        <span className="leading-relaxed">{error}</span>
                        <button type="button" onClick={() => setError('')} className="text-rose-300 hover:text-white shrink-0"><X size={14} /></button>
                    </div>
                )}

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">

                    {/* ── STEP 1: Sources ── */}
                    {step === 1 && (
                        <>
                            {/* Drop Zone */}
                            <div
                                onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
                                onDragLeave={() => setIsDraggingOver(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDraggingOver(false);
                                    addFiles(e.dataTransfer.files);
                                }}
                                onClick={() => fileInputRef.current?.click()}
                                className={`border-2 border-dashed rounded-3xl p-7 text-center cursor-pointer transition-all ${
                                    isDraggingOver
                                        ? 'border-primary bg-primary/10'
                                        : 'border-purple-500/25 hover:border-primary/50 bg-dark-lightest/25 hover:bg-dark-lightest/40'
                                }`}
                            >
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    multiple
                                    accept=".pdf,.docx,.txt,.md,.markdown"
                                    onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
                                    className="hidden"
                                />
                                <div className="w-12 h-12 mx-auto rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary mb-3">
                                    <FileText size={24} />
                                </div>
                                <p className="text-sm font-bold text-white mb-1">فایل‌های خود را اینجا بکشید و رها کنید یا کلیک کنید</p>
                                <p className="text-xs text-slate-400">پشتیبانی از PDF، Word (.docx)، Markdown (.md) و فایل متنی (.txt) — حداکثر ۱۰ فایل</p>
                            </div>

                            {/* Selected Files List */}
                            {files.length > 0 && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-300">فایل‌های انتخاب‌شده ({files.length})</span>
                                        <button
                                            type="button"
                                            onClick={handleExtractPreview}
                                            disabled={isExtracting}
                                            className="text-[11px] font-bold text-primary hover:text-purple-300 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                                        >
                                            {isExtracting ? <Loader2 size={12} /> : <BookOpen size={12} />}
                                            <span>تست و پیش‌نمایش استخراج متن</span>
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {files.map((f, idx) => (
                                            <div key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 bg-dark-lightest/50 border border-white/[0.07] rounded-xl px-3.5 py-2.5">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <FileText size={16} className="text-primary shrink-0" />
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-slate-200 truncate">{f.name}</p>
                                                        <p className="text-[10px] text-slate-500">{formatSize(f.size)}</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFile(idx)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Extraction Preview Box */}
                            {extractPreview && (
                                <div className="p-4 rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/25 space-y-2.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                                            <CheckCircle size={14} /> استخراج متن با موفقیت انجام شد
                                        </span>
                                        <span className="text-slate-300 font-mono text-[11px]">
                                            {extractPreview.total_chars.toLocaleString()} کاراکتر · {extractPreview.total_chunks} بخش
                                        </span>
                                    </div>
                                    {extractPreview.sources?.map((s, i) => (
                                        <div key={i} className="p-3 rounded-xl bg-black/25 border border-white/[0.05] space-y-1">
                                            <div className="flex items-center justify-between text-[11px]">
                                                <span className="font-bold text-slate-200">{s.filename}</span>
                                                <span className="text-slate-400">{s.char_count.toLocaleString()} کاراکتر</span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3 whitespace-pre-line">{s.preview}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Raw Text Paste Area */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold text-slate-300">یا متن، جزوه یا یادداشت خود را مستقیماً اینجا وارد کنید</label>
                                    <span className="text-[11px] text-slate-500 font-mono">{rawText.trim().length.toLocaleString()} کاراکتر</span>
                                </div>
                                <textarea
                                    rows="7"
                                    value={rawText}
                                    onChange={(e) => { setRawText(e.target.value); setExtractPreview(null); }}
                                    placeholder="متن مقاله، جزوه، سرفصل‌های خام یا یادداشت‌های خود را اینجا Paste کنید (می‌توانید همزمان هم فایل آپلود کنید و هم متن اضافه کنید)..."
                                    className="w-full bg-dark-lightest/45 border border-white/10 focus:border-primary/50 rounded-2xl p-4 text-xs sm:text-sm text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-slate-500 resize-y"
                                />
                            </div>
                        </>
                    )}

                    {/* ── STEP 2: Options ── */}
                    {step === 2 && (
                        <>
                            {isAnalyzing ? (
                                <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                                    <div className="relative w-16 h-16">
                                        <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                                        <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" />
                                        <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary" size={22} />
                                    </div>
                                    <h3 className="text-base font-bold text-white">در حال تحلیل محتوای شما و طراحی سرفصل‌ها...</h3>
                                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                                        هوش مصنوعی در حال خواندن منابع شما، بخش‌بندی مفاهیم و نگاشت دقیق هر جلسه به تکه‌های مرتبط متن شماست. برای فایل‌های حجیم ممکن است ۲۰ تا ۶۰ ثانیه زمان ببرد.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    {/* Source Fidelity Mode */}
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-bold text-slate-200 block">میزان وفاداری به محتوای شما</label>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setSourceMode('strict_source')}
                                                className={`text-right p-4 rounded-2xl border transition-all ${
                                                    sourceMode === 'strict_source'
                                                        ? 'bg-primary/15 border-primary/50 shadow-[0_0_25px_rgba(168,85,247,0.15)]'
                                                        : 'bg-dark-lightest/35 border-white/[0.07] hover:border-white/15'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-sm font-bold text-white">وفادار به منبع (فقط از محتوای خودم)</span>
                                                    {sourceMode === 'strict_source' && <CheckCircle size={16} className="text-primary" />}
                                                </div>
                                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                                    دروس دقیقاً بر اساس اطلاعات داخل متن شما ساختاردهی و آموزش داده می‌شوند و مطالب خارج از منبع اضافه نمی‌شود. مناسب جزوه و امتحان.
                                                </p>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setSourceMode('enriched_source')}
                                                className={`text-right p-4 rounded-2xl border transition-all ${
                                                    sourceMode === 'enriched_source'
                                                        ? 'bg-primary/15 border-primary/50 shadow-[0_0_25px_rgba(168,85,247,0.15)]'
                                                        : 'bg-dark-lightest/35 border-white/[0.07] hover:border-white/15'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-sm font-bold text-white">منبع + تکمیل آموزشی</span>
                                                    {sourceMode === 'enriched_source' && <CheckCircle size={16} className="text-primary" />}
                                                </div>
                                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                                    محتوای شما ستون فقرات اصلی است اما هوش مصنوعی برای یادگیری عمیق‌تر، مثال ملموس، توضیح ساده‌تر و تمرین عملی اضافه می‌کند.
                                                </p>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Grid of Preferences */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                                                <BarChart size={13} className="text-primary" /> سطح دوره
                                            </label>
                                            <select
                                                value={level}
                                                onChange={(e) => setLevel(e.target.value)}
                                                className="w-full bg-[#1d1a2b] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-primary"
                                            >
                                                <option value="default">انتخاب هوشمند از متن</option>
                                                <option value="beginner">مقدماتی</option>
                                                <option value="intermediate">متوسط</option>
                                                <option value="advanced">پیشرفته</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                                                <BookOpen size={13} className="text-primary" /> سبک یادگیری
                                            </label>
                                            <select
                                                value={learningStyle}
                                                onChange={(e) => setLearningStyle(e.target.value)}
                                                className="w-full bg-[#1d1a2b] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-primary"
                                            >
                                                <option value="default">انتخاب هوشمند</option>
                                                <option value="practical">عملی و پروژه‌محور</option>
                                                <option value="theoretical">تئوری و مفهومی</option>
                                                <option value="visual">ساختاری و خلاصه‌محور</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                                                <Clock size={13} className="text-primary" /> تعداد جلسات پیشنهادی
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="30"
                                                value={durationSessions || ''}
                                                placeholder="هوشمند (خودکار)"
                                                onChange={(e) => {
                                                    const v = parseInt(e.target.value, 10);
                                                    setDurationSessions(isNaN(v) ? 0 : Math.max(0, Math.min(30, v)));
                                                }}
                                                className="w-full bg-[#1d1a2b] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-primary placeholder:text-slate-500"
                                            />
                                        </div>
                                    </div>

                                    {/* Custom Instructions */}
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-slate-300">دستورالعمل اختصاصی (اختیاری)</label>
                                        <textarea
                                            rows="3"
                                            value={customInstructions}
                                            onChange={(e) => setCustomInstructions(e.target.value)}
                                            placeholder="مثلاً: روی نکات امتحانی و فرمول‌ها تمرکز کن / هر فصل را به جلسات کوتاه‌تر تقسیم کن / زبان دوره انگلیسی باشد..."
                                            className="w-full bg-dark-lightest/45 border border-white/10 focus:border-primary/50 rounded-2xl p-3.5 text-xs text-slate-100 leading-relaxed focus:outline-none placeholder:text-slate-500 resize-none"
                                        />
                                    </div>

                                    {/* Theme Color */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                                            <Palette size={13} className="text-primary" /> رنگ تم دوره
                                        </label>
                                        <div className="flex flex-wrap gap-2">
                                            {COURSE_COLORS.map(c => (
                                                <button
                                                    key={c.name}
                                                    type="button"
                                                    onClick={() => setColor(c.name)}
                                                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${
                                                        color === c.name
                                                            ? 'border-white/40 bg-white/10 text-white'
                                                            : 'border-white/5 bg-white/[0.02] text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.hex }} />
                                                    <span>{c.label}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </>
                    )}

                    {/* ── STEP 3: Review & Edit Outline ── */}
                    {step === 3 && draft?.course_data && (
                        <>
                            {/* Stats Banner */}
                            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-primary/10 border border-primary/25 text-xs">
                                <div className="flex flex-wrap items-center gap-3 text-slate-200">
                                    <span className="font-bold text-primary flex items-center gap-1.5">
                                        <Layers size={14} /> {draft.course_data.chapters?.length || 0} فصل · {totalDraftSessions} جلسه
                                    </span>
                                    <span className="text-slate-500">|</span>
                                    <span>{draft.stats?.total_chunks || 0} بخش منبع نگاشت‌شده</span>
                                    <span className="text-slate-500">|</span>
                                    <span>{(draft.stats?.total_chars || 0).toLocaleString()} کاراکتر</span>
                                </div>
                                <span className="px-2.5 py-1 rounded-lg bg-black/30 text-[11px] font-bold text-purple-200">
                                    {draft.stats?.strategy === 'map_reduce' ? 'تحلیل چندمرحله‌ای (سند حجیم)' : 'تحلیل مستقیم کامل'}
                                </span>
                            </div>

                            {/* Editable Course Metadata */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">عنوان کامل دوره</label>
                                    <input
                                        type="text"
                                        value={draft.course_data.title || ''}
                                        onChange={(e) => updateDraftCourseField('title', e.target.value)}
                                        className="w-full bg-dark-lightest/50 border border-white/10 focus:border-primary rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-300">عنوان کوتاه</label>
                                    <input
                                        type="text"
                                        value={draft.course_data.short_title || ''}
                                        onChange={(e) => updateDraftCourseField('short_title', e.target.value)}
                                        className="w-full bg-dark-lightest/50 border border-white/10 focus:border-primary rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-slate-300">توضیحات دوره</label>
                                <textarea
                                    rows="2"
                                    value={draft.course_data.course_description || ''}
                                    onChange={(e) => updateDraftCourseField('course_description', e.target.value)}
                                    className="w-full bg-dark-lightest/50 border border-white/10 focus:border-primary rounded-xl p-3 text-xs text-slate-200 leading-relaxed focus:outline-none resize-none"
                                />
                            </div>

                            {/* Chapters & Sessions Review */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-bold text-slate-300">سرفصل‌های استخراج‌شده (قابل ویرایش قبل از ساخت نهایی)</h3>
                                {(draft.course_data.chapters || []).map((ch, chIdx) => (
                                    <div key={ch.chapter_id || chIdx} className="p-4 rounded-2xl bg-dark-lightest/35 border border-white/[0.07] space-y-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-6 h-6 rounded-lg bg-primary/20 text-primary text-xs font-extrabold flex items-center justify-center shrink-0">
                                                {chIdx + 1}
                                            </span>
                                            <input
                                                type="text"
                                                value={ch.title || ''}
                                                onChange={(e) => updateChapterTitle(chIdx, e.target.value)}
                                                className="flex-1 bg-transparent border-b border-white/10 focus:border-primary pb-1 text-sm font-bold text-white focus:outline-none"
                                            />
                                        </div>

                                        <div className="space-y-2 pr-4">
                                            {(ch.sessions || []).map((s, sIdx) => {
                                                const mediaKey = `${chIdx}-${sIdx}`;
                                                const isMediaOpen = expandedMediaKey === mediaKey;
                                                const mediaCount = (s.media || []).length;
                                                return (
                                                    <div key={s.session_id || sIdx} className="p-3 rounded-xl bg-black/25 border border-white/[0.05] space-y-2.5">
                                                        <div className="flex items-start gap-2.5">
                                                            <span className="text-[11px] font-mono text-slate-500 mt-1 shrink-0">{sIdx + 1}.</span>
                                                            <div className="flex-1 space-y-1.5 min-w-0">
                                                                <input
                                                                    type="text"
                                                                    value={s.title || ''}
                                                                    onChange={(e) => updateSessionField(chIdx, sIdx, 'title', e.target.value)}
                                                                    className="w-full bg-transparent text-xs font-bold text-slate-100 focus:outline-none border-b border-transparent focus:border-primary/40 pb-0.5"
                                                                />
                                                                {s.description && (
                                                                    <p className="text-[11px] text-slate-400 leading-relaxed">{s.description}</p>
                                                                )}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => setExpandedMediaKey(isMediaOpen ? null : mediaKey)}
                                                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-md border shrink-0 transition-colors ${
                                                                    mediaCount > 0 || isMediaOpen
                                                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                                                        : 'bg-white/[0.04] text-slate-300 border-white/10 hover:text-primary'
                                                                }`}
                                                                title="افزودن ویدیو یا تصویر به این جلسه"
                                                            >
                                                                <Video size={11} />
                                                                <span>{mediaCount > 0 ? `${mediaCount} رسانه` : 'ویدیو/عکس'}</span>
                                                            </button>
                                                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/15 text-purple-200 border border-primary/20 shrink-0">
                                                                {(s.source_chunk_indices || []).length} بخش منبع
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => deleteSession(chIdx, sIdx)}
                                                                title="حذف جلسه"
                                                                className="text-slate-500 hover:text-rose-400 p-1 rounded-lg transition-colors shrink-0"
                                                            >
                                                                <Trash2 size={13} />
                                                            </button>
                                                        </div>
                                                        {isMediaOpen && (
                                                            <DraftSessionMediaEditor
                                                                media={s.media || []}
                                                                onChange={(m) => updateSessionField(chIdx, sIdx, 'media', m)}
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Publish Globally Toggle */}
                            <label className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/25 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={publishGlobally}
                                    onChange={(e) => setPublishGlobally(e.target.checked)}
                                    className="w-4 h-4 mt-0.5 accent-emerald-500 rounded cursor-pointer"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                        <Globe size={13} className="text-emerald-400" />
                                        انتشار عمومی دوره برای همه کاربران
                                    </span>
                                    <p className="text-[11px] text-slate-400 leading-relaxed">
                                        دوره به‌همراه ویدیوها و تصاویر هر جلسه در «دوره‌های عمومی» برای همه کاربران قابل مشاهده و ثبت‌نام می‌شود.
                                    </p>
                                </div>
                            </label>

                            {/* Optional Batch Generation Toggle */}
                            <label className="flex items-start gap-3 p-4 rounded-2xl bg-indigo-500/[0.07] border border-indigo-500/20 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={generateAllAfterCreate}
                                    onChange={(e) => setGenerateAllAfterCreate(e.target.checked)}
                                    className="w-4 h-4 mt-0.5 accent-primary rounded cursor-pointer"
                                />
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                        <Zap size={13} className="text-amber-400" />
                                        تولید خودکار محتوای همه جلسات بلافاصله پس از ساخت دوره
                                    </span>
                                    <p className="text-[11px] text-slate-400 leading-relaxed">
                                        اگر تیک نزنید، دوره فوراً ساخته می‌شود و محتوای هر جلسه هنگام باز کردن آن (یا با دکمه «تولید یکجا» داخل صفحه دوره) تولید خواهد شد.
                                    </p>
                                </div>
                            </label>
                        </>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="px-6 py-4 border-t border-white/[0.06] bg-black/20 flex items-center justify-between gap-3 shrink-0">
                    {step === 1 && (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors"
                            >
                                انصراف
                            </button>
                            <button
                                type="button"
                                onClick={handleGoToStep2}
                                disabled={!hasInput}
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-lg shadow-primary/20"
                            >
                                <span>مرحله بعد: تنظیمات</span>
                                <ChevronLeft size={16} />
                            </button>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <button
                                type="button"
                                onClick={() => setStep(1)}
                                disabled={isAnalyzing}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors disabled:opacity-40"
                            >
                                <ChevronRight size={15} /> بازگشت به محتوا
                            </button>
                            <button
                                type="button"
                                onClick={handleAnalyze}
                                disabled={isAnalyzing}
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-lg shadow-primary/25"
                            >
                                {isAnalyzing ? (
                                    <><Loader2 size={15} /> در حال تحلیل منبع...</>
                                ) : (
                                    <><Sparkles size={15} /> تحلیل محتوا و طراحی سرفصل</>
                                )}
                            </button>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <button
                                type="button"
                                onClick={() => setStep(2)}
                                disabled={isSaving}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors disabled:opacity-40"
                            >
                                <ChevronRight size={15} /> بازگشت به تنظیمات
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmCreate}
                                disabled={isSaving || totalDraftSessions === 0}
                                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 disabled:opacity-45 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
                            >
                                {isSaving ? (
                                    <><Loader2 size={15} /> در حال ذخیره دوره...</>
                                ) : (
                                    <><CheckCircle size={15} /> تایید و ساخت دوره ({totalDraftSessions} جلسه)</>
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

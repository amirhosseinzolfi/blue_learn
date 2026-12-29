function CourseExercisesView({ course, onBack, onOpenProfile, onOpenSettings, showToast, onStatsUpdated }) {
    const { useState, useEffect, useRef } = React;
    const {
        ChevronRight, Sparkles, CheckCircle, Loader2, Trophy, FileText, Target,
        Award, Send, RefreshCw, Maximize, Minimize, Layers, User, Settings, ChevronDown, ChevronUp, X
    } = window.Icons;

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [deptFilter, setDeptFilter] = useState('');
    const [selectedExId, setSelectedExId] = useState(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Iframe state
    const iframeRef = useRef(null);
    const [iframeUrl, setIframeUrl] = useState('');
    const [htmlLoading, setHtmlLoading] = useState(false);
    const [htmlError, setHtmlError] = useState('');

    // Clean, single-panel answer upload & submission state
    const [answerText, setAnswerText] = useState('');
    const [uploadedFileName, setUploadedFileName] = useState('');
    const [uploadedFileText, setUploadedFileText] = useState('');
    const [parsingFile, setParsingFile] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [stepPrompts, setStepPrompts] = useState({ '1': '', '2': '', '3': '', '4': '' });
    const [showStepPrompts, setShowStepPrompts] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [justSubmittedNotice, setJustSubmittedNotice] = useState('');
    const [regrading, setRegrading] = useState(false);
    const answerFileRef = useRef(null);

    const loadExercises = async (overrideDept = null, silent = false) => {
        if (!silent) setLoading(true);
        try {
            const res = await api.fetchCourseExercises(course.id, overrideDept || undefined);
            setData(res);
            const list = res.exercises || [];
            if (list.length > 0) {
                setSelectedExId(prev => (prev && list.some(x => x.id === prev) ? prev : list[0].id));
            } else {
                setSelectedExId(null);
            }
        } catch (err) {
            console.error(err);
            if (showToast) showToast(err?.response?.data?.detail || 'خطا در دریافت تمرین‌های دوره', 'error');
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        if (course?.id) loadExercises(deptFilter || null);
    }, [course?.id, deptFilter]);

    const exercises = data?.exercises || [];
    const activeEx = exercises.find(e => e.id === selectedExId) || exercises[0] || null;
    const latestSub = activeEx?.latest_submission || null;

    // Load authenticated simplified HTML into a same-origin Blob URL for the iframe
    useEffect(() => {
        let cancelled = false;
        let objectUrl = '';
        if (!course?.id || !activeEx?.id) {
            setIframeUrl('');
            return;
        }
        setHtmlLoading(true);
        setHtmlError('');
        api.fetchCourseExerciseHtml(course.id, activeEx.id)
            .then((html) => {
                if (cancelled) return;
                const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                objectUrl = URL.createObjectURL(blob);
                setIframeUrl(objectUrl);
            })
            .catch((err) => {
                if (cancelled) return;
                setHtmlError(err?.message || 'خطا در بارگذاری تمرین');
                setIframeUrl('');
            })
            .finally(() => {
                if (!cancelled) setHtmlLoading(false);
            });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [course?.id, activeEx?.id]);

    const readPromptsFromWorkbook = () => {
        if (!activeEx?.id) return { '1': '', '2': '', '3': '', '4': '' };
        const exId = activeEx.id;
        let doc = null;
        try {
            doc = iframeRef.current?.contentDocument || iframeRef.current?.contentWindow?.document || null;
        } catch {
            doc = null;
        }
        const collected = { ...stepPrompts };
        ['1', '2', '3', '4'].forEach((k) => {
            const fromDom = (doc?.getElementById(`w${k}`)?.value || '').trim();
            const fromLs = (localStorage.getItem(`kr-${exId}-w${k}`) || '').trim();
            const best = fromDom || fromLs || collected[k] || '';
            collected[k] = best.trim();
        });
        return collected;
    };

    useEffect(() => {
        setJustSubmittedNotice('');
        setAnswerText('');
        setUploadedFileName('');
        setUploadedFileText('');
        setShowStepPrompts(false);
        if (activeEx?.id) {
            const exId = activeEx.id;
            const initial = { '1': '', '2': '', '3': '', '4': '' };
            ['1', '2', '3', '4'].forEach((k) => {
                initial[k] = (localStorage.getItem(`kr-${exId}-w${k}`) || '').trim();
            });
            setStepPrompts(initial);
        }
    }, [activeEx?.id]);

    // Poll gently while latest submission is pending AI grading
    useEffect(() => {
        if (!latestSub || latestSub.status !== 'pending') return;
        const timer = setInterval(() => {
            loadExercises(deptFilter || null, true);
            if (onStatsUpdated) onStatsUpdated();
        }, 4500);
        return () => clearInterval(timer);
    }, [latestSub?.id, latestSub?.status, deptFilter]);

    const handleUploadFile = async (file) => {
        if (!file || !course?.id) return;
        setParsingFile(true);
        try {
            const res = await api.parseExerciseAnswerFile(course.id, file);
            setUploadedFileName(res.filename || file.name);
            setUploadedFileText(res.extracted_text || '');
            if (showToast) showToast(`فایل «${file.name}» با موفقیت بارگذاری شد.`);
        } catch (err) {
            if (showToast) showToast(err?.response?.data?.detail || 'فرمت یا حجم فایل معتبر نیست.', 'error');
        } finally {
            setParsingFile(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!activeEx?.id) return;

        const mergedPrompts = readPromptsFromWorkbook();
        setStepPrompts(mergedPrompts);

        let spentSeconds = 0;
        try {
            spentSeconds = parseInt(localStorage.getItem(`kr-${activeEx.id}-t`) || '0', 10) || 0;
        } catch {}

        const hasStepPrompt = Object.values(mergedPrompts).some(v => (v || '').trim().length > 0);
        const cleanAnswer = (answerText || '').trim();
        const cleanFile = (uploadedFileText || '').trim();

        if (!cleanAnswer && !cleanFile && !hasStepPrompt) {
            if (showToast) showToast('لطفاً پاسخ خود را در کادر بنویسید یا فایل جواب را بارگذاری کنید.', 'error');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.submitCourseExercise(course.id, activeEx.id, {
                step_prompts: mergedPrompts,
                own_prompt: '',
                ai_outputs_or_notes: cleanAnswer,
                imported_report_text: cleanFile ? `[فایل بارگذاری‌شده: ${uploadedFileName}]\n${cleanFile}` : '',
                self_check_summary: {},
                spent_seconds: spentSeconds,
            });
            setJustSubmittedNotice(
                res?.message ||
                'پاسخ‌های شما ثبت شد. تمرین شما توسط هوش مصنوعی نمره‌دهی خواهد شد و نمره همراه با نقاط ضعف به‌صورت کلیدواژه در پروفایل شما نمایش داده می‌شود.'
            );
            if (showToast) showToast('پاسخ‌ها ارسال شد — نمره به‌زودی در پروفایل شما ثبت می‌شود.');
            await loadExercises(deptFilter || null, true);
            if (onStatsUpdated) onStatsUpdated();
        } catch (err) {
            if (showToast) showToast(err?.response?.data?.detail || 'خطا در ارسال پاسخ‌ها', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRegrade = async (subId) => {
        setRegrading(true);
        try {
            await api.regradeExerciseSubmission(course.id, subId);
            if (showToast) showToast('ارزیابی مجدد شروع شد.');
            await loadExercises(deptFilter || null, true);
        } catch (err) {
            if (showToast) showToast(err?.response?.data?.detail || 'خطا در شروع مجدد ارزیابی', 'error');
        } finally {
            setRegrading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[65vh] flex flex-col items-center justify-center gap-4">
                <Loader2 size={36} className="text-primary animate-spin" />
                <p className="text-sm font-bold text-slate-300">در حال بارگذاری صفحه تمرین...</p>
            </div>
        );
    }

    const filledPromptCount = Object.values(stepPrompts).filter(v => (v || '').trim().length > 0).length;

    return (
        <div className="flex flex-col gap-5 animate-in fade-in duration-300">
            {/* Compact Header */}
            <div className="bg-dark-lighter/80 backdrop-blur-xl border border-primary/20 rounded-3xl p-5 md:p-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <button
                        type="button"
                        onClick={onBack}
                        className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-xs md:text-sm font-bold bg-dark-lightest/60 hover:bg-dark-lightest px-3.5 py-2 rounded-xl border border-white/[0.08] transition-all group"
                    >
                        <ChevronRight size={17} className="group-hover:translate-x-1 transition-transform" />
                        <span>بازگشت به دوره</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                        {data?.can_browse_all && (
                            <select
                                value={deptFilter}
                                onChange={(e) => setDeptFilter(e.target.value)}
                                className="bg-dark-lightest/90 border border-primary/30 text-slate-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-primary"
                            >
                                <option value="">دپارتمان من ({data.user_department || 'تعیین‌نشده'})</option>
                                <option value="__ALL__">همه تمرین‌ها (۱۳ تمرین)</option>
                                {(data.available_departments || []).map(d => (
                                    <option key={d} value={d}>{d}</option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={onOpenProfile}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all"
                        >
                            <Trophy size={14} />
                            <span>مشاهده نمره در پروفایل</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl md:text-2xl font-black text-white">
                            تمرین عملی دپارتمان{' '}
                            {data?.active_department && (
                                <span className="bg-gradient-to-l from-primary to-cyan-300 bg-clip-text text-transparent">
                                    {data.active_department}
                                </span>
                            )}
                        </h1>
                        <p className="text-xs text-slate-400 mt-1">
                            دوره {data?.course_title || course?.short_title || course?.title}
                        </p>
                    </div>

                    {/* Clear 3-Step Visual Guide */}
                    {exercises.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06] text-slate-300">۱. دانلود مدارک و انجام تمرین</span>
                            <span className="text-slate-600">←</span>
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">۲. بارگذاری جواب در کادر ارسال</span>
                            <span className="text-slate-600">←</span>
                            <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-purple-200">۳. ثبت نمره در پروفایل</span>
                        </div>
                    )}
                </div>
            </div>

            {/* No Department Selected State */}
            {!data?.has_department && (
                <div className="bg-dark-lighter/80 border border-amber-500/30 rounded-3xl p-8 text-center flex flex-col items-center gap-3">
                    <Settings size={28} className="text-amber-300" />
                    <h3 className="text-base font-extrabold text-white">دپارتمان شما هنوز انتخاب نشده است</h3>
                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                        برای مشاهده تمرین مخصوص دپارتمان خود، ابتدا از بخش تنظیمات دپارتمان شغلی‌تان را انتخاب کنید.
                    </p>
                    <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-xs hover:brightness-110 transition-all"
                    >
                        انتخاب دپارتمان در تنظیمات
                    </button>
                </div>
            )}

            {/* Management fallback banner */}
            {data?.is_management_fallback && (
                <div className="px-4 py-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 flex items-center gap-2.5">
                    <Layers size={16} className="text-indigo-400 shrink-0" />
                    <span>تمرین‌های تحلیلی کلیدی زیرمجموعه‌ها (جریان نقدی، ارزیابی عملکرد و داشبورد انبار) برای دپارتمان <strong>مدیریت</strong> نمایش داده شده است.</span>
                </div>
            )}

            {/* Exercise Switcher (only shown if more than 1 exercise for this department) */}
            {exercises.length > 1 && (
                <div className={`grid gap-2.5 ${exercises.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
                    {exercises.map((ex) => {
                        const isSelected = activeEx?.id === ex.id;
                        const sub = ex.latest_submission;
                        return (
                            <button
                                key={ex.id}
                                type="button"
                                onClick={() => setSelectedExId(ex.id)}
                                className={`text-right rounded-2xl px-4 py-3 border transition-all flex items-center justify-between gap-3 ${
                                    isSelected
                                        ? 'bg-primary/15 border-primary/50 shadow-md'
                                        : 'bg-dark-lighter/70 border-white/[0.06] hover:border-white/15'
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-white truncate">{ex.title}</div>
                                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{ex.badge}</div>
                                </div>
                                {sub?.status === 'graded' ? (
                                    <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 shrink-0">
                                        {Math.round(sub.score_percent)}%
                                    </span>
                                ) : sub?.status === 'pending' ? (
                                    <Loader2 size={14} className="text-cyan-400 animate-spin shrink-0" />
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Submission Notification & Grading Status Card */}
            {(justSubmittedNotice || latestSub) && activeEx && (
                <div className={`rounded-3xl border p-5 shadow-lg ${
                    latestSub?.status === 'graded'
                        ? 'bg-emerald-950/25 border-emerald-500/30'
                        : latestSub?.status === 'failed'
                            ? 'bg-rose-950/20 border-rose-500/30'
                            : 'bg-cyan-950/25 border-cyan-500/30'
                }`}>
                    {justSubmittedNotice && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.08]">
                            <div className="flex items-center gap-3">
                                <CheckCircle size={20} className="text-emerald-400 shrink-0" />
                                <p className="text-xs text-slate-200 font-semibold leading-relaxed">{justSubmittedNotice}</p>
                            </div>
                            <button
                                type="button"
                                onClick={onOpenProfile}
                                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 text-xs font-bold shrink-0"
                            >
                                رفتن به پروفایل
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'pending' && (
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-2.5 text-xs text-cyan-200 font-bold">
                                <Loader2 size={16} className="animate-spin text-cyan-400" />
                                <span>پاسخ شما در حال نمره‌دهی توسط هوش مصنوعی است؛ نتیجه به‌زودی در پروفایل ثبت می‌شود.</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => loadExercises(deptFilter || null, true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] text-xs text-slate-200 font-bold"
                            >
                                <RefreshCw size={12} /> بروزرسانی
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'failed' && (
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <span className="text-xs text-rose-300 font-bold">خطا در ارزیابی خودکار: {latestSub.error_message || 'لطفاً دوباره تلاش کنید.'}</span>
                            <button
                                type="button"
                                disabled={regrading}
                                onClick={() => handleRegrade(latestSub.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-200 text-xs font-bold"
                            >
                                {regrading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                                <span>ارزیابی مجدد</span>
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'graded' && (
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex flex-col items-center justify-center shrink-0">
                                    <span className="text-lg font-black leading-none">{Math.round(latestSub.score_percent)}</span>
                                    <span className="text-[9px] mt-0.5">از ۱۰۰</span>
                                </div>
                                <div>
                                    <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                                        <Award size={14} className="text-emerald-400" />
                                        <span>نمره نهایی ثبت‌شده در پروفایل</span>
                                    </div>
                                    {latestSub.feedback_summary && (
                                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">{latestSub.feedback_summary}</p>
                                    )}
                                </div>
                            </div>

                            {latestSub.weakness_keywords?.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-md">
                                    <span className="text-[11px] font-bold text-rose-300 ml-1">نقاط ضعف:</span>
                                    {latestSub.weakness_keywords.map((kw, i) => (
                                        <span key={i} className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/25 text-rose-200 text-[11px] font-bold">
                                            {kw}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Clean Side-by-Side Workspace: Simplified Workbook (Right) + Unmistakable Answer Upload Box (Left) */}
            {activeEx && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Right Column: Simplified Exercise Workbook */}
                    <div className={isFullscreen ? 'fixed inset-4 z-[90] bg-[#f6f7f9] rounded-3xl overflow-hidden shadow-2xl border border-primary/40 flex flex-col' : 'lg:col-span-7 bg-dark-lighter/80 border border-white/[0.07] rounded-3xl overflow-hidden shadow-xl'}>
                        <div className="px-4 py-3 border-b border-white/[0.06] bg-white/[0.02] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText size={16} className="text-primary shrink-0" />
                                <span className={`text-xs font-extrabold truncate ${isFullscreen ? 'text-slate-900' : 'text-white'}`}>
                                    {activeEx.title}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsFullscreen(v => !v)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                                    isFullscreen
                                        ? 'bg-slate-800 text-white'
                                        : 'bg-white/[0.05] hover:bg-white/[0.1] text-slate-300'
                                }`}
                            >
                                {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                                <span>{isFullscreen ? 'بستن تمام‌صفحه' : 'تمام‌صفحه'}</span>
                            </button>
                        </div>

                        {htmlLoading ? (
                            <div className="h-[68vh] flex flex-col items-center justify-center gap-3">
                                <Loader2 size={28} className="text-primary animate-spin" />
                                <span className="text-xs text-slate-400">در حال آماده‌سازی تمرین...</span>
                            </div>
                        ) : htmlError ? (
                            <div className="h-64 flex items-center justify-center text-rose-300 text-sm">{htmlError}</div>
                        ) : iframeUrl ? (
                            <iframe
                                ref={iframeRef}
                                src={iframeUrl}
                                title={activeEx.title}
                                className={`w-full border-0 bg-[#f6f7f9] ${isFullscreen ? 'flex-1 h-full' : 'h-[74vh] min-h-[560px]'}`}
                            />
                        ) : null}
                    </div>

                    {/* Left Column: Crystal-Clear Sticky Answer Upload & Submission Panel */}
                    <div className="lg:col-span-5 lg:sticky lg:top-6 bg-dark-lighter/90 border-2 border-emerald-500/35 rounded-3xl p-5 md:p-6 shadow-[0_15px_45px_-12px_rgba(16,185,129,0.2)]">
                        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-white/[0.07]">
                            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-center text-emerald-300 shrink-0">
                                <Send size={18} />
                            </div>
                            <div>
                                <h2 className="text-base font-black text-white">بارگذاری و ارسال جواب شما</h2>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    جواب خود را اینجا بنویسید یا فایل آن را آپلود کنید
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* 1. Prominent File Drop / Upload Box */}
                            <div>
                                <label className="block text-xs font-bold text-slate-200 mb-2">
                                    ۱. بارگذاری فایل جواب (اختیاری)
                                </label>
                                <input
                                    ref={answerFileRef}
                                    type="file"
                                    accept=".pdf,.docx,.xlsx,.csv,.txt,.md"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleUploadFile(f);
                                        e.target.value = '';
                                    }}
                                    className="hidden"
                                />
                                <div
                                    onClick={() => !parsingFile && answerFileRef.current?.click()}
                                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                                    onDragLeave={() => setDragOver(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setDragOver(false);
                                        const f = e.dataTransfer?.files?.[0];
                                        if (f) handleUploadFile(f);
                                    }}
                                    className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
                                        dragOver
                                            ? 'border-emerald-400 bg-emerald-500/15'
                                            : uploadedFileName
                                                ? 'border-emerald-500/45 bg-emerald-500/[0.07]'
                                                : 'border-white/15 hover:border-emerald-400/50 bg-white/[0.02] hover:bg-emerald-500/[0.04]'
                                    }`}
                                >
                                    {parsingFile ? (
                                        <div className="flex flex-col items-center gap-2 py-1">
                                            <Loader2 size={22} className="text-emerald-400 animate-spin" />
                                            <span className="text-xs font-bold text-slate-200">در حال خواندن فایل جواب...</span>
                                        </div>
                                    ) : uploadedFileName ? (
                                        <div className="flex items-center justify-between gap-2 text-right">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <CheckCircle size={18} className="text-emerald-400 shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-extrabold text-emerald-200 truncate">{uploadedFileName}</p>
                                                    <p className="text-[10px] text-slate-400">فایل آماده ارسال است — برای تغییر کلیک کنید</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setUploadedFileName('');
                                                    setUploadedFileText('');
                                                }}
                                                className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 shrink-0"
                                                title="حذف فایل"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5">
                                            <FileText size={24} className="mx-auto text-emerald-400" />
                                            <p className="text-xs font-extrabold text-white">برای انتخاب فایل کلیک کنید یا فایل را اینجا رها کنید</p>
                                            <p className="text-[10px] text-slate-400">فرمت‌های مجاز: اکسل (XLSX)، PDF، Word (DOCX)، متن (TXT) و CSV</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 2. Single Clear Main Answer Box */}
                            <div>
                                <label className="block text-xs font-bold text-slate-200 mb-2">
                                    ۲. متن پاسخ، خروجی هوش مصنوعی یا پرامپت نهایی شما
                                </label>
                                <textarea
                                    rows={7}
                                    value={answerText}
                                    onChange={(e) => setAnswerText(e.target.value)}
                                    placeholder="جواب نهایی، جدول‌ها، نتایج یا پرامپت‌هایی که با آن‌ها به پاسخ رسیدید را اینجا بنویسید یا Paste کنید..."
                                    className="w-full bg-dark border border-white/10 focus:border-emerald-400 rounded-2xl px-4 py-3 text-xs text-slate-100 leading-relaxed focus:outline-none resize-y"
                                />
                            </div>

                            {/* 3. Optional Minimal Auto-Synced Prompts Accordion */}
                            <div className="rounded-2xl bg-white/[0.02] border border-white/[0.06] px-3.5 py-2.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const latest = readPromptsFromWorkbook();
                                        setStepPrompts(latest);
                                        setShowStepPrompts(v => !v);
                                    }}
                                    className="w-full flex items-center justify-between text-[11px] font-bold text-slate-300 hover:text-white"
                                >
                                    <span>
                                        پرامپت‌های نوشته‌شده در گام‌های تمرین ({filledPromptCount > 0 ? `${filledPromptCount} گام دریافت‌شده` : 'اختیاری'})
                                    </span>
                                    {showStepPrompts ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>
                                {showStepPrompts && (
                                    <div className="mt-3 space-y-2.5 pt-2.5 border-t border-white/[0.06]">
                                        {(activeEx.steps || []).map((st) => {
                                            const k = String(st.step);
                                            return (
                                                <div key={k} className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400 block">
                                                        گام {st.step}: {st.nav || st.title}
                                                    </label>
                                                    <textarea
                                                        rows={2}
                                                        value={stepPrompts[k] || ''}
                                                        onChange={(e) => setStepPrompts(p => ({ ...p, [k]: e.target.value }))}
                                                        placeholder={`پرامپت گام ${st.step}...`}
                                                        className="w-full bg-dark border border-white/[0.08] focus:border-primary rounded-xl px-3 py-2 text-[11px] text-slate-200 focus:outline-none resize-y"
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* 4. Clear Notice + Submit CTA */}
                            <div className="rounded-xl bg-primary/[0.08] border border-primary/20 p-3 text-[11px] text-slate-300 leading-relaxed">
                                پس از ارسال، پاسخ‌ها توسط هوش مصنوعی نمره‌دهی می‌شود و نمره + نقاط ضعف (کلیدواژه‌ای) در پروفایل شما نمایش داده خواهد شد.
                            </div>

                            <button
                                type="submit"
                                disabled={submitting || parsingFile}
                                className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50"
                            >
                                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                <span>ارسال نهایی جواب برای نمره‌دهی</span>
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

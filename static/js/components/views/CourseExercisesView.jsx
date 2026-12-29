function CourseExercisesView({ course, onBack, onOpenProfile, onOpenSettings, showToast, onStatsUpdated }) {
    const { useState, useEffect, useRef } = React;
    const {
        ChevronRight, Sparkles, CheckCircle, Loader2, Trophy, FileText, Target,
        Award, Clock, Send, RefreshCw, Maximize, Minimize, Layers, User, Settings
    } = window.Icons;

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [deptFilter, setDeptFilter] = useState('');
    const [selectedExId, setSelectedExId] = useState(null);
    const [activeTab, setActiveTab] = useState('workbook'); // 'workbook' | 'submit'
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Iframe state
    const iframeRef = useRef(null);
    const [iframeUrl, setIframeUrl] = useState('');
    const [htmlLoading, setHtmlLoading] = useState(false);
    const [htmlError, setHtmlError] = useState('');

    // Submission state
    const [stepPrompts, setStepPrompts] = useState({ '1': '', '2': '', '3': '', '4': '' });
    const [ownPrompt, setOwnPrompt] = useState('');
    const [aiOutputs, setAiOutputs] = useState('');
    const [importedReport, setImportedReport] = useState('');
    const [selfCheckSummary, setSelfCheckSummary] = useState({});
    const [spentSeconds, setSpentSeconds] = useState(0);
    const [manualMinutes, setManualMinutes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [justSubmittedNotice, setJustSubmittedNotice] = useState('');
    const [regrading, setRegrading] = useState(false);
    const reportInputRef = useRef(null);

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

    // Load authenticated HTML into a same-origin Blob URL for the iframe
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

    // Preload draft values from localStorage when switching exercises
    const syncFromWorkbook = (silent = false) => {
        if (!activeEx?.id) return;
        const exId = activeEx.id;
        const nextPrompts = { '1': '', '2': '', '3': '', '4': '' };
        let anyFound = false;

        // Read from iframe DOM if mounted, else fallback to localStorage (`kr-<id>-w<1..4>`)
        let doc = null;
        try {
            doc = iframeRef.current?.contentDocument || iframeRef.current?.contentWindow?.document || null;
        } catch {
            doc = null;
        }

        ['1', '2', '3', '4'].forEach((k) => {
            const fromDom = doc?.getElementById(`w${k}`)?.value;
            const fromLs = localStorage.getItem(`kr-${exId}-w${k}`);
            const val = (fromDom ?? fromLs ?? '').trim();
            nextPrompts[k] = val;
            if (val) anyFound = true;
        });

        const ownDom = doc?.getElementById('own')?.value;
        const ownVal = (ownDom ?? '').trim();
        if (ownVal) {
            setOwnPrompt(ownVal);
            anyFound = true;
        }

        const manDom = doc?.getElementById('man')?.value;
        if (manDom) {
            const digits = manDom.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d]/g, '');
            if (digits) setManualMinutes(digits);
        }

        const tAcc = parseInt(localStorage.getItem(`kr-${exId}-t`) || '0', 10);
        if (!Number.isNaN(tAcc) && tAcc > 0) setSpentSeconds(tAcc);

        // Capture self-check statuses from iframe DOM if available
        if (doc) {
            const checks = {};
            (activeEx.steps || []).forEach((st) => {
                const i = st.step;
                const stepItems = [];
                for (let q = 0; q < (st.checks_count || 0); q++) {
                    const el = doc.getElementById(`c${i}_${q}`);
                    const resEl = doc.getElementById(`rc${i}_${q}`);
                    if (el || resEl) {
                        stepItems.push({
                            value: el?.value || '',
                            status: resEl?.classList?.contains('ok') ? 'ok' : (resEl?.classList?.contains('no') ? 'wrong' : 'unchecked'),
                            message: resEl?.textContent?.trim() || '',
                        });
                    }
                }
                if (stepItems.length > 0) {
                    checks[`step_${i}`] = stepItems;
                }
            });
            const saveNote = doc.getElementById('save')?.textContent?.trim();
            if (saveNote) checks.time_summary = saveNote;
            if (Object.keys(checks).length > 0) {
                setSelfCheckSummary(checks);
                anyFound = true;
            }
        }

        setStepPrompts(nextPrompts);
        if (!silent) {
            if (anyFound) {
                if (showToast) showToast('پاسخ‌ها و پرامپت‌های شما از محیط تمرین با موفقیت دریافت شد.');
            } else {
                if (showToast) showToast('هنوز متنی در کادرهای تمرین نوشته نشده است؛ می‌توانید همینجا بنویسید.', 'error');
            }
        }
    };

    useEffect(() => {
        setJustSubmittedNotice('');
        setAiOutputs('');
        setImportedReport('');
        setSelfCheckSummary({});
        if (activeEx?.id) {
            syncFromWorkbook(true);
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

    const handleReportFileUpload = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            setImportedReport(String(reader.result || ''));
            if (showToast) showToast(`فایل «${f.name}» بارگذاری شد.`);
        };
        reader.readAsText(f, 'utf-8');
        e.target.value = '';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!activeEx?.id) return;

        // Auto-pull latest values from iframe before submitting in case user edited inside iframe without clicking sync
        let mergedPrompts = { ...stepPrompts };
        let mergedOwn = ownPrompt;
        let mergedChecks = { ...selfCheckSummary };
        let mergedSecs = spentSeconds;
        try {
            const doc = iframeRef.current?.contentDocument || iframeRef.current?.contentWindow?.document;
            if (doc) {
                ['1', '2', '3', '4'].forEach((k) => {
                    const domVal = (doc.getElementById(`w${k}`)?.value || '').trim();
                    if (domVal && !mergedPrompts[k]?.trim()) mergedPrompts[k] = domVal;
                });
                const domOwn = (doc.getElementById('own')?.value || '').trim();
                if (domOwn && !mergedOwn?.trim()) mergedOwn = domOwn;
            }
            const tAcc = parseInt(localStorage.getItem(`kr-${activeEx.id}-t`) || '0', 10);
            if (!Number.isNaN(tAcc) && tAcc > mergedSecs) mergedSecs = tAcc;
        } catch {}

        const hasContent =
            Object.values(mergedPrompts).some(v => (v || '').trim().length > 0) ||
            (mergedOwn || '').trim().length > 0 ||
            (aiOutputs || '').trim().length > 0 ||
            (importedReport || '').trim().length > 0;

        if (!hasContent) {
            if (showToast) showToast('لطفاً حداقل یکی از گام‌های تمرین، پرامپت‌ها یا خروجی‌های خود را وارد کنید.', 'error');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.submitCourseExercise(course.id, activeEx.id, {
                step_prompts: mergedPrompts,
                own_prompt: mergedOwn,
                ai_outputs_or_notes: aiOutputs,
                imported_report_text: importedReport,
                self_check_summary: mergedChecks,
                manual_minutes: manualMinutes ? parseInt(manualMinutes, 10) || null : null,
                spent_seconds: mergedSecs || 0,
            });
            setJustSubmittedNotice(
                res?.message ||
                'پاسخ‌های شما ثبت شد. تمرین توسط هوش مصنوعی نمره‌دهی خواهد شد و نمره همراه با نقاط ضعف به‌صورت کلیدواژه در پروفایل شما نمایش داده می‌شود.'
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
                <p className="text-sm font-bold text-slate-300">در حال بارگذاری صفحه تمرین‌های عملی دپارتمان...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 animate-in fade-in duration-300">
            {/* Top Navigation & Header Card */}
            <div className="relative bg-dark-lighter/75 backdrop-blur-xl border border-primary/25 rounded-[2.25rem] p-6 md:p-8 overflow-hidden shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)]">
                <div className="absolute -top-24 -left-24 w-72 h-72 bg-primary/15 blur-[110px] rounded-full pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-500/15 blur-[110px] rounded-full pointer-events-none" />

                <div className="relative z-10 flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={onBack}
                            className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-sm font-bold bg-dark-lightest/60 hover:bg-dark-lightest px-4 py-2.5 rounded-xl border border-white/[0.08] transition-all group"
                        >
                            <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                            <span>بازگشت به صفحه دوره</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {data?.can_browse_all && (
                                <select
                                    value={deptFilter}
                                    onChange={(e) => setDeptFilter(e.target.value)}
                                    className="bg-dark-lightest/90 border border-primary/30 text-slate-200 text-xs font-bold rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-primary"
                                    title="پیش‌نمایش تمرین سایر دپارتمان‌ها (مخصوص مدیر)"
                                >
                                    <option value="">دپارتمان خود من ({data.user_department || 'تعیین‌نشده'})</option>
                                    <option value="__ALL__">مشاهده همه تمرین‌ها (۱۳ تمرین)</option>
                                    {(data.available_departments || []).map(d => (
                                        <option key={d} value={d}>دپارتمان: {d}</option>
                                    ))}
                                </select>
                            )}

                            <button
                                type="button"
                                onClick={onOpenProfile}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all"
                            >
                                <Trophy size={15} />
                                <span>نمره‌ها در پروفایل</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-purple-200 text-[11px] font-bold mb-3">
                                <Sparkles size={13} className="text-primary" />
                                <span>کارگاه عملی اختصاصی دوره: {data?.course_title || course?.short_title || course?.title}</span>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                                تمرین‌های عملی دپارتمان{' '}
                                {data?.active_department ? (
                                    <span className="bg-gradient-to-l from-primary to-cyan-300 bg-clip-text text-transparent">
                                        {data.active_department}
                                    </span>
                                ) : null}
                            </h1>
                            <p className="text-xs md:text-sm text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
                                سناریو و فایل‌های واقعی دپارتمان خود را حل کنید، پاسخ‌ها و پرامپت‌هایتان را ارسال نمایید تا هوش مصنوعی نمره‌دهی کند و نقاط ضعف را به‌صورت کلیدواژه در پروفایل شما ثبت نماید.
                            </p>
                        </div>

                        {data?.active_department && (
                            <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] shrink-0">
                                <User size={16} className="text-cyan-400" />
                                <div className="text-right">
                                    <div className="text-[10px] text-slate-400">دپارتمان فعال</div>
                                    <div className="text-xs font-extrabold text-white">{data.active_department}</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* No Department Selected State */}
            {!data?.has_department && (
                <div className="bg-dark-lighter/80 border border-amber-500/30 rounded-[2rem] p-8 md:p-10 text-center flex flex-col items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                        <Settings size={26} />
                    </div>
                    <h3 className="text-lg font-extrabold text-white">ابتدا دپارتمان خود را مشخص کنید</h3>
                    <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                        تمرین‌های این دوره به‌صورت اختصاصی برای هر دپارتمان نمایش داده می‌شوند. از بخش تنظیمات پروفایل، دپارتمان شغلی خود را انتخاب کنید.
                    </p>
                    <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-6 py-3 rounded-2xl bg-gradient-to-r from-primary to-indigo-600 text-white font-bold text-sm hover:brightness-110 transition-all shadow-lg"
                    >
                        رفتن به تنظیمات و انتخاب دپارتمان
                    </button>
                </div>
            )}

            {/* Management fallback informative banner */}
            {data?.is_management_fallback && (
                <div className="px-5 py-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 flex items-center gap-3">
                    <Layers size={18} className="text-indigo-400 shrink-0" />
                    <span>
                        برای دپارتمان <strong>مدیریت</strong> تمرین‌های تحلیلی و تصمیم‌گیری کلیدی زیرمجموعه‌ها (جریان نقدی، ارزیابی عملکرد و داشبورد انبار) جهت بررسی و تمرین در دسترس قرار گرفته است.
                    </span>
                </div>
            )}

            {/* Empty exercises if unrecognized department */}
            {data?.has_department && exercises.length === 0 && (
                <div className="bg-dark-lighter border border-white/[0.06] rounded-[2rem] p-10 text-center space-y-3">
                    <FileText size={32} className="mx-auto text-slate-500" />
                    <p className="text-sm font-bold text-slate-200">
                        تمرینی برای دپارتمان «{data.active_department}» ثبت نشده است.
                    </p>
                    <p className="text-xs text-slate-400">در تنظیمات پروفایل مطمئن شوید دپارتمان خود را از فهرست جدید کرانسا انتخاب کرده‌اید.</p>
                </div>
            )}

            {/* Exercise Selector Cards */}
            {exercises.length > 0 && (
                <div className={`grid gap-3 ${exercises.length === 1 ? 'grid-cols-1' : exercises.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
                    {exercises.map((ex) => {
                        const isSelected = activeEx?.id === ex.id;
                        const sub = ex.latest_submission;
                        return (
                            <button
                                key={ex.id}
                                type="button"
                                onClick={() => setSelectedExId(ex.id)}
                                className={`text-right rounded-2xl p-4 border transition-all flex flex-col justify-between gap-3 ${
                                    isSelected
                                        ? 'bg-primary/15 border-primary/50 shadow-[0_0_25px_rgba(168,85,247,0.18)]'
                                        : 'bg-dark-lighter/70 border-white/[0.06] hover:border-white/15 hover:bg-dark-lightest/50'
                                }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-300">
                                        {ex.badge || ex.role_label}
                                    </span>
                                    {sub ? (
                                        sub.status === 'graded' ? (
                                            <span className={`text-[11px] font-black px-2.5 py-1 rounded-lg border ${
                                                sub.score_percent >= 70
                                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                            }`}>
                                                نمره: {Math.round(sub.score_percent)}%
                                            </span>
                                        ) : sub.status === 'pending' ? (
                                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 flex items-center gap-1">
                                                <Loader2 size={11} className="animate-spin" /> در حال نمره‌دهی
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/25">
                                                نیاز به ارزیابی مجدد
                                            </span>
                                        )
                                    ) : (
                                        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-white/[0.04] text-slate-400">
                                            انجام‌نشده
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <h3 className={`text-sm font-extrabold leading-snug ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                                        {ex.title}
                                    </h3>
                                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">{ex.subtitle}</p>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-1 border-t border-white/[0.04]">
                                    <span>{ex.steps_count} گام تعاملی</span>
                                    <span>•</span>
                                    <span>{ex.files_count} مدرک پرونده</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Post-Submission & Latest Evaluation Banner */}
            {(justSubmittedNotice || latestSub) && activeEx && (
                <div className={`rounded-[2rem] border p-5 md:p-6 shadow-xl transition-all ${
                    latestSub?.status === 'graded'
                        ? 'bg-gradient-to-br from-emerald-950/35 via-dark-lighter to-dark-lighter border-emerald-500/30'
                        : latestSub?.status === 'failed'
                            ? 'bg-rose-950/20 border-rose-500/30'
                            : 'bg-gradient-to-br from-cyan-950/30 via-dark-lighter to-dark-lighter border-cyan-500/30'
                }`}>
                    {justSubmittedNotice && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-white/[0.08]">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0">
                                    <CheckCircle size={20} />
                                </div>
                                <div>
                                    <h4 className="text-sm font-extrabold text-white">ارسال با موفقیت انجام شد</h4>
                                    <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{justSubmittedNotice}</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onOpenProfile}
                                className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-200 text-xs font-bold shrink-0 transition-all"
                            >
                                مشاهده پروفایل و کارنامه
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'pending' && (
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3">
                                <Loader2 size={20} className="text-cyan-400 animate-spin shrink-0" />
                                <div>
                                    <div className="text-sm font-extrabold text-white">پاسخ شما در حال بررسی و نمره‌دهی توسط هوش مصنوعی است...</div>
                                    <div className="text-xs text-slate-400 mt-0.5">پس از تکمیل (معمولاً چند ثانیه)، نمره و کلیدواژه‌های نقاط ضعف هم اینجا و هم در پروفایل شما ثبت می‌شوند.</div>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => loadExercises(deptFilter || null, true)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-slate-200"
                            >
                                <RefreshCw size={13} /> بروزرسانی وضعیت
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'failed' && (
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                            <div>
                                <div className="text-sm font-extrabold text-rose-300">خطا در نمره‌دهی خودکار</div>
                                <div className="text-xs text-slate-400 mt-0.5">{latestSub.error_message || 'لطفاً دوباره امتحان کنید.'}</div>
                            </div>
                            <button
                                type="button"
                                disabled={regrading}
                                onClick={() => handleRegrade(latestSub.id)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-200 text-xs font-bold"
                            >
                                {regrading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                                <span>تلاش مجدد برای نمره‌دهی AI</span>
                            </button>
                        </div>
                    )}

                    {latestSub?.status === 'graded' && (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    <div className={`w-16 h-16 rounded-2xl border flex flex-col items-center justify-center shrink-0 ${
                                        latestSub.score_percent >= 70
                                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                            : latestSub.score_percent >= 50
                                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                                    }`}>
                                        <span className="text-xl font-black leading-none">{Math.round(latestSub.score_percent)}</span>
                                        <span className="text-[10px] opacity-80 mt-0.5">از ۱۰۰</span>
                                    </div>
                                    <div>
                                        <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                                            <Award size={14} /> نمره‌دهی شده توسط هوش مصنوعی
                                        </div>
                                        <h4 className="text-base font-extrabold text-white mt-0.5">{latestSub.exercise_title}</h4>
                                        {latestSub.feedback_summary && (
                                            <p className="text-xs text-slate-300 mt-1 leading-relaxed max-w-3xl">{latestSub.feedback_summary}</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-white/[0.07]">
                                <div className="rounded-2xl bg-rose-500/[0.06] border border-rose-500/20 p-3.5">
                                    <div className="text-[11px] font-extrabold text-rose-300 mb-2 flex items-center gap-1.5">
                                        <Target size={13} /> کلیدواژه‌های نقاط ضعف
                                    </div>
                                    {latestSub.weakness_keywords?.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {latestSub.weakness_keywords.map((kw, i) => (
                                                <span key={i} className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/25 text-rose-200 text-[11px] font-bold">
                                                    {kw}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-xs text-slate-400">نقطه ضعف مشخصی ثبت نشد.</span>
                                    )}
                                </div>

                                <div className="rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 p-3.5">
                                    <div className="text-[11px] font-extrabold text-emerald-300 mb-2 flex items-center gap-1.5">
                                        <CheckCircle size={13} /> نقاط قوت کلیدی
                                    </div>
                                    {latestSub.strength_keywords?.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {latestSub.strength_keywords.map((kw, i) => (
                                                <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-200 text-[11px] font-bold">
                                                    {kw}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="text-xs text-slate-400">—</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Main Interactive Tabs: Workbook vs Answer Submission */}
            {activeEx && (
                <div className="bg-dark-lighter/80 border border-white/[0.07] rounded-[2.25rem] overflow-hidden shadow-2xl">
                    {/* Workspace Toolbar */}
                    <div className="px-5 py-4 border-b border-white/[0.06] bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex bg-dark/70 p-1 rounded-2xl border border-white/[0.06]">
                            <button
                                type="button"
                                onClick={() => setActiveTab('workbook')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                                    activeTab === 'workbook'
                                        ? 'bg-primary text-white shadow-md'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <FileText size={15} />
                                <span>۱. مشاهده و حل تمرین</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    syncFromWorkbook(true);
                                    setActiveTab('submit');
                                }}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                                    activeTab === 'submit'
                                        ? 'bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-md'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <Send size={15} />
                                <span>۲. ثبت و ارسال پاسخ‌ها</span>
                            </button>
                        </div>

                        <div className="flex items-center gap-2">
                            {activeTab === 'workbook' ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            syncFromWorkbook(false);
                                            setActiveTab('submit');
                                        }}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-all"
                                    >
                                        <Send size={14} />
                                        <span>اتمام و ارسال پاسخ‌ها برای نمره‌دهی</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsFullscreen(v => !v)}
                                        className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-slate-300"
                                        title={isFullscreen ? 'خروج از تمام‌صفحه' : 'نمایش تمام‌صفحه تمرین'}
                                    >
                                        {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => syncFromWorkbook(false)}
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/30 text-purple-200 text-xs font-bold transition-all"
                                >
                                    <RefreshCw size={14} />
                                    <span>دریافت خودکار پاسخ‌ها از صفحه تمرین</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Workbook Iframe */}
                    <div className={activeTab === 'workbook' ? (isFullscreen ? 'fixed inset-4 z-[90] bg-[#f7f7f9] rounded-3xl overflow-hidden shadow-2xl border border-primary/40 flex flex-col' : 'relative') : 'hidden'}>
                        {isFullscreen && (
                            <div className="bg-dark-lighter px-5 py-3 flex items-center justify-between border-b border-white/10">
                                <span className="text-sm font-bold text-white">{activeEx.title}</span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsFullscreen(false);
                                            syncFromWorkbook(false);
                                            setActiveTab('submit');
                                        }}
                                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold"
                                    >
                                        ارسال پاسخ‌ها
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsFullscreen(false)}
                                        className="px-3 py-1.5 rounded-xl bg-white/10 text-slate-200 text-xs font-bold"
                                    >
                                        بستن تمام‌صفحه
                                    </button>
                                </div>
                            </div>
                        )}
                        {htmlLoading ? (
                            <div className="h-[72vh] flex flex-col items-center justify-center gap-3 bg-dark/40">
                                <Loader2 size={28} className="text-primary animate-spin" />
                                <span className="text-xs text-slate-400">در حال بارگذاری سناریو و فایل‌های تمرین...</span>
                            </div>
                        ) : htmlError ? (
                            <div className="h-64 flex flex-col items-center justify-center gap-2 text-rose-300 text-sm">
                                <span>{htmlError}</span>
                            </div>
                        ) : iframeUrl ? (
                            <iframe
                                ref={iframeRef}
                                src={iframeUrl}
                                title={activeEx.title}
                                className={`w-full border-0 bg-[#f6f7f9] ${isFullscreen ? 'flex-1 h-full' : 'h-[76vh] min-h-[580px]'}`}
                            />
                        ) : null}
                    </div>

                    {/* Submission Form */}
                    {activeTab === 'submit' && (
                        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
                            <div className="rounded-2xl bg-primary/[0.08] border border-primary/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="text-xs text-slate-200 leading-relaxed">
                                    پرامپت‌ها و پاسخ‌هایی که در صفحه تمرین نوشته‌اید به‌صورت خودکار اینجا پر می‌شوند. می‌توانید آن‌ها را تکمیل کنید، خروجی هوش مصنوعی خود را اضافه کنید و ارسال نهایی را بزنید.
                                </div>
                                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-bold text-slate-200 cursor-pointer shrink-0">
                                    <FileText size={14} className="text-cyan-400" />
                                    <span>بارگذاری فایل گزارش (.txt)</span>
                                    <input
                                        ref={reportInputRef}
                                        type="file"
                                        accept=".txt,text/plain"
                                        onChange={handleReportFileUpload}
                                        className="hidden"
                                    />
                                </label>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {(activeEx.steps || [1, 2, 3, 4].map(n => ({ step: n, nav: `گام ${n}`, title: `گام ${n}` }))).map((st) => {
                                    const k = String(st.step);
                                    return (
                                        <div key={k} className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 space-y-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <label className="text-xs font-extrabold text-white">
                                                    گام {st.step}: {st.nav || st.title}
                                                </label>
                                                {selfCheckSummary[`step_${st.step}`] && (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.05] text-slate-300">
                                                        {selfCheckSummary[`step_${st.step}`].filter(x => x.status === 'ok').length}/{selfCheckSummary[`step_${st.step}`].length} کنترل درست
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-400">{st.title}</p>
                                            <textarea
                                                rows={4}
                                                value={stepPrompts[k] || ''}
                                                onChange={(e) => setStepPrompts(p => ({ ...p, [k]: e.target.value }))}
                                                placeholder={`پرامپت یا توضیح پاسخ شما برای گام ${st.step}...`}
                                                className="w-full bg-dark border border-white/[0.08] focus:border-primary rounded-xl px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed focus:outline-none resize-y"
                                            />
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 space-y-2">
                                    <label className="text-xs font-extrabold text-white block">
                                        پرامپت بومی‌سازی‌شده برای کار واقعی خودتان
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={ownPrompt}
                                        onChange={(e) => setOwnPrompt(e.target.value)}
                                        placeholder="پرامپت نهایی که برای کار واقعی خود در شرکت آماده کردید..."
                                        className="w-full bg-dark border border-white/[0.08] focus:border-primary rounded-xl px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed focus:outline-none resize-y"
                                    />
                                </div>

                                <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 space-y-2">
                                    <label className="text-xs font-extrabold text-white block">
                                        خلاصه خروجی‌ها، نتایج عددی و تحلیل نهایی شما (اختیاری)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={aiOutputs}
                                        onChange={(e) => setAiOutputs(e.target.value)}
                                        placeholder="اگر خروجی یا جدول مهمی از هوش مصنوعی گرفتید یا توضیحی دارید اینجا بگذارید تا دقیق‌تر نمره‌دهی شود..."
                                        className="w-full bg-dark border border-white/[0.08] focus:border-primary rounded-xl px-3.5 py-2.5 text-xs text-slate-100 leading-relaxed focus:outline-none resize-y"
                                    />
                                </div>
                            </div>

                            {importedReport && (
                                <div className="bg-cyan-500/[0.05] border border-cyan-500/20 rounded-2xl p-4 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-cyan-300">متن فایل گزارش بارگذاری‌شده</span>
                                        <button
                                            type="button"
                                            onClick={() => setImportedReport('')}
                                            className="text-[11px] text-rose-300 hover:underline"
                                        >
                                            حذف فایل
                                        </button>
                                    </div>
                                    <pre className="text-[11px] text-slate-300 whitespace-pre-wrap max-h-36 overflow-y-auto font-sans">
                                        {importedReport}
                                    </pre>
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/[0.06]">
                                <div className="flex items-center gap-2 text-xs text-slate-400">
                                    <Clock size={15} className="text-primary shrink-0" />
                                    <span>پس از ارسال، پاسخ‌ها توسط هوش مصنوعی نمره‌دهی شده و نمره و نقاط ضعف (کلیدواژه‌ای) در پروفایل شما نمایش داده می‌شود.</span>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-7 py-3.5 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_30px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50 shrink-0"
                                >
                                    {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                    <span>ارسال نهایی برای نمره‌دهی هوشمند</span>
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}

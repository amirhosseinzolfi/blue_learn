function CourseExercisesView({ course, onBack, onOpenProfile, onOpenSettings, showToast, onStatsUpdated }) {
    const { useState, useEffect, useRef } = React;
    const {
        ChevronRight, ChevronLeft, Sparkles, CheckCircle, Loader2, Trophy, FileText, Target,
        Award, Send, RefreshCw, Layers, Settings, ChevronDown, ChevronUp, Copy, X, BookOpen,
        Bot, Zap, Lock
    } = window.Icons;

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [deptFilter, setDeptFilter] = useState('');
    const [selectedExId, setSelectedExId] = useState(null);

    // Extracted structured content for the selected exercise
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // Active tab: 'overview' | 'step-1' | 'step-2' | 'step-3' | 'step-4' | 'submit'
    const [activeTab, setActiveTab] = useState('overview');
    const [openDocIndices, setOpenDocIndices] = useState({});
    const [downloadingId, setDownloadingId] = useState(null);

    // Learner answers: one prompt answer per step (1..4) + optional extra output/file
    const [stepPrompts, setStepPrompts] = useState({ '1': '', '2': '', '3': '', '4': '' });
    const [stepChecks, setStepChecks] = useState({});
    const [checkingStep, setCheckingStep] = useState(null);
    const [draftSaveState, setDraftSaveState] = useState('idle'); // 'idle' | 'saving' | 'saved'
    const [selectedAttemptByStep, setSelectedAttemptByStep] = useState({});
    const [extraNotes, setExtraNotes] = useState('');
    const [uploadedFileName, setUploadedFileName] = useState('');
    const [uploadedFileText, setUploadedFileText] = useState('');
    const [parsingFile, setParsingFile] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [justSubmittedNotice, setJustSubmittedNotice] = useState('');
    const [regrading, setRegrading] = useState(false);
    const answerFileRef = useRef(null);
    const draftSaveTimerRef = useRef(null);
    const stepPromptsRef = useRef(stepPrompts);
    stepPromptsRef.current = stepPrompts;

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

    // Load saved prompt drafts for each step when switching exercise
    const draftKey = (exId, k) => `karansa_ex_${course?.id}_${exId}_step_${k}`;
    const notesKey = (exId) => `karansa_ex_${course?.id}_${exId}_notes`;

    const persistDraftsToDb = async (exId, promptsObj) => {
        if (!course?.id || !exId) return;
        setDraftSaveState('saving');
        try {
            await api.saveExerciseStepDrafts(course.id, exId, promptsObj);
            setDraftSaveState('saved');
        } catch {
            setDraftSaveState('idle');
        }
    };

    // Fetch structured JSON for active exercise (including DB-saved drafts & check history)
    useEffect(() => {
        let cancelled = false;
        if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
        setJustSubmittedNotice('');
        setUploadedFileName('');
        setUploadedFileText('');
        setActiveTab('overview');
        setDraftSaveState('idle');
        setSelectedAttemptByStep({});

        if (!course?.id || !activeEx?.id) {
            setDetail(null);
            setStepChecks({});
            return;
        }
        setDetailLoading(true);
        api.fetchCourseExerciseDetail(course.id, activeEx.id)
            .then((res) => {
                if (cancelled) return;
                setDetail(res);
                setOpenDocIndices({});
                setStepChecks(res.step_checks || {});

                const dbPrompts = res.saved_step_prompts || {};
                const merged = { '1': '', '2': '', '3': '', '4': '' };
                let hasLocalOnly = false;
                ['1', '2', '3', '4'].forEach((k) => {
                    const dbVal = (dbPrompts[k] || '').trim();
                    const lsVal = (localStorage.getItem(draftKey(activeEx.id, k)) || localStorage.getItem(`kr-${activeEx.id}-w${k}`) || '').trim();
                    if (dbVal) {
                        merged[k] = dbPrompts[k];
                    } else if (lsVal) {
                        merged[k] = lsVal;
                        hasLocalOnly = true;
                    }
                });
                setStepPrompts(merged);
                setExtraNotes(localStorage.getItem(notesKey(activeEx.id)) || '');
                if (Object.values(merged).some(v => (v || '').trim().length > 0)) {
                    setDraftSaveState('saved');
                }
                if (hasLocalOnly) {
                    persistDraftsToDb(activeEx.id, merged);
                }
            })
            .catch((err) => {
                if (cancelled) return;
                if (showToast) showToast(err?.response?.data?.detail || 'خطا در بارگذاری جزئیات تمرین', 'error');
            })
            .finally(() => {
                if (!cancelled) setDetailLoading(false);
            });
        return () => {
            cancelled = true;
            if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
        };
    }, [course?.id, activeEx?.id]);

    const updateStepPrompt = (stepNum, val) => {
        const k = String(stepNum);
        const nextPrompts = { ...stepPromptsRef.current, [k]: val };
        setStepPrompts(nextPrompts);
        if (activeEx?.id) {
            try { localStorage.setItem(draftKey(activeEx.id, k), val); } catch {}
            setDraftSaveState('saving');
            if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
            const targetExId = activeEx.id;
            draftSaveTimerRef.current = setTimeout(() => {
                persistDraftsToDb(targetExId, stepPromptsRef.current);
            }, 900);
        }
    };

    const handleCheckStepPrompt = async (stepNumber) => {
        const k = String(stepNumber);
        const promptTxt = (stepPrompts[k] || '').trim();
        if (!promptTxt) {
            if (showToast) showToast('ابتدا متن پرامپت این گام را بنویسید.', 'error');
            return;
        }
        const curState = stepChecks[k] || { used_attempts: 0, remaining_attempts: 2, history: [] };
        if (curState.remaining_attempts <= 0) {
            if (showToast) showToast('هر کاربر فقط ۲ بار در هر گام امکان سنجش پرامپت را دارد.', 'error');
            return;
        }
        if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
        setCheckingStep(stepNumber);
        try {
            const res = await api.checkExerciseStepPrompt(course.id, activeEx.id, stepNumber, promptTxt);
            if (res?.step_checks) {
                setStepChecks(res.step_checks);
            } else if (res?.step_state) {
                setStepChecks(prev => ({ ...prev, [k]: res.step_state }));
            }
            if (res?.check?.attempt_number) {
                setSelectedAttemptByStep(prev => ({ ...prev, [k]: res.check.attempt_number }));
            }
            setDraftSaveState('saved');
            if (showToast) {
                const rem = res?.step_state?.remaining_attempts ?? Math.max(0, curState.remaining_attempts - 1);
                showToast(`پرامپت اجرا و با پاسخ واقعی مقایسه شد (${rem} فرصت دیگر در این گام باقی مانده است).`);
            }
        } catch (err) {
            if (showToast) showToast(err?.response?.data?.detail || 'خطا در بررسی و سنجش پرامپت', 'error');
        } finally {
            setCheckingStep(null);
        }
    };

    const updateExtraNotes = (val) => {
        setExtraNotes(val);
        if (activeEx?.id) {
            try { localStorage.setItem(notesKey(activeEx.id), val); } catch {}
        }
    };

    // Poll gently while latest submission is pending AI grading
    useEffect(() => {
        if (!latestSub || latestSub.status !== 'pending') return;
        const timer = setInterval(() => {
            loadExercises(deptFilter || null, true);
            if (onStatsUpdated) onStatsUpdated();
        }, 4500);
        return () => clearInterval(timer);
    }, [latestSub?.id, latestSub?.status, deptFilter]);

    const copyStepWithDocs = async (stepObj) => {
        const promptTxt = (stepPrompts[String(stepObj.step)] || '').trim();
        if (!promptTxt) {
            if (showToast) showToast('ابتدا متن پرامپت خود را در کادر این گام بنویسید.', 'error');
            return;
        }
        const docs = (detail?.documents || []).filter(d => (stepObj.doc_indices || []).includes(d.index));
        let fullText = promptTxt;
        if (docs.length > 0) {
            fullText += '\n\nداده‌های این تمرین ساختگی است. مدارک مرتبط:\n\n' +
                docs.map(d => `=== ${d.heading || d.title} (${d.filename}) ===\n${d.plain_text || ''}`).join('\n\n');
        }
        try {
            await navigator.clipboard.writeText(fullText);
            if (showToast) showToast('پرامپت و متن مدارک این گام کپی شد.');
        } catch {
            if (showToast) showToast('امکان کپی خودکار نبود؛ متن را دستی انتخاب کنید.', 'error');
        }
    };

    const handleDownloadFile = async (doc) => {
        setDownloadingId(`f-${doc.index}`);
        try {
            await api.downloadCourseExerciseFile(course.id, activeEx.id, doc.index, doc.filename);
        } catch (err) {
            if (showToast) showToast(err?.message || 'خطا در دانلود فایل', 'error');
        } finally {
            setDownloadingId(null);
        }
    };

    const handleDownloadZip = async (includeLate = false) => {
        setDownloadingId('zip');
        try {
            await api.downloadCourseExerciseZip(course.id, activeEx.id, includeLate);
        } catch (err) {
            if (showToast) showToast(err?.message || 'خطا در دانلود فایل ZIP', 'error');
        } finally {
            setDownloadingId(null);
        }
    };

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

        const cleanedPrompts = {};
        ['1', '2', '3', '4'].forEach((k) => {
            const v = (stepPrompts[k] || '').trim();
            if (v) cleanedPrompts[k] = v;
        });
        const cleanNotes = (extraNotes || '').trim();
        const cleanFile = (uploadedFileText || '').trim();

        if (Object.keys(cleanedPrompts).length === 0 && !cleanNotes && !cleanFile) {
            if (showToast) showToast('لطفاً حداقل در یکی از گام‌ها پرامپت خود را بنویسید یا فایل جواب را بارگذاری کنید.', 'error');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.submitCourseExercise(course.id, activeEx.id, {
                step_prompts: cleanedPrompts,
                own_prompt: '',
                ai_outputs_or_notes: cleanNotes,
                imported_report_text: cleanFile ? `[فایل بارگذاری‌شده: ${uploadedFileName}]\n${cleanFile}` : '',
                self_check_summary: {},
                spent_seconds: 0,
            });
            setJustSubmittedNotice(
                res?.message ||
                'پاسخ‌های شما با موفقیت ثبت شد. تمرین توسط هوش مصنوعی نمره‌دهی خواهد شد و نمره همراه با نقاط ضعف به‌صورت کلیدواژه در پروفایل شما نمایش داده می‌شود.'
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

    const renderDocList = (docsList) => {
        if (!docsList || docsList.length === 0) return null;
        return (
            <div className="space-y-2.5">
                {docsList.map((doc) => {
                    const isOpen = !!openDocIndices[doc.index];
                    return (
                        <div key={doc.index} className="rounded-2xl bg-white/[0.02] border border-white/[0.07] overflow-hidden transition-all">
                            <div className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setOpenDocIndices(p => ({ ...p, [doc.index]: !p[doc.index] }))}
                                    className="flex items-center gap-3 text-right flex-1 min-w-0 group"
                                >
                                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-primary/15 border border-primary/25 text-purple-200 shrink-0">
                                        {doc.doc_type}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-xs md:text-sm font-bold text-slate-100 group-hover:text-primary transition-colors truncate">
                                            {doc.title}
                                        </div>
                                        {doc.hint && (
                                            <div className="text-[11px] text-slate-400 truncate mt-0.5">{doc.hint}</div>
                                        )}
                                    </div>
                                    {isOpen ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
                                </button>

                                {doc.has_download && (
                                    <button
                                        type="button"
                                        disabled={downloadingId === `f-${doc.index}`}
                                        onClick={() => handleDownloadFile(doc)}
                                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-primary/20 border border-white/[0.08] hover:border-primary/35 text-[11px] font-bold text-slate-200 hover:text-white flex items-center gap-1.5 shrink-0 transition-all"
                                    >
                                        {downloadingId === `f-${doc.index}` ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} className="text-cyan-400" />}
                                        <span>دانلود {doc.filename?.split('.').pop()?.toUpperCase()}</span>
                                    </button>
                                )}
                            </div>

                            {isOpen && doc.preview_html && (
                                <div className="px-4 pb-4 pt-2 border-t border-white/[0.05] bg-black/20">
                                    <div
                                        className="exercise-doc-preview"
                                        dangerouslySetInnerHTML={{ __html: doc.preview_html }}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="min-h-[65vh] flex flex-col items-center justify-center gap-4">
                <Loader2 size={36} className="text-primary animate-spin" />
                <p className="text-sm font-bold text-slate-300">در حال بارگذاری تمرین عملی دپارتمان...</p>
            </div>
        );
    }

    const steps = detail?.steps || [];
    const allDocs = detail?.documents || [];
    const initialDocs = allDocs.filter(d => !d.late);
    const completedStepsCount = steps.filter(s => (stepPrompts[String(s.step)] || '').trim().length > 0).length;
    const activeStepObj = activeTab.startsWith('step-') ? steps.find(s => `step-${s.step}` === activeTab) : null;

    return (
        <div className="flex flex-col gap-5 animate-in fade-in duration-300">
            {/* Hero Header */}
            <div className="relative bg-dark-lighter/80 backdrop-blur-xl border border-primary/25 rounded-[2rem] p-6 md:p-7 overflow-hidden shadow-2xl">
                <div className="absolute -top-24 -left-24 w-72 h-72 bg-primary/15 blur-[110px] rounded-full pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-indigo-500/15 blur-[110px] rounded-full pointer-events-none" />

                <div className="relative z-10 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={onBack}
                            className="inline-flex items-center gap-2 text-slate-300 hover:text-white text-xs md:text-sm font-bold bg-dark-lightest/60 hover:bg-dark-lightest px-4 py-2 rounded-xl border border-white/[0.08] transition-all group"
                        >
                            <ChevronRight size={17} className="group-hover:translate-x-1 transition-transform" />
                            <span>بازگشت به صفحه دوره</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-2">
                            {data?.can_browse_all && (
                                <select
                                    value={deptFilter}
                                    onChange={(e) => setDeptFilter(e.target.value)}
                                    className="bg-dark-lightest/90 border border-primary/30 text-slate-200 text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-primary"
                                >
                                    <option value="">دپارتمان من ({data.user_department || 'تعیین‌نشده'})</option>
                                    <option value="__ALL__">همه تمرین‌ها (۱۴ تمرین)</option>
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

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-purple-200 text-[11px] font-bold mb-2">
                                <Sparkles size={12} className="text-primary" />
                                <span>
                                    {data?.course_title || course?.short_title || course?.title}
                                    {data?.active_department ? ` · دپارتمان ${data.active_department}` : ''}
                                </span>
                            </div>
                            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                                {detail?.title || activeEx?.title || 'تمرین عملی دپارتمان'}
                            </h1>
                            {(detail?.subtitle || activeEx?.subtitle) && (
                                <p className="text-xs md:text-sm text-slate-300 mt-1.5 leading-relaxed max-w-3xl">
                                    {detail?.subtitle || activeEx?.subtitle}
                                </p>
                            )}
                        </div>

                        {steps.length > 0 && (
                            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.07] shrink-0">
                                <div className="text-right">
                                    <div className="text-[10px] text-slate-400">پرامپت‌های نوشته‌شده</div>
                                    <div className="text-sm font-black text-white">
                                        {completedStepsCount} از {steps.length} گام
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('submit')}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-xs font-extrabold transition-all"
                                >
                                    ارسال نهایی
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* No Department Info / General Exercise Banner */}
            {!data?.has_department && exercises.length > 0 && (
                <div className="px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <Settings size={16} className="text-amber-300 shrink-0" />
                        <span>
                            هنوز دپارتمانی برای شما ثبت نشده است؛ بنابراین <strong>تمرین عمومی</strong> برای شما نمایش داده شده است.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/35 text-amber-200 font-bold text-[11px] transition-all shrink-0"
                    >
                        انتخاب دپارتمان در تنظیمات
                    </button>
                </div>
            )}

            {/* Empty Fallback if no exercise exists */}
            {!data?.has_department && exercises.length === 0 && (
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

            {/* Multi-Exercise Switcher */}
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

            {/* Submission Notice / AI Evaluation Card */}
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

            {/* Native Step Tabs & Content */}
            {activeEx && (
                detailLoading ? (
                    <div className="bg-dark-lighter/80 border border-white/[0.06] rounded-3xl p-12 flex flex-col items-center justify-center gap-3">
                        <Loader2 size={28} className="text-primary animate-spin" />
                        <span className="text-xs text-slate-400">در حال آماده‌سازی مراحل و مدارک تمرین...</span>
                    </div>
                ) : detail ? (
                    <div className="flex flex-col gap-5">
                        {/* Step Navigation Tabs */}
                        <div className="bg-dark-lighter/80 border border-white/[0.06] rounded-2xl p-2 flex items-center gap-2 overflow-x-auto">
                            <button
                                type="button"
                                onClick={() => setActiveTab('overview')}
                                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${
                                    activeTab === 'overview'
                                        ? 'bg-primary text-white shadow-lg shadow-primary/25'
                                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                                }`}
                            >
                                <BookOpen size={14} />
                                <div className="text-right">
                                    <div>پرونده و مدارک</div>
                                </div>
                            </button>

                            {steps.map((st) => {
                                const tabId = `step-${st.step}`;
                                const isActive = activeTab === tabId;
                                const isFilled = (stepPrompts[String(st.step)] || '').trim().length > 0;
                                return (
                                    <button
                                        key={st.step}
                                        type="button"
                                        onClick={() => setActiveTab(tabId)}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all border ${
                                            isActive
                                                ? 'bg-primary text-white border-primary shadow-lg shadow-primary/25'
                                                : isFilled
                                                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200 hover:bg-emerald-500/15'
                                                    : 'bg-white/[0.02] border-transparent text-slate-400 hover:text-white hover:bg-white/[0.05]'
                                        }`}
                                    >
                                        {isFilled && (
                                            <CheckCircle size={13} className={isActive ? 'text-white' : 'text-emerald-400'} />
                                        )}
                                        <div className="text-right leading-tight">
                                            <div>{st.tab_label || `گام ${st.step}`}</div>
                                            {st.nav_subtitle && (
                                                <div className={`text-[10px] font-normal mt-0.5 ${isActive ? 'text-purple-100' : 'text-slate-500'}`}>
                                                    {st.nav_subtitle}
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}

                            <button
                                type="button"
                                onClick={() => setActiveTab('submit')}
                                className={`mr-auto px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shrink-0 transition-all ${
                                    activeTab === 'submit'
                                        ? 'bg-gradient-to-l from-emerald-500 to-teal-500 text-white shadow-lg'
                                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30'
                                }`}
                            >
                                <Send size={14} />
                                <span>ارسال نهایی ({completedStepsCount}/{steps.length})</span>
                            </button>
                        </div>

                        {/* TAB 0: Overview & Case Files */}
                        {activeTab === 'overview' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                                <div className="lg:col-span-5 space-y-5">
                                    <div className="bg-dark-lighter/80 border border-white/[0.07] rounded-3xl p-6 space-y-4 shadow-xl">
                                        <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                                            <Target size={18} className="text-primary" /> موقعیت و صورت مسئله
                                        </h2>
                                        {detail.case_note_html && (
                                            <div
                                                className="px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/25 text-xs text-purple-200 leading-relaxed"
                                                dangerouslySetInnerHTML={{ __html: detail.case_note_html }}
                                            />
                                        )}
                                        <div className="space-y-3 text-xs md:text-sm text-slate-300 leading-relaxed">
                                            {(detail.scenario_paragraphs || []).map((pHtml, idx) => (
                                                <p key={idx} dangerouslySetInnerHTML={{ __html: pHtml }} />
                                            ))}
                                        </div>
                                    </div>

                                    {detail.expected_outcomes?.length > 0 && (
                                        <div className="bg-dark-lighter/80 border border-emerald-500/20 rounded-3xl p-6 space-y-3 shadow-xl">
                                            <h3 className="text-sm font-extrabold text-emerald-300 flex items-center gap-2">
                                                <CheckCircle size={16} /> {detail.outcomes_heading}
                                            </h3>
                                            <ul className="space-y-2">
                                                {detail.expected_outcomes.map((item, i) => (
                                                    <li key={i} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                                                        <span>{item}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('step-1')}
                                        className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-primary to-indigo-600 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
                                    >
                                        <span>شروع گام ۱</span>
                                        <ChevronLeft size={16} />
                                    </button>
                                </div>

                                <div className="lg:col-span-7 bg-dark-lighter/80 border border-white/[0.07] rounded-3xl p-6 space-y-4 shadow-xl">
                                    <div className="flex items-center justify-between gap-3 flex-wrap">
                                        <div>
                                            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                                                <FileText size={18} className="text-cyan-400" /> مدارک پرونده ({initialDocs.length} مدرک)
                                            </h2>
                                            <p className="text-[11px] text-slate-400 mt-0.5">
                                                می‌توانید مدارک را همینجا مشاهده کنید یا برای کار با هوش مصنوعی دانلود نمایید.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={downloadingId === 'zip'}
                                            onClick={() => handleDownloadZip(false)}
                                            className="px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-bold flex items-center gap-2 transition-all"
                                        >
                                            {downloadingId === 'zip' ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                                            <span>دانلود همه مدارک (ZIP)</span>
                                        </button>
                                    </div>

                                    {renderDocList(initialDocs)}
                                </div>
                            </div>
                        )}

                        {/* TABS 1..4: Each Step with Documents + Prompt Answer Box */}
                        {activeStepObj && (() => {
                            const st = activeStepObj;
                            const stepDocs = allDocs.filter(d => (st.doc_indices || []).includes(d.index));
                            const currentIdx = steps.findIndex(s => s.step === st.step);
                            const prevStep = currentIdx > 0 ? steps[currentIdx - 1] : null;
                            const nextStep = currentIdx < steps.length - 1 ? steps[currentIdx + 1] : null;
                            const promptVal = stepPrompts[String(st.step)] || '';

                            return (
                                <div className="bg-dark-lighter/80 border border-white/[0.07] rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
                                    {/* Step Title & Task */}
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-purple-200">
                                                {st.badge}
                                            </span>
                                            {st.duration_hint && (
                                                <span className="text-[11px] text-slate-400">{st.duration_hint}</span>
                                            )}
                                        </div>

                                        <h2 className="text-xl md:text-2xl font-black text-white">{st.title}</h2>

                                        {st.narrative_paragraphs?.length > 0 && (
                                            <div className="rounded-2xl bg-amber-500/[0.07] border border-amber-500/25 p-4 space-y-2 text-xs md:text-sm text-amber-100 leading-relaxed">
                                                {st.narrative_paragraphs.map((pHtml, i) => (
                                                    <p key={i} dangerouslySetInnerHTML={{ __html: pHtml }} />
                                                ))}
                                            </div>
                                        )}

                                        <div className="rounded-2xl bg-primary/[0.08] border border-primary/25 p-5 space-y-2">
                                            <div className="text-xs font-extrabold text-primary">کاری که در این بخش باید انجام دهید:</div>
                                            <p
                                                className="text-xs md:text-sm text-slate-100 leading-relaxed"
                                                dangerouslySetInnerHTML={{ __html: st.task_html }}
                                            />
                                            {st.where_text && (
                                                <p className="text-[11px] text-slate-400 pt-2 border-t border-white/[0.06]">
                                                    <strong className="text-slate-300">مدارک مرتبط: </strong>
                                                    {st.where_text}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Step Relevant Documents */}
                                    {stepDocs.length > 0 && (
                                        <div className="space-y-2.5">
                                            <div className="text-xs font-extrabold text-slate-300">مدارک مورد نیاز این گام:</div>
                                            {renderDocList(stepDocs)}
                                        </div>
                                    )}

                                    {/* Prompt Input Box as Answer for this Step */}
                                    {(() => {
                                        const stepKey = String(st.step);
                                        const stepCheckState = stepChecks[stepKey] || { used_attempts: 0, max_attempts: 2, remaining_attempts: 2, history: [] };
                                        const checkHistory = stepCheckState.history || [];
                                        const remainingChecks = stepCheckState.remaining_attempts ?? Math.max(0, 2 - checkHistory.length);
                                        const isCheckingThis = checkingStep === st.step;
                                        const selectedAttemptNo = selectedAttemptByStep[stepKey] || (checkHistory.length > 0 ? checkHistory[checkHistory.length - 1].attempt_number : null);
                                        const activeCheck = checkHistory.find(h => h.attempt_number === selectedAttemptNo) || checkHistory[checkHistory.length - 1] || null;
                                        const renderMd = (md) => {
                                            try {
                                                return window.marked ? window.marked.parse(md || '') : (md || '');
                                            } catch {
                                                return md || '';
                                            }
                                        };

                                        return (
                                            <div className="space-y-4">
                                                <div className="rounded-2xl bg-dark/70 border border-emerald-500/30 p-5 space-y-3">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <label className="text-sm font-extrabold text-white flex items-center gap-2">
                                                            <Sparkles size={16} className="text-emerald-400" />
                                                            <span>متن پرامپت شما (پاسخ این گام)</span>
                                                        </label>
                                                        <div className="flex items-center gap-2.5">
                                                            {draftSaveState === 'saving' ? (
                                                                <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
                                                                    <Loader2 size={12} className="animate-spin" /> در حال ذخیره در دیتابیس...
                                                                </span>
                                                            ) : (promptVal.trim() || draftSaveState === 'saved') ? (
                                                                <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                                                                    <CheckCircle size={12} /> ذخیره‌شده در دیتابیس
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    </div>

                                                    <textarea
                                                        rows={6}
                                                        value={promptVal}
                                                        onChange={(e) => updateStepPrompt(st.step, e.target.value)}
                                                        onBlur={() => {
                                                            if (activeEx?.id) persistDraftsToDb(activeEx.id, stepPromptsRef.current);
                                                        }}
                                                        placeholder={`پرامپتی که برای حل «${st.nav_subtitle || st.title}» طراحی کرده‌اید اینجا بنویسید...`}
                                                        className="w-full bg-dark-lighter border border-white/10 focus:border-emerald-400 rounded-2xl px-4 py-3 text-xs md:text-sm text-slate-100 leading-relaxed focus:outline-none resize-y"
                                                    />

                                                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <button
                                                                type="button"
                                                                disabled={!promptVal.trim() || remainingChecks <= 0 || isCheckingThis || checkingStep !== null}
                                                                onClick={() => handleCheckStepPrompt(st.step)}
                                                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all border ${
                                                                    remainingChecks <= 0
                                                                        ? 'bg-white/[0.03] border-white/10 text-slate-400 cursor-not-allowed'
                                                                        : 'bg-gradient-to-l from-indigo-500/25 to-purple-500/25 hover:from-indigo-500/35 hover:to-purple-500/35 border-indigo-400/40 text-indigo-100 shadow-md disabled:opacity-45'
                                                                }`}
                                                            >
                                                                {isCheckingThis ? (
                                                                    <Loader2 size={14} className="animate-spin text-indigo-300" />
                                                                ) : remainingChecks <= 0 ? (
                                                                    <Lock size={14} className="text-slate-400" />
                                                                ) : (
                                                                    <Zap size={14} className="text-amber-300" />
                                                                )}
                                                                <span>
                                                                    {isCheckingThis
                                                                        ? 'در حال اجرا و مقایسه با پاسخ واقعی...'
                                                                        : remainingChecks <= 0
                                                                            ? 'سنجش این گام تکمیل شد (۰ از ۲)'
                                                                            : `سنجش پرامپت و مقایسه با پاسخ واقعی (${remainingChecks} از ۲)`}
                                                                </span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => copyStepWithDocs(st)}
                                                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-bold text-slate-200 transition-all"
                                                            >
                                                                <Copy size={14} className="text-primary" />
                                                                <span>کپی پرامپت + مدارک</span>
                                                            </button>
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => setActiveTab(prevStep ? `step-${prevStep.step}` : 'overview')}
                                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold text-slate-300"
                                                            >
                                                                <ChevronRight size={14} />
                                                                <span>{prevStep ? prevStep.tab_label : 'پرونده و مدارک'}</span>
                                                            </button>

                                                            {nextStep ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setActiveTab(`step-${nextStep.step}`)}
                                                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary hover:brightness-110 text-xs font-extrabold text-white shadow-md transition-all"
                                                                >
                                                                    <span>گام بعدی: {nextStep.tab_label}</span>
                                                                    <ChevronLeft size={14} />
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setActiveTab('submit')}
                                                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-l from-emerald-500 to-teal-500 hover:brightness-110 text-xs font-extrabold text-white shadow-md transition-all"
                                                                >
                                                                    <span>رفتن به ارسال نهایی</span>
                                                                    <ChevronLeft size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Per-Step AI Output & Ground-Truth Comparison Result */}
                                                {activeCheck && (
                                                    <div className="rounded-3xl bg-dark/80 border border-indigo-500/30 p-5 md:p-6 space-y-5 shadow-xl">
                                                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/[0.07]">
                                                            <div className="flex items-center gap-3">
                                                                <div className={`w-12 h-12 rounded-2xl border flex flex-col items-center justify-center shrink-0 ${
                                                                    activeCheck.match_score >= 85
                                                                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                                                        : activeCheck.match_score >= 55
                                                                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                                                                            : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                                                                }`}>
                                                                    <span className="text-base font-black leading-none">{activeCheck.match_score}%</span>
                                                                    <span className="text-[9px] mt-0.5">تطابق</span>
                                                                </div>
                                                                <div>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <span className="text-sm font-black text-white">نتیجه سنجش پرامپت (نوبت {activeCheck.attempt_number} از ۲)</span>
                                                                        <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg border ${
                                                                            activeCheck.match_score >= 85
                                                                                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                                                                : activeCheck.match_score >= 55
                                                                                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                                                                                    : 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                                                                        }`}>
                                                                            {activeCheck.verdict}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-[11px] text-slate-400 mt-0.5">
                                                                        ارزیابی با مدل <span dir="ltr" className="text-indigo-300 font-mono">{activeCheck.model_used || 'gemini-flash-latest'}</span> در برابر پاسخ مرجع مسئله
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            {checkHistory.length > 1 && (
                                                                <div className="flex items-center gap-1.5 bg-white/[0.04] p-1 rounded-xl border border-white/[0.06]">
                                                                    {checkHistory.map((item) => (
                                                                        <button
                                                                            key={item.id || item.attempt_number}
                                                                            type="button"
                                                                            onClick={() => setSelectedAttemptByStep(prev => ({ ...prev, [stepKey]: item.attempt_number }))}
                                                                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                                                                                activeCheck.attempt_number === item.attempt_number
                                                                                    ? 'bg-indigo-500 text-white shadow'
                                                                                    : 'text-slate-400 hover:text-white'
                                                                            }`}
                                                                        >
                                                                            نوبت {item.attempt_number} ({item.match_score}%)
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {activeCheck.component_scores && (
                                                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                                                {[
                                                                    { key: 'task_clarity', label: 'شفافیت هدف' },
                                                                    { key: 'output_format', label: 'ساختار خروجی' },
                                                                    { key: 'constraints_edge_cases', label: 'قوانین و استثناها' },
                                                                    { key: 'verification_role', label: 'نقش / روش کنترل' },
                                                                    { key: 'output_accuracy', label: 'تطابق خروجی' },
                                                                ].map((metric) => {
                                                                    const val = Number(activeCheck.component_scores?.[metric.key] ?? 0);
                                                                    const barCls = val >= 80
                                                                        ? 'bg-emerald-400'
                                                                        : val >= 50
                                                                            ? 'bg-amber-400'
                                                                            : 'bg-rose-400';
                                                                    const txtCls = val >= 80
                                                                        ? 'text-emerald-300'
                                                                        : val >= 50
                                                                            ? 'text-amber-300'
                                                                            : 'text-rose-300';
                                                                    return (
                                                                        <div key={metric.key} className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2 space-y-1.5">
                                                                            <div className="flex items-center justify-between gap-1 text-[10px]">
                                                                                <span className="text-slate-300 font-bold truncate">{metric.label}</span>
                                                                                <span className={`font-black ${txtCls}`}>{val}%</span>
                                                                            </div>
                                                                            <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden">
                                                                                <div className={`h-full ${barCls} rounded-full transition-all`} style={{ width: `${Math.max(0, Math.min(100, val))}%` }} />
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}

                                                        {activeCheck.comparison_summary && (
                                                            <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
                                                                {activeCheck.comparison_summary}
                                                            </p>
                                                        )}

                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                                            {activeCheck.matched_points?.length > 0 && (
                                                                <div className="rounded-2xl bg-emerald-500/[0.06] border border-emerald-500/20 p-4 space-y-2">
                                                                    <div className="text-xs font-extrabold text-emerald-300">موارد منطبق با پاسخ واقعی</div>
                                                                    <ul className="space-y-1.5">
                                                                        {activeCheck.matched_points.map((pt, i) => (
                                                                            <li key={i} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                                                                                <span>{pt}</span>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}

                                                            {activeCheck.missing_or_wrong_points?.length > 0 && (
                                                                <div className="rounded-2xl bg-rose-500/[0.06] border border-rose-500/20 p-4 space-y-2">
                                                                    <div className="text-xs font-extrabold text-rose-300">موارد جاافتاده یا نیازمند اصلاح</div>
                                                                    <ul className="space-y-1.5">
                                                                        {activeCheck.missing_or_wrong_points.map((pt, i) => (
                                                                            <li key={i} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                                                                                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                                                                                <span>{pt}</span>
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {activeCheck.prompt_improvement_tip && (
                                                            <div className="rounded-2xl bg-amber-500/[0.07] border border-amber-500/25 px-4 py-3 text-xs text-amber-100 leading-relaxed">
                                                                <strong className="text-amber-300">راهنمای بهبود پرامپت: </strong>
                                                                {activeCheck.prompt_improvement_tip}
                                                            </div>
                                                        )}

                                                        <div className="rounded-2xl bg-black/30 border border-white/[0.08] p-4 space-y-2.5">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-xs font-extrabold text-cyan-300 flex items-center gap-2">
                                                                    <Bot size={15} /> خروجی تولیدشده توسط هوش مصنوعی برای پرامپت شما
                                                                </span>
                                                            </div>
                                                            <div
                                                                className="prose prose-sm prose-invert prose-purple max-w-none text-xs md:text-sm text-slate-200 max-h-96 overflow-y-auto pr-1"
                                                                dangerouslySetInnerHTML={{ __html: renderMd(activeCheck.ai_output) }}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>
                            );
                        })()}

                        {/* FINAL TAB: Review Steps + Optional Answer File Upload + Final Submit */}
                        {activeTab === 'submit' && (
                            <form onSubmit={handleSubmit} className="bg-dark-lighter/85 border border-emerald-500/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                                    <div>
                                        <h2 className="text-lg font-black text-white flex items-center gap-2">
                                            <Send size={18} className="text-emerald-400" /> جمع‌بندی و ارسال نهایی پاسخ‌ها
                                        </h2>
                                        <p className="text-xs text-slate-400 mt-1">
                                            پرامپت‌هایی که در تب هر گام نوشته‌اید اینجا بررسی می‌شوند؛ همچنین در صورت نیاز فایل خروجی یا توضیح نهایی را بارگذاری کنید.
                                        </p>
                                    </div>
                                    <span className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 shrink-0">
                                        {completedStepsCount} از {steps.length} گام دارای پاسخ
                                    </span>
                                </div>

                                {/* Step Prompts Checklist */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {steps.map((st) => {
                                        const val = (stepPrompts[String(st.step)] || '').trim();
                                        return (
                                            <button
                                                key={st.step}
                                                type="button"
                                                onClick={() => setActiveTab(`step-${st.step}`)}
                                                className={`text-right p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                                                    val
                                                        ? 'bg-emerald-500/[0.06] border-emerald-500/25 hover:border-emerald-400/50'
                                                        : 'bg-white/[0.02] border-white/[0.07] hover:border-primary/40'
                                                }`}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-xs font-extrabold text-white">
                                                        {st.tab_label}{st.nav_subtitle ? ` — ${st.nav_subtitle}` : ''}
                                                    </div>
                                                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                                                        {val || 'پرامپتی وارد نشده — برای نوشتن پاسخ کلیک کنید'}
                                                    </p>
                                                </div>
                                                {val ? (
                                                    <CheckCircle size={17} className="text-emerald-400 shrink-0 mt-0.5" />
                                                ) : (
                                                    <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-md shrink-0">
                                                        تکمیل نشده
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* File Upload Zone */}
                                    <div>
                                        <label className="block text-xs font-bold text-slate-200 mb-2">
                                            بارگذاری فایل خروجی یا گزارش نهایی (اختیاری)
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
                                            className={`h-[146px] rounded-2xl border-2 border-dashed p-5 flex items-center justify-center text-center cursor-pointer transition-all ${
                                                dragOver
                                                    ? 'border-emerald-400 bg-emerald-500/15'
                                                    : uploadedFileName
                                                        ? 'border-emerald-500/45 bg-emerald-500/[0.07]'
                                                        : 'border-white/15 hover:border-emerald-400/50 bg-white/[0.02]'
                                            }`}
                                        >
                                            {parsingFile ? (
                                                <div className="flex flex-col items-center gap-2">
                                                    <Loader2 size={22} className="text-emerald-400 animate-spin" />
                                                    <span className="text-xs font-bold text-slate-200">در حال خواندن فایل...</span>
                                                </div>
                                            ) : uploadedFileName ? (
                                                <div className="w-full flex items-center justify-between gap-2 text-right">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <CheckCircle size={18} className="text-emerald-400 shrink-0" />
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-extrabold text-emerald-200 truncate">{uploadedFileName}</p>
                                                            <p className="text-[10px] text-slate-400">فایل آماده ارسال است</p>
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
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="space-y-1.5">
                                                    <FileText size={24} className="mx-auto text-emerald-400" />
                                                    <p className="text-xs font-extrabold text-white">انتخاب فایل یا رها کردن در اینجا</p>
                                                    <p className="text-[10px] text-slate-400">اکسل (XLSX)، PDF، Word، TXT، CSV</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Extra Output / Notes */}
                                    <div>
                                        <label className="block text-xs font-bold text-slate-200 mb-2">
                                            خروجی نهایی هوش مصنوعی یا توضیحات تکمیلی (اختیاری)
                                        </label>
                                        <textarea
                                            rows={5}
                                            value={extraNotes}
                                            onChange={(e) => updateExtraNotes(e.target.value)}
                                            placeholder="در صورت تمایل نتیجه نهایی، جدول یا توضیح کوتاهی که با پرامپت‌ها به دست آوردید اینجا قرار دهید..."
                                            className="w-full h-[146px] bg-dark border border-white/10 focus:border-emerald-400 rounded-2xl px-4 py-3 text-xs text-slate-100 leading-relaxed focus:outline-none resize-none"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/[0.07]">
                                    <p className="text-xs text-slate-300 leading-relaxed">
                                        پس از ارسال، پاسخ‌های شما توسط هوش مصنوعی نمره‌دهی شده و نمره همراه با کلیدواژه‌های نقاط ضعف در پروفایل شما ثبت خواهد شد.
                                    </p>
                                    <button
                                        type="submit"
                                        disabled={submitting || parsingFile}
                                        className="px-7 py-3.5 rounded-2xl bg-gradient-to-l from-emerald-500 to-teal-500 hover:brightness-110 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(16,185,129,0.3)] transition-all disabled:opacity-50 shrink-0"
                                    >
                                        {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                        <span>ارسال نهایی برای نمره‌دهی هوشمند</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                ) : null
            )}
        </div>
    );
}

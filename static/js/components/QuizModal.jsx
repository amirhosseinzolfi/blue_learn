const { X, CheckCircle, Trophy, RefreshCw, Sparkles, Loader2, Target, ChevronLeft } = window.Icons;

const OPTION_LETTERS_FA = ['الف', 'ب', 'ج', 'د'];

function QuizModal({ item, onClose, onQuizSubmitted, onGoToNextSession }) {
    const [loading, setLoading] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [quiz, setQuiz] = React.useState(null);
    const [answers, setAnswers] = React.useState({});
    const [result, setResult] = React.useState(null);
    const bodyRef = React.useRef(null);

    const loadQuiz = async (regenerate = false) => {
        setLoading(true);
        setError(null);
        setResult(null);
        setAnswers({});
        try {
            const data = await api.generateQuiz(item.id, regenerate, 5);
            setQuiz(data);
        } catch (err) {
            const detail = err?.response?.data?.detail || 'خطا در تولید سوالات آزمون. لطفاً اتصال و کلید API خود را بررسی کنید.';
            setError(detail);
        } finally {
            setLoading(false);
            if (bodyRef.current) bodyRef.current.scrollTo({ top: 0 });
        }
    };

    React.useEffect(() => {
        if (item?.id) loadQuiz(false);
    }, [item?.id]);

    // Always jump smoothly to top when exam result is displayed
    React.useEffect(() => {
        if (result && bodyRef.current) {
            bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [result]);

    const questions = quiz?.questions || [];
    const answeredCount = Object.keys(answers).length;
    const allAnswered = questions.length > 0 && answeredCount === questions.length;

    const handleSelectOption = (qIdx, optIdx) => {
        if (result || submitting) return;
        setAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
    };

    const handleSubmit = async () => {
        if (!quiz || !allAnswered || submitting) return;
        setSubmitting(true);
        setError(null);
        try {
            const orderedAnswers = questions.map((_, idx) => (answers[idx] !== undefined ? answers[idx] : -1));
            const res = await api.submitQuiz(item.id, quiz.quiz_id, orderedAnswers);
            setResult(res);
            if (onQuizSubmitted) onQuizSubmitted(res);
        } catch (err) {
            const detail = err?.response?.data?.detail || 'خطا در ثبت و تصحیح آزمون. لطفاً دوباره تلاش کنید.';
            setError(detail);
        } finally {
            setSubmitting(false);
        }
    };

    const getScoreTheme = (score) => {
        if (score >= 80) return { text: 'text-emerald-400', bg: 'bg-emerald-500/10', pill: 'bg-emerald-500/15 text-emerald-300', label: 'عالی! تسلط کامل' };
        if (score >= 70) return { text: 'text-sky-400', bg: 'bg-sky-500/10', pill: 'bg-sky-500/15 text-sky-300', label: 'قبول شدید!' };
        return { text: 'text-rose-400', bg: 'bg-rose-500/10', pill: 'bg-rose-500/15 text-rose-300', label: 'نمره قبولی کسب نشد — دوباره تلاش کنید' };
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-3 sm:p-6" dir="rtl">
            <div className="bg-[#13121d] border border-white/[0.07] rounded-[1.75rem] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-[0_25px_70px_rgba(0,0,0,0.75)] overflow-hidden">
                {/* Minimal Header */}
                <div className="px-6 py-4 border-b border-white/[0.05] flex items-center justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-primary text-[11px] font-bold mb-0.5">
                            <Target size={13} />
                            <span>آزمون پایان جلسه</span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-white truncate">{item?.title}</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors shrink-0"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div ref={bodyRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                    {loading && (
                        <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
                            <Loader2 size={28} className="text-primary animate-spin" />
                            <h4 className="text-sm font-bold text-white">در حال طراحی سوالات آزمون...</h4>
                            <p className="text-xs text-slate-400 max-w-xs">لطفاً چند لحظه صبر کنید.</p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="p-6 rounded-2xl bg-rose-500/10 text-center space-y-4">
                            <p className="text-sm font-semibold text-rose-200 leading-relaxed">{error}</p>
                            <button
                                type="button"
                                onClick={() => loadQuiz(false)}
                                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-bold transition-colors"
                            >
                                <RefreshCw size={14} /> تلاش مجدد
                            </button>
                        </div>
                    )}

                    {/* Questions View — Minimal & Borderless */}
                    {!loading && !error && quiz && !result && (
                        <>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-400">
                                        پاسخ داده شده: <strong className="text-white">{answeredCount}</strong> از {questions.length}
                                    </span>
                                    {quiz.best_score !== null && quiz.best_score !== undefined && (
                                        <span className="text-slate-400">
                                            بهترین نمره قبلی:{' '}
                                            <strong className={quiz.best_score >= 70 ? 'text-emerald-400' : 'text-rose-400'}>
                                                {Math.round(quiz.best_score)}%
                                            </strong>
                                        </span>
                                    )}
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-l from-primary to-indigo-500 transition-all duration-300"
                                        style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-5">
                                {questions.map((q, qIdx) => {
                                    const selected = answers[qIdx];
                                    const isEng = isEnglish(q.question);
                                    return (
                                        <div key={q.id || qIdx} className="p-5 sm:p-6 rounded-2xl bg-white/[0.025] space-y-4">
                                            <div className="flex items-start gap-3">
                                                <span className="w-7 h-7 rounded-lg bg-primary/15 text-primary text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                                    {qIdx + 1}
                                                </span>
                                                <p className={`text-[15.5px] sm:text-[16px] font-bold text-white leading-[1.8] flex-1 ${isEng ? 'ltr-content' : ''}`}>
                                                    {q.question}
                                                </p>
                                            </div>

                                            <div className="space-y-2.5 pr-10">
                                                {(q.options || []).map((opt, optIdx) => {
                                                    const isSelected = selected === optIdx;
                                                    return (
                                                        <button
                                                            key={optIdx}
                                                            type="button"
                                                            onClick={() => handleSelectOption(qIdx, optIdx)}
                                                            className={`w-full text-right px-4 py-3.5 rounded-xl transition-all flex items-center gap-3 ${
                                                                isSelected
                                                                    ? 'bg-primary/20 text-white ring-1 ring-primary/50'
                                                                    : 'bg-white/[0.03] hover:bg-white/[0.06] text-slate-200'
                                                            }`}
                                                        >
                                                            <span className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${
                                                                isSelected ? 'bg-primary text-white' : 'bg-white/[0.06] text-slate-400'
                                                            }`}>
                                                                {OPTION_LETTERS_FA[optIdx] || (optIdx + 1)}
                                                            </span>
                                                            <span className={`text-[14px] leading-[1.7] flex-1 ${isEnglish(opt) ? 'ltr-content' : ''}`}>
                                                                {opt}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Graded Result Report — Clean, Modern & Minimal */}
                    {!loading && result && (() => {
                        const theme = getScoreTheme(result.score_percent);
                        const passed = Boolean(result.passed || result.quiz_passed);
                        return (
                            <div className="space-y-6">
                                {/* Summary Banner */}
                                <div className={`p-5 rounded-2xl ${theme.bg} flex items-center justify-between gap-4`}>
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className={`w-12 h-12 rounded-2xl bg-black/25 flex items-center justify-center shrink-0 ${theme.text}`}>
                                            <Trophy size={24} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className={`text-sm font-extrabold ${theme.text}`}>{theme.label}</p>
                                            <p className="text-xs text-slate-300 mt-0.5">
                                                پاسخ صحیح: <strong className="text-white">{result.correct_count}</strong> از {result.total_questions} سوال
                                            </p>
                                            <p className="text-[11px] text-slate-400 mt-1">
                                                {passed
                                                    ? (result.unlocked_next_item_title
                                                        ? `جلسه بعدی («${result.unlocked_next_item_title}») باز شد.`
                                                        : 'این جلسه با موفقیت تکمیل شد.')
                                                    : 'حداقل نمره قبولی ۷۰٪ است. لطفاً مرور کنید و دوباره آزمون دهید.'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-center shrink-0">
                                        <div className={`text-3xl sm:text-4xl font-black tracking-tight ${theme.text}`}>
                                            {Math.round(result.score_percent)}%
                                        </div>
                                        <div className="text-[10.5px] text-slate-400 mt-0.5">نمره شما</div>
                                    </div>
                                </div>

                                {/* Compact Concepts Strip (No Heavy Boxes) */}
                                {(result.strong_concepts?.length > 0 || result.weak_concepts?.length > 0) && (
                                    <div className="space-y-2.5">
                                        {result.strong_concepts?.length > 0 && (
                                            <div className="flex items-center flex-wrap gap-1.5">
                                                <span className="text-[11px] font-bold text-emerald-400 ml-1">نقاط قوت:</span>
                                                {result.strong_concepts.map((c, idx) => (
                                                    <span key={idx} className="text-[11px] px-2.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-200">{c}</span>
                                                ))}
                                            </div>
                                        )}
                                        {result.weak_concepts?.length > 0 && (
                                            <div className="flex items-center flex-wrap gap-1.5">
                                                <span className="text-[11px] font-bold text-rose-400 ml-1">نیازمند مرور:</span>
                                                {result.weak_concepts.map((c, idx) => (
                                                    <span key={idx} className="text-[11px] px-2.5 py-0.5 rounded-lg bg-rose-500/10 text-rose-200">{c}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Detailed Answer Review (Clean Borderless Question Blocks) */}
                                <div className="pt-2 space-y-4">
                                    <h4 className="text-sm font-bold text-slate-300">پاسخنامه تشریحی</h4>
                                    <div className="space-y-5">
                                        {(result.results || []).map((r, idx) => (
                                            <div
                                                key={r.id || idx}
                                                className={`p-5 sm:p-6 rounded-2xl space-y-4 ${
                                                    r.is_correct ? 'bg-emerald-500/[0.04]' : 'bg-rose-500/[0.04]'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <p className={`text-[15.5px] sm:text-[16px] font-bold text-white leading-[1.8] flex-1 ${isEnglish(r.question) ? 'ltr-content' : ''}`}>
                                                        {idx + 1}. {r.question}
                                                    </p>
                                                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 mt-0.5 ${
                                                        r.is_correct ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                                                    }`}>
                                                        {r.is_correct ? 'درست' : 'نادرست'}
                                                    </span>
                                                </div>

                                                <div className="space-y-2">
                                                    {(r.options || []).map((opt, optIdx) => {
                                                        const isRight = optIdx === r.correct_index;
                                                        const isPickedWrong = optIdx === r.selected_index && !r.is_correct;
                                                        let cls = 'bg-white/[0.025] text-slate-300';
                                                        if (isRight) cls = 'bg-emerald-500/15 text-emerald-100 font-semibold';
                                                        else if (isPickedWrong) cls = 'bg-rose-500/15 text-rose-200 line-through';

                                                        return (
                                                            <div key={optIdx} className={`px-4 py-3 rounded-xl text-[13.5px] leading-[1.7] flex items-center gap-2.5 ${cls}`}>
                                                                <span className="font-bold opacity-75 shrink-0">{OPTION_LETTERS_FA[optIdx] || (optIdx + 1)}.</span>
                                                                <span className={`flex-1 ${isEnglish(opt) ? 'ltr-content' : ''}`}>{opt}</span>
                                                                {isRight && <span className="text-[11px] font-bold text-emerald-300 shrink-0">صحیح</span>}
                                                                {isPickedWrong && <span className="text-[11px] font-bold text-rose-300 shrink-0">انتخاب شما</span>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {r.explanation && (
                                                    <div className="pt-3 mt-1 border-t border-white/[0.06] text-[13px] text-slate-300 leading-[1.85]">
                                                        <strong className="text-primary ml-1.5">توضیح:</strong>
                                                        <span className={isEnglish(r.explanation) ? 'ltr-content' : ''}>{r.explanation}</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>

                {/* Minimal Footer */}
                {!loading && !error && quiz && (
                    <div className="px-6 py-4 border-t border-white/[0.05] flex flex-wrap items-center justify-between gap-3 shrink-0">
                        {!result ? (
                            <>
                                <span className="text-xs text-slate-400">
                                    {allAnswered
                                        ? 'آماده ثبت و تصحیح.'
                                        : `${questions.length - answeredCount} سوال باقی‌مانده`}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={!allAnswered || submitting}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all"
                                >
                                    {submitting ? (
                                        <><Loader2 size={14} /> در حال تصحیح...</>
                                    ) : (
                                        <><CheckCircle size={14} /> ثبت پاسخ‌ها</>
                                    )}
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => loadQuiz(true)}
                                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                                        (result.passed || result.quiz_passed)
                                            ? 'bg-primary/15 hover:bg-primary/25 text-purple-200'
                                            : 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200'
                                    }`}
                                >
                                    <RefreshCw size={13} />
                                    <span>{(result.passed || result.quiz_passed) ? 'آزمون جدید' : 'آزمون مجدد'}</span>
                                </button>
                                <div className="flex items-center gap-2">
                                    {(result.passed || result.quiz_passed) && onGoToNextSession && (
                                        <button
                                            type="button"
                                            onClick={onGoToNextSession}
                                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all"
                                        >
                                            <span>جلسه بعد</span>
                                            <ChevronLeft size={14} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 text-xs font-bold transition-colors"
                                    >
                                        بستن
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

const { X, CheckCircle, Trophy, RefreshCw, Sparkles, Loader2, Target, ChevronLeft } = window.Icons;

const OPTION_LETTERS_FA = ['الف', 'ب', 'ج', 'د'];

function QuizModal({ item, onClose, onQuizSubmitted, onGoToNextSession }) {
    const [loading, setLoading] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [quiz, setQuiz] = React.useState(null);
    const [answers, setAnswers] = React.useState({});
    const [result, setResult] = React.useState(null);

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
        }
    };

    React.useEffect(() => {
        if (item?.id) {
            loadQuiz(false);
        }
    }, [item?.id]);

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

    const handleRetakeSame = () => {
        setResult(null);
        setAnswers({});
        setError(null);
    };

    const getScoreColor = (score) => {
        if (score >= 80) return { text: 'text-emerald-400', bg: 'bg-emerald-500/15', border: 'border-emerald-500/30', label: 'عالی! تسلط کامل' };
        if (score >= 70) return { text: 'text-sky-400', bg: 'bg-sky-500/15', border: 'border-sky-500/30', label: 'قبول شدید!' };
        if (score >= 40) return { text: 'text-amber-400', bg: 'bg-amber-500/15', border: 'border-amber-500/30', label: 'نیاز به مرور بیشتر' };
        return { text: 'text-rose-400', bg: 'bg-rose-500/15', border: 'border-rose-500/30', label: 'پیشنهاد می‌شود جلسه را دوباره مطالعه کنید' };
    };

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-3 sm:p-6" dir="rtl">
            <div className="bg-[#151320] border border-purple-500/20 rounded-[2rem] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-[0_25px_70px_rgba(0,0,0,0.75)] overflow-hidden">
                {/* Header */}
                <div className="px-6 py-5 border-b border-white/[0.06] bg-dark-lighter/80 flex items-center justify-between gap-4 shrink-0">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-primary text-xs font-bold mb-1">
                            <Target size={15} />
                            <span>آزمون تستی پایان جلسه (۵ سوال)</span>
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-white truncate">{item?.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {!loading && quiz && (
                            <button
                                type="button"
                                onClick={() => loadQuiz(true)}
                                disabled={loading || submitting}
                                title="طراحی ۵ سوال جدید توسط هوش مصنوعی"
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors disabled:opacity-50"
                            >
                                <RefreshCw size={13} />
                                <span className="hidden sm:inline">سوالات جدید</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-rose-500/15 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
                    {loading && (
                        <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                            <div className="relative w-16 h-16">
                                <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                                <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" />
                                <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary" size={20} />
                            </div>
                            <h4 className="text-base font-bold text-white">در حال طراحی سوالات آزمون...</h4>
                            <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                                هوش مصنوعی در حال بررسی محتوای این جلسه و طراحی ۵ سوال مفهومی ۴گزینه‌ای برای ارزیابی یادگیری شماست.
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-center space-y-4">
                            <p className="text-sm font-semibold text-rose-200 leading-relaxed">{error}</p>
                            <button
                                type="button"
                                onClick={() => loadQuiz(false)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-100 text-xs font-bold transition-colors"
                            >
                                <RefreshCw size={14} /> تلاش مجدد
                            </button>
                        </div>
                    )}

                    {/* Quiz Questions View */}
                    {!loading && !error && quiz && !result && (
                        <>
                            {/* Progress bar */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-300 font-semibold">
                                        پاسخ‌داده‌شده: <span className="text-primary font-bold">{answeredCount}</span> از {questions.length}
                                    </span>
                                    {quiz.best_score !== null && quiz.best_score !== undefined && (
                                        <span className="text-slate-400">
                                            بهترین نمره قبلی: <span className="text-emerald-400 font-bold">{Math.round(quiz.best_score)}%</span>
                                        </span>
                                    )}
                                </div>
                                <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-l from-primary to-indigo-500 transition-all duration-300"
                                        style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
                                    />
                                </div>
                            </div>

                            {/* Questions */}
                            <div className="space-y-5">
                                {questions.map((q, qIdx) => {
                                    const selected = answers[qIdx];
                                    const isEng = isEnglish(q.question);
                                    return (
                                        <div key={q.id || qIdx} className="p-5 rounded-2xl bg-dark-lighter/80 border border-white/[0.07] space-y-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-start gap-3 flex-1">
                                                    <span className="w-7 h-7 rounded-xl bg-primary/15 border border-primary/25 text-primary text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                                                        {qIdx + 1}
                                                    </span>
                                                    <p className={`text-sm font-bold text-white leading-relaxed flex-1 ${isEng ? 'ltr-content' : ''}`}>
                                                        {q.question}
                                                    </p>
                                                </div>
                                                {q.difficulty && (
                                                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-white/[0.05] text-slate-300 border border-white/[0.06] shrink-0">
                                                        {q.difficulty}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 gap-2.5">
                                                {(q.options || []).map((opt, optIdx) => {
                                                    const isSelected = selected === optIdx;
                                                    return (
                                                        <button
                                                            key={optIdx}
                                                            type="button"
                                                            onClick={() => handleSelectOption(qIdx, optIdx)}
                                                            className={`w-full text-right p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                                                                isSelected
                                                                    ? 'bg-primary/20 border-primary/60 text-white shadow-[0_0_20px_rgba(168,85,247,0.18)]'
                                                                    : 'bg-dark-lightest/35 hover:bg-dark-lightest/65 border-white/[0.06] hover:border-white/15 text-slate-200'
                                                            }`}
                                                        >
                                                            <span className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                                                                isSelected ? 'bg-primary text-white' : 'bg-white/[0.06] text-slate-400'
                                                            }`}>
                                                                {OPTION_LETTERS_FA[optIdx] || (optIdx + 1)}
                                                            </span>
                                                            <span className={`text-[13px] leading-relaxed flex-1 ${isEnglish(opt) ? 'ltr-content' : ''}`}>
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

                    {/* Graded Result Report */}
                    {!loading && result && (() => {
                        const scoreTheme = getScoreColor(result.score_percent);
                        return (
                            <div className="space-y-6">
                                {/* Summary Score Card */}
                                <div className={`p-6 rounded-3xl border ${scoreTheme.bg} ${scoreTheme.border} flex flex-col sm:flex-row items-center justify-between gap-5`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-16 h-16 rounded-2xl bg-black/30 border ${scoreTheme.border} flex items-center justify-center ${scoreTheme.text}`}>
                                            <Trophy size={30} />
                                        </div>
                                        <div>
                                            <p className={`text-sm font-extrabold ${scoreTheme.text}`}>{scoreTheme.label}</p>
                                            <p className="text-xs text-slate-200 mt-1">
                                                پاسخ صحیح: <span className="font-bold text-white">{result.correct_count}</span> از {result.total_questions} سوال
                                            </p>
                                            {result.passed || result.quiz_passed ? (
                                                <p className="text-[11px] text-emerald-300 font-semibold mt-1">
                                                    {result.unlocked_next_item_title
                                                        ? `جلسه بعدی («${result.unlocked_next_item_title}») برای شما باز شد!`
                                                        : 'نمره قبولی (۷۰٪+) را کسب کردید و در پروفایل شما ثبت شد.'}
                                                </p>
                                            ) : (
                                                <p className="text-[11px] text-amber-300 font-semibold mt-1">
                                                    برای باز شدن جلسه بعدی نیاز به کسب حداقل ۷۰٪ نمره قبولی دارید. می‌توانید دوباره آزمون دهید.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-center shrink-0">
                                        <div className={`text-4xl font-black tracking-tight ${scoreTheme.text}`}>
                                            {Math.round(result.score_percent)}%
                                        </div>
                                        <div className="text-[11px] text-slate-300 mt-0.5">نمره نهایی</div>
                                    </div>
                                </div>

                                {/* Concepts Breakdown */}
                                {((result.strong_concepts && result.strong_concepts.length > 0) || (result.weak_concepts && result.weak_concepts.length > 0)) && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {result.strong_concepts?.length > 0 && (
                                            <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/15 space-y-2">
                                                <p className="text-xs font-bold text-emerald-400">مفاهیم مسلط در این آزمون</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {result.strong_concepts.map((c, idx) => (
                                                        <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-200 border border-emerald-500/20">
                                                            {c}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {result.weak_concepts?.length > 0 && (
                                            <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/15 space-y-2">
                                                <p className="text-xs font-bold text-amber-400">مفاهیم نیازمند مرور</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {result.weak_concepts.map((c, idx) => (
                                                        <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-200 border border-amber-500/20">
                                                            {c}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Per-Question Detailed Review */}
                                <div className="space-y-4">
                                    <h4 className="text-sm font-bold text-white">پاسخنامه تشریحی</h4>
                                    {(result.results || []).map((r, idx) => (
                                        <div
                                            key={r.id || idx}
                                            className={`p-5 rounded-2xl border space-y-3 ${
                                                r.is_correct
                                                    ? 'bg-emerald-500/[0.04] border-emerald-500/20'
                                                    : 'bg-rose-500/[0.04] border-rose-500/20'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <p className={`text-sm font-bold text-white leading-relaxed flex-1 ${isEnglish(r.question) ? 'ltr-content' : ''}`}>
                                                    {idx + 1}. {r.question}
                                                </p>
                                                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                                                    r.is_correct
                                                        ? 'bg-emerald-500/15 text-emerald-300'
                                                        : 'bg-rose-500/15 text-rose-300'
                                                }`}>
                                                    {r.is_correct ? 'درست' : 'نادرست'}
                                                </span>
                                            </div>

                                            <div className="space-y-2">
                                                {(r.options || []).map((opt, optIdx) => {
                                                    const isRight = optIdx === r.correct_index;
                                                    const isPickedWrong = optIdx === r.selected_index && !r.is_correct;
                                                    let cls = 'bg-white/[0.02] border-white/[0.05] text-slate-400';
                                                    if (isRight) cls = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100 font-semibold';
                                                    else if (isPickedWrong) cls = 'bg-rose-500/15 border-rose-500/40 text-rose-200 line-through';

                                                    return (
                                                        <div key={optIdx} className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2.5 ${cls}`}>
                                                            <span className="font-bold opacity-80">{OPTION_LETTERS_FA[optIdx] || (optIdx + 1)}.</span>
                                                            <span className={`flex-1 ${isEnglish(opt) ? 'ltr-content' : ''}`}>{opt}</span>
                                                            {isRight && <span className="text-[10px] font-bold text-emerald-300 shrink-0">پاسخ صحیح</span>}
                                                            {isPickedWrong && <span className="text-[10px] font-bold text-rose-300 shrink-0">انتخاب شما</span>}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {r.explanation && (
                                                <div className="p-3 rounded-xl bg-black/25 border border-white/[0.05] text-xs text-slate-300 leading-relaxed">
                                                    <span className="font-bold text-primary ml-1">توضیح:</span>
                                                    <span className={isEnglish(r.explanation) ? 'ltr-content' : ''}>{r.explanation}</span>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })()}
                </div>

                {/* Footer */}
                {!loading && !error && quiz && (
                    <div className="px-6 py-4 border-t border-white/[0.06] bg-dark-lighter/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
                        {!result ? (
                            <>
                                <span className="text-xs text-slate-400">
                                    {allAnswered
                                        ? 'همه سوالات پاسخ داده شدند؛ آماده ثبت و تصحیح هستید.'
                                        : `لطفاً به ${questions.length - answeredCount} سوال باقی‌مانده پاسخ دهید.`}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={!allAnswered || submitting}
                                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-2xl bg-gradient-to-r from-primary to-indigo-600 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-bold transition-all shadow-lg shadow-primary/25"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} /> در حال تصحیح...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle size={16} /> ثبت پاسخ‌ها و دریافت نمره
                                        </>
                                    )}
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleRetakeSame}
                                        className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-bold transition-colors"
                                    >
                                        آزمون مجدد
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => loadQuiz(true)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary/15 hover:bg-primary/25 border border-primary/30 text-purple-200 text-xs font-bold transition-colors"
                                    >
                                        <RefreshCw size={13} /> طراحی ۵ سوال جدید
                                    </button>
                                </div>
                                <div className="flex items-center gap-2">
                                    {(result.passed || result.quiz_passed) && onGoToNextSession && (
                                        <button
                                            type="button"
                                            onClick={onGoToNextSession}
                                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
                                        >
                                            <span>رفتن به جلسه بعد</span>
                                            <ChevronLeft size={15} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-xs font-bold transition-colors"
                                    >
                                        بستن کارنامه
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

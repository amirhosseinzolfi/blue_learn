const { useState, useRef } = React;
const {
    Bot, X, Send, Loader2, CheckCircle,
    Sparkles, Minimize, Settings, Plus, Edit2,
    Image, Palette, BarChart, Clock, BookOpen,
    FileText, Layers, ChevronUp, ChevronDown, Trash2, Target, Users, Globe, Video, Lock
} = window.Icons;

// ─── Blue AI Course Generator Chat Modal ───────────────────────────────────
// ─── Custom SVG Icons for ChatModal ───────────────────────────────────────
const SlidersIcon = ({ size = 18, className = '', ...props }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
        <line x1="4" y1="21" x2="4" y2="14" />
        <line x1="4" y1="10" x2="4" y2="3" />
        <line x1="12" y1="21" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12" y2="3" />
        <line x1="20" y1="21" x2="20" y2="16" />
        <line x1="20" y1="12" x2="20" y2="3" />
        <line x1="1" y1="14" x2="7" y2="14" />
        <line x1="9" y1="8" x2="15" y2="8" />
        <line x1="17" y1="16" x2="23" y2="16" />
    </svg>
);

const MicIcon = ({ size = 20, className = '', ...props }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
        <path d="M19 10v1a7 7 0 0 1-14 0v-1"/>
        <line x1="12" y1="19" x2="12" y2="23"/>
        <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
);

const PaperclipIcon = ({ size = 20, className = '', ...props }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
);

const ArrowLeftIcon = ({ size = 20, className = '', ...props }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
    </svg>
);


function ChatModal({ 
    messages, input, setInput, isLoading, onSend, onClose, pendingCourseData, onAcceptCourse, autoGenerateSessionCovers,
    level, setLevel, durationSessions, setDurationSessions, learningStyle, setLearningStyle,
    attachedFiles, setAttachedFiles
}) {
    const scrollRef = useRef(null);
    const prevLenRef = useRef(messages.length);
    const [levelOpen, setLevelOpen] = useState(false);
    const [styleOpen, setStyleOpen] = useState(false);
    const prefsRef = useRef(null);
    const [suggestions, setSuggestions] = useState([]);
    const [loadingSug, setLoadingSug] = useState(false);
    const [refreshingSug, setRefreshingSug] = useState(false);

    const hasUserMessage = messages.some(m => m.role === 'user');

    React.useEffect(() => {
        let cancelled = false;
        setLoadingSug(true);
        api.fetchRecommendations()
            .then(res => {
                if (!cancelled && Array.isArray(res?.recommendations)) {
                    setSuggestions(res.recommendations.slice(0, 3));
                }
            })
            .catch(() => {})
            .finally(() => { if (!cancelled) setLoadingSug(false); });
        return () => { cancelled = true; };
    }, []);

    const handleRefreshSuggestions = async () => {
        if (refreshingSug) return;
        setRefreshingSug(true);
        try {
            const res = await api.refreshRecommendations();
            if (Array.isArray(res?.recommendations)) {
                setSuggestions(res.recommendations.slice(0, 3));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setRefreshingSug(false);
        }
    };

    React.useEffect(() => {
        const container = scrollRef.current;
        if (container) {
            const isNewMessage = messages.length > prevLenRef.current;
            const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
            if (isNewMessage || isNearBottom || isLoading) {
                container.scrollTop = container.scrollHeight;
            }
        }
        prevLenRef.current = messages.length;
    }, [messages, isLoading]);

    React.useEffect(() => {
        const onDown = (e) => {
            if (prefsRef.current && !prefsRef.current.contains(e.target)) {
                setLevelOpen(false);
                setStyleOpen(false);
            }
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);

    const starterIcons = ['Sparkles', 'Target', 'BookOpen'];
    const levelLabelMap = { beginner: 'مقدماتی', intermediate: 'متوسط', expert: 'پیشرفته', high_expert: 'فوق تخصصی' };

    const coursePrefsRow = (
        <div ref={prefsRef} className="flex flex-wrap items-center gap-1.5 select-none">
            {/* Level Selector */}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => { setLevelOpen(o => !o); setStyleOpen(false); }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-all ${
                        level !== 'default'
                            ? 'bg-primary/15 border-primary/35 text-primary'
                            : 'bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                    }`}
                >
                    <BarChart size={12} className="shrink-0" />
                    <span>{{
                        default: 'سطح: هوشمند', beginner: 'سطح: مقدماتی',
                        intermediate: 'سطح: متوسط', expert: 'سطح: پیشرفته', high_expert: 'فوق تخصصی'
                    }[level]}</span>
                    <ChevronDown size={11} className={`transition-transform ${levelOpen ? 'rotate-180' : ''}`} />
                </button>
                {levelOpen && (
                    <div className="absolute bottom-full mb-2 right-0 z-50 min-w-[155px] bg-[#16141f]/95 border border-white/[0.08] rounded-2xl shadow-[0_14px_40px_rgba(0,0,0,0.65)] overflow-hidden backdrop-blur-xl">
                        {[['default','هوشمند','انتخاب خودکار'],['beginner','مقدماتی','شروع از صفر'],['intermediate','متوسط','دانش پایه'],['expert','پیشرفته','تخصصی'],['high_expert','فوق تخصصی','حرفه‌ای']].map(([val, label, sub]) => (
                            <button
                                key={val} type="button"
                                onClick={() => { setLevel(val); setLevelOpen(false); }}
                                className={`w-full text-right px-3.5 py-2 flex flex-col gap-0.5 transition-all ${
                                    level === val ? 'bg-primary/15 text-primary' : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                                }`}
                            >
                                <span className="text-xs font-semibold">{label}</span>
                                <span className="text-[10px] opacity-60">{sub}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Learning Style Selector */}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => { setStyleOpen(o => !o); setLevelOpen(false); }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-all ${
                        learningStyle !== 'default'
                            ? 'bg-primary/15 border-primary/35 text-primary'
                            : 'bg-white/[0.03] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                    }`}
                >
                    <BookOpen size={12} className="shrink-0" />
                    <span>{{
                        default: 'سبک: هوشمند', practical: 'سبک: عملی',
                        theoretical: 'سبک: تئوری', visual: 'سبک: بصری'
                    }[learningStyle]}</span>
                    <ChevronDown size={11} className={`transition-transform ${styleOpen ? 'rotate-180' : ''}`} />
                </button>
                {styleOpen && (
                    <div className="absolute bottom-full mb-2 right-0 z-50 min-w-[155px] bg-[#16141f]/95 border border-white/[0.08] rounded-2xl shadow-[0_14px_40px_rgba(0,0,0,0.65)] overflow-hidden backdrop-blur-xl">
                        {[['default','هوشمند','انتخاب خودکار'],['practical','عملی','پروژه‌محور'],['theoretical','تئوری','مفهومی'],['visual','بصری','ویدیومحور']].map(([val, label, sub]) => (
                            <button
                                key={val} type="button"
                                onClick={() => { setLearningStyle(val); setStyleOpen(false); }}
                                className={`w-full text-right px-3.5 py-2 flex flex-col gap-0.5 transition-all ${
                                    learningStyle === val ? 'bg-primary/15 text-primary' : 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                                }`}
                            >
                                <span className="text-xs font-semibold">{label}</span>
                                <span className="text-[10px] opacity-60">{sub}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Sessions Count */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-all ${
                durationSessions > 0
                    ? 'bg-primary/15 border-primary/35 text-primary'
                    : 'bg-white/[0.03] border-white/[0.06] text-slate-400'
            }`}>
                <Clock size={12} className="shrink-0" />
                <span>جلسات:</span>
                <input
                    type="number" min="1" max="50"
                    value={durationSessions || ''}
                    placeholder="هوشمند"
                    onClick={e => e.stopPropagation()}
                    onChange={(e) => {
                        const val = parseInt(e.target.value);
                        setDurationSessions(isNaN(val) ? 0 : val);
                    }}
                    className="bg-transparent border-0 w-11 text-center focus:ring-0 focus:outline-none placeholder:text-slate-500 p-0 font-bold text-slate-200"
                />
            </div>
        </div>
    );

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#111016] overflow-hidden animate-in fade-in duration-200">
            {/* Soft ambient top light glow */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -top-40 -right-24 w-[520px] h-[520px] rounded-full bg-purple-600/15 blur-[130px]" />
                <div className="absolute -top-48 left-1/4 w-[420px] h-[360px] rounded-full bg-indigo-500/10 blur-[140px]" />
            </div>

            {/* Minimal Top Bar */}
            <header className="relative z-20 h-16 px-5 md:px-8 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/30 to-indigo-500/20 border border-primary/30 flex items-center justify-center text-primary shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                        <Sparkles size={15} />
                    </div>
                    <span className="text-sm font-bold text-slate-100">طراحی هوشمند دوره</span>
                </div>
                <button
                    onClick={onClose}
                    className="w-9 h-9 rounded-full bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.06] flex items-center justify-center text-slate-400 hover:text-rose-300 transition-all"
                    title="بستن"
                >
                    <X size={18} />
                </button>
            </header>

            {/* Main Scrollable Canvas */}
            <div className="relative z-10 flex-1 overflow-y-auto scroll-smooth" ref={scrollRef}>
                <div className="max-w-3xl mx-auto px-4 md:px-6 min-h-full flex flex-col justify-between pb-10">
                    {!hasUserMessage ? (
                        /* Welcome Empty State (inspired by minimal AI studio) */
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/30 via-primary/25 to-indigo-500/25 border border-primary/35 flex items-center justify-center text-purple-200 shadow-[0_0_50px_rgba(168,85,247,0.35)] mb-6">
                                <Sparkles size={30} />
                            </div>
                            <p className="text-xs font-medium text-slate-400 tracking-wide mb-2">به معمار هوشمند بلو خوش آمدید</p>
                            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mb-9">
                                چه موضوعی می‌خواهید یاد بگیرید؟
                            </h2>

                            <div className="w-full max-w-2xl space-y-3">
                                <div className="flex items-center justify-between px-1">
                                    <span className="text-[11px] font-medium text-slate-400">پیشنهادهای هوشمند بر اساس پروفایل شما</span>
                                    <button
                                        type="button"
                                        onClick={handleRefreshSuggestions}
                                        disabled={refreshingSug}
                                        title="دریافت پیشنهادهای جدید"
                                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-primary transition-colors disabled:opacity-50"
                                    >
                                        <window.Icons.RefreshCw size={12} className={refreshingSug ? 'animate-spin' : ''} />
                                        <span>پیشنهاد جدید</span>
                                    </button>
                                </div>

                                {loadingSug && suggestions.length === 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {[0, 1, 2].map(i => (
                                            <div key={i} className="h-[112px] rounded-2xl bg-white/[0.02] border border-white/[0.05] animate-pulse" />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        {suggestions.map((s, idx) => {
                                            const IconComp = window.Icons[starterIcons[idx % starterIcons.length]] || Sparkles;
                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => {
                                                        setInput(s.prompt || s.title);
                                                        if (s.level && s.level !== 'default') setLevel(s.level);
                                                    }}
                                                    className="group text-right p-4 rounded-2xl bg-white/[0.025] hover:bg-primary/[0.07] border border-white/[0.06] hover:border-primary/35 transition-all flex flex-col justify-between gap-3 min-h-[118px]"
                                                >
                                                    <div>
                                                        <span className="block text-xs font-bold text-slate-200 group-hover:text-white leading-relaxed">{s.title}</span>
                                                        {s.reason && (
                                                            <span className="block text-[10.5px] text-slate-500 group-hover:text-slate-400 mt-1 line-clamp-2 leading-relaxed">{s.reason}</span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center justify-between pt-1">
                                                        <IconComp size={14} className="text-slate-500 group-hover:text-primary transition-colors" />
                                                        {s.level && levelLabelMap[s.level] && (
                                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-slate-400 group-hover:bg-primary/15 group-hover:text-purple-200">
                                                                {levelLabelMap[s.level]}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* Active Conversation Stream (Clean, Borderless AI Prose) */
                        <div className="py-6 space-y-7">
                            {messages.map((msg, idx) => (
                                <div key={idx} className="flex flex-col w-full">
                                    {msg.role === 'user' ? (
                                        <div className="bg-primary/15 border border-primary/25 text-slate-100 px-5 py-3.5 rounded-2xl rounded-tr-sm max-w-[82%] ml-auto text-[16px] leading-[1.85] space-y-2">
                                            {(msg.images?.length > 0 || msg.audio?.length > 0) && (
                                                <div className="flex flex-wrap gap-2">
                                                    {msg.images?.map((img, i) => (
                                                        <img key={i} src={img} className="w-16 h-16 object-cover rounded-xl border border-primary/25" />
                                                    ))}
                                                    {msg.audio?.map((aud, i) => (
                                                        <div key={i} className="inline-flex items-center gap-1.5 bg-primary/20 px-2.5 py-1 rounded-lg text-xs text-purple-200">
                                                            <MicIcon size={12} />
                                                            <span>پیام صوتی</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {msg.content && <p className="whitespace-pre-line">{msg.content}</p>}
                                        </div>
                                    ) : (
                                        <div className="w-full py-1">
                                            <div
                                                dangerouslySetInnerHTML={{ __html: marked.parse(msg.content || '...') }}
                                                className={`prose prose-base prose-invert prose-purple max-w-none prose-p:text-slate-200 prose-p:my-2.5 prose-headings:text-white prose-li:text-slate-200 prose-a:text-primary text-[16px] md:text-[16.5px] leading-[1.95] ${isEnglish(msg.content) ? 'ltr-content' : ''}`}
                                            />
                                            {idx === messages.length - 1 && pendingCourseData && (
                                                <div className="mt-5">
                                                    <button
                                                        onClick={() => onAcceptCourse(autoGenerateSessionCovers)}
                                                        className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 text-xs shadow-lg shadow-emerald-900/30 transition-all active:scale-95 w-fit"
                                                    >
                                                        <CheckCircle size={16} /> تایید و ساخت دوره
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-center gap-2.5 py-2 text-slate-400">
                                    <Loader2 size={16} className="text-primary animate-spin" />
                                    <span className="animate-pulse text-xs">بلو در حال فکر کردن...</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Unified Floating Bottom Composer */}
            <div className="relative z-20 shrink-0 bg-gradient-to-t from-[#111016] via-[#111016]/95 to-transparent pt-4 pb-5 px-4 md:px-6">
                <div className="max-w-3xl mx-auto space-y-2.5">
                    {coursePrefsRow}
                    <CoachInputBox
                        input={input}
                        setInput={setInput}
                        selectedAction={null}
                        setSelectedAction={() => {}}
                        attachedMedia={attachedFiles}
                        setAttachedMedia={setAttachedFiles}
                        isLoading={isLoading}
                        onSend={onSend}
                        vColor={{ classes: { from: 'from-primary', to: 'to-indigo-500' } }}
                        size="large"
                        enableActions={false}
                        showGlow={true}
                        placeholder={pendingCourseData ? 'تغییرات مورد نظر را بنویسید...' : 'موضوع دوره یا هدف یادگیری خود را بنویسید...'}
                    />
                    <p className="text-center text-[10px] text-slate-500 font-medium">Powered by Blue AI</p>
                </div>
            </div>
        </div>
    );
}

// ─── Minimal Smart Coach Input Box (with @ mention, image & voice) ─────────
function CoachInputBox({
    input,
    setInput,
    selectedAction,
    setSelectedAction,
    attachedMedia = [],
    setAttachedMedia,
    isLoading,
    onSend,
    vColor,
    size = 'compact',
    enableActions = true,
    showGlow = false,
    placeholder = null
}) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [highlightIdx, setHighlightIdx] = useState(0);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const textareaRef = useRef(null);
    const wrapperRef = useRef(null);
    const imageInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordTimerRef = useRef(null);
    const cancelRecordRef = useRef(false);

    const isLarge = size === 'large';

    React.useEffect(() => {
        return () => {
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                cancelRecordRef.current = true;
                mediaRecorderRef.current.stop();
            }
        };
    }, []);

    const handleImageSelect = (e) => {
        const files = Array.from(e.target.files || []);
        files.forEach(file => {
            if (!file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onloadend = () => {
                if (setAttachedMedia) {
                    setAttachedMedia(prev => [
                        ...prev,
                        { id: Date.now() + Math.random(), type: 'image', name: file.name, data: reader.result }
                    ]);
                }
            };
            reader.readAsDataURL(file);
        });
        if (imageInputRef.current) imageInputRef.current.value = '';
        setTimeout(() => textareaRef.current?.focus(), 0);
    };

    const removeMedia = (id) => {
        if (setAttachedMedia) {
            setAttachedMedia(prev => prev.filter(m => m.id !== id));
        }
    };

    const startRecording = async () => {
        if (isLoading || isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
            const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;
            audioChunksRef.current = [];
            cancelRecordRef.current = false;

            let recordedSecs = 0;
            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
            };
            recorder.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                if (recordTimerRef.current) {
                    clearInterval(recordTimerRef.current);
                    recordTimerRef.current = null;
                }
                setIsRecording(false);
                if (cancelRecordRef.current || audioChunksRef.current.length === 0) return;

                const blobMime = recorder.mimeType || 'audio/webm';
                const audioBlob = new Blob(audioChunksRef.current, { type: blobMime });
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (setAttachedMedia) {
                        setAttachedMedia(prev => [
                            ...prev,
                            { id: Date.now() + Math.random(), type: 'audio', duration: recordedSecs, name: `پیام صوتی`, data: reader.result }
                        ]);
                    }
                    setTimeout(() => textareaRef.current?.focus(), 0);
                };
                reader.readAsDataURL(audioBlob);
            };

            recorder.start();
            setIsRecording(true);
            setRecordingSeconds(0);
            recordTimerRef.current = setInterval(() => {
                recordedSecs += 1;
                setRecordingSeconds(recordedSecs);
            }, 1000);
        } catch (err) {
            console.error('Microphone access error:', err);
            alert('امکان دسترسی به میکروفون وجود ندارد. لطفاً مجوز میکروفون را بررسی کنید.');
        }
    };

    const stopRecording = (cancel = false) => {
        cancelRecordRef.current = cancel;
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        } else {
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            setIsRecording(false);
        }
    };

    const formatRecTime = (secs) => {
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = (secs % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const filteredActions = COACH_ACTIONS.filter(a => {
        if (!query) return true;
        const q = query.toLowerCase();
        return (
            a.command.toLowerCase().includes(q) ||
            a.label.toLowerCase().includes(q) ||
            a.id.toLowerCase().includes(q)
        );
    });

    React.useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    React.useEffect(() => {
        if (highlightIdx >= filteredActions.length) setHighlightIdx(0);
    }, [filteredActions.length]);


    const handleTextChange = (e) => {
        const val = e.target.value;
        setInput(val);

        // Detect `@query` right before cursor
        if (enableActions) {
            const cursor = e.target.selectionStart ?? val.length;
            const beforeCursor = val.slice(0, cursor);
            const match = beforeCursor.match(/(?:^|\s)@([^\s]*)$/);
            if (match) {
                setQuery(match[1] || '');
                setMenuOpen(true);
                setHighlightIdx(0);
            } else if (menuOpen && query !== null) {
                setMenuOpen(false);
                setQuery('');
            }
        }
    };

    const selectAction = (action) => {
        // Strip trailing `@query` if user opened via typing `@`
        const el = textareaRef.current;
        const cursor = el?.selectionStart ?? input.length;
        const before = input.slice(0, cursor);
        const after = input.slice(cursor);
        const cleanedBefore = before.replace(/(?:^|\s)@[^\s]*$/, (m) => (m.startsWith(' ') ? ' ' : ''));
        setInput((cleanedBefore + after).replace(/^\s+/, ''));

        setSelectedAction(action);
        setMenuOpen(false);
        setQuery('');
        setTimeout(() => textareaRef.current?.focus(), 0);
    };

    const triggerSend = () => {
        if (isLoading || isRecording) return;
        if (!input.trim() && !selectedAction && attachedMedia.length === 0) return;
        setMenuOpen(false);
        setQuery('');
        onSend();
    };

    const handleKeyDown = (e) => {
        if (menuOpen && filteredActions.length > 0) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHighlightIdx(i => (i + 1) % filteredActions.length);
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHighlightIdx(i => (i - 1 + filteredActions.length) % filteredActions.length);
                return;
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                selectAction(filteredActions[highlightIdx]);
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setMenuOpen(false);
                return;
            }
        }

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            triggerSend();
        } else if (e.key === 'Backspace' && !input && selectedAction) {
            setSelectedAction(null);
        }
    };

    const canSend = !isLoading && !isRecording && (Boolean(input.trim()) || Boolean(selectedAction) || attachedMedia.length > 0);
    const activePlaceholder = placeholder || (selectedAction
        ? selectedAction.placeholder
        : (enableActions ? 'سوال خود را بپرسید یا @ را تایپ کنید...' : 'پیام خود را بنویسید...'));
    const SelectedIcon = selectedAction ? (window.Icons[selectedAction.icon] || Sparkles) : null;

    return (
        <div ref={wrapperRef} className="relative w-full">
            {/* Minimal Glassmorphic Action Popover */}
            {enableActions && menuOpen && (
                <div className={`absolute bottom-full mb-2.5 right-0 left-0 z-40 bg-[#141120]/95 backdrop-blur-2xl border border-white/[0.08] rounded-2xl shadow-[0_18px_50px_rgba(0,0,0,0.75)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-150 ${isLarge ? 'max-w-md' : ''}`}>
                    <div className="px-3.5 py-2 border-b border-white/[0.05] flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                            <Sparkles size={12} className="text-primary" />
                            دستورات هوشمند مربی
                        </span>
                        <span className="text-[10px] text-slate-500">انتخاب با کلیک یا Enter</span>
                    </div>
                    <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                        {filteredActions.length === 0 ? (
                            <div className="px-3 py-4 text-center text-xs text-slate-500">دستوری پیدا نشد</div>
                        ) : (
                            filteredActions.map((act, idx) => {
                                const IconComp = window.Icons[act.icon] || Sparkles;
                                const isActive = idx === highlightIdx;
                                return (
                                    <button
                                        key={act.id}
                                        type="button"
                                        onMouseEnter={() => setHighlightIdx(idx)}
                                        onClick={() => selectAction(act)}
                                        className={`w-full text-right px-3 py-2 rounded-xl flex items-center gap-3 transition-all ${
                                            isActive
                                                ? 'bg-primary/15 text-white'
                                                : 'text-slate-300 hover:bg-white/[0.04]'
                                        }`}
                                    >
                                        <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${act.accent}`}>
                                            <IconComp size={14} />
                                        </span>
                                        <span className="flex-1 min-w-0">
                                            <span className="block text-xs font-bold truncate">{act.label}</span>
                                            <span className="block text-[11px] text-slate-400/90 truncate mt-0.5">{act.shortDesc}</span>
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* Unified Minimal Two-Row Input Container (RTL) */}
            <form
                onSubmit={(e) => { e.preventDefault(); triggerSend(); }}
                className={`bg-[#1a1824]/90 backdrop-blur-xl border transition-all ${
                    showGlow
                        ? 'border-purple-400/20 shadow-[0_0_40px_rgba(168,85,247,0.12),0_16px_40px_rgba(0,0,0,0.45)] focus-within:border-primary/50 focus-within:shadow-[0_0_45px_rgba(168,85,247,0.22),0_16px_40px_rgba(0,0,0,0.5)]'
                        : 'border-white/[0.08] focus-within:border-primary/45 focus-within:bg-[#1e1b29]/95'
                } ${
                    isLarge ? 'rounded-[1.35rem] px-4 pt-3 pb-2.5' : 'rounded-2xl px-3 pt-2 pb-1.5'
                }`}
            >
                <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageSelect}
                    className="hidden"
                />

                {/* Selected Action & Media Attachments Strip */}
                {(selectedAction || attachedMedia.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        {selectedAction && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-semibold ${selectedAction.accent}`}>
                                {SelectedIcon && <SelectedIcon size={12} />}
                                <span>{selectedAction.command}</span>
                                <span className="opacity-70 font-normal hidden sm:inline">· {selectedAction.label}</span>
                                <button
                                    type="button"
                                    onClick={() => setSelectedAction(null)}
                                    className="mr-0.5 hover:text-white transition-colors"
                                    title="حذف دستور"
                                >
                                    <X size={11} />
                                </button>
                            </span>
                        )}
                        {attachedMedia.map(item => (
                            item.type === 'image' ? (
                                <div key={item.id} className="relative group/img w-10 h-10 rounded-lg overflow-hidden border border-white/10 shrink-0">
                                    <img src={item.data} alt={item.name} className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => removeMedia(item.id)}
                                        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center opacity-80 group-hover/img:opacity-100 hover:bg-red-500 transition-all"
                                        title="حذف تصویر"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            ) : (
                                <span key={item.id} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border border-primary/25 bg-primary/10 text-primary text-[11px] font-medium">
                                    <MicIcon size={12} />
                                    <span>پیام صوتی{item.duration ? ` · ${formatRecTime(item.duration)}` : ''}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeMedia(item.id)}
                                        className="hover:text-white transition-colors"
                                        title="حذف صدا"
                                    >
                                        <X size={11} />
                                    </button>
                                </span>
                            )
                        ))}
                    </div>
                )}

                {isRecording ? (
                    /* Modern Minimal Inline Voice Recording Bar */
                    <div className="flex items-center justify-between gap-2 py-1.5 px-0.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="relative flex h-2.5 w-2.5 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                            </span>
                            <span className="text-xs font-mono text-rose-300 font-semibold tabular-nums">{formatRecTime(recordingSeconds)}</span>
                            <div className="flex items-center gap-0.5 h-4" aria-hidden="true">
                                <span className="w-0.5 h-2 bg-rose-400/70 rounded-full animate-pulse" />
                                <span className="w-0.5 h-3.5 bg-rose-400/90 rounded-full animate-pulse [animation-delay:150ms]" />
                                <span className="w-0.5 h-2.5 bg-rose-400/80 rounded-full animate-pulse [animation-delay:300ms]" />
                                <span className="w-0.5 h-4 bg-rose-400 rounded-full animate-pulse [animation-delay:450ms]" />
                                <span className="w-0.5 h-2 bg-rose-400/70 rounded-full animate-pulse [animation-delay:600ms]" />
                            </div>
                            <span className="text-[11px] text-slate-400 truncate hidden sm:inline">در حال ضبط...</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => stopRecording(true)}
                                title="لغو ضبط"
                                className="h-7 px-2 rounded-full text-[11px] text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all flex items-center gap-1"
                            >
                                <X size={13} />
                                <span>لغو</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => stopRecording(false)}
                                title="توقف و پیوست صدا"
                                className="h-7 px-2.5 rounded-full bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-semibold transition-all flex items-center gap-1.5"
                            >
                                <span className="w-2 h-2 rounded-[2px] bg-rose-400" />
                                <span>توقف</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Full-width Auto-Expanding Textarea (grows to fit full placeholder or multi-line input) */}
                        <div className={`grid w-full overflow-y-auto ${isLarge ? 'max-h-[320px]' : 'max-h-[224px]'}`}>
                            <div
                                aria-hidden="true"
                                className={`col-start-1 row-start-1 invisible whitespace-pre-wrap break-words pointer-events-none py-0.5 ${
                                    isLarge ? 'text-[15px] leading-normal min-h-[28px]' : 'text-[13px] leading-snug min-h-[24px]'
                                }`}
                            >
                                {(input || activePlaceholder) + '\u200b'}
                            </div>
                            <textarea
                                ref={textareaRef}
                                rows={1}
                                value={input}
                                onChange={handleTextChange}
                                onKeyDown={handleKeyDown}
                                placeholder={activePlaceholder}
                                disabled={isLoading}
                                className={`col-start-1 row-start-1 w-full h-full bg-transparent text-white placeholder:text-slate-500 focus:outline-none resize-none overflow-hidden py-0.5 ${
                                    isLarge ? 'text-[15px] leading-normal min-h-[28px]' : 'text-[13px] leading-snug min-h-[24px]'
                                }`}
                            />
                        </div>

                        {/* Minimal Bottom Action Bar (RTL: + & @ on right, Mic & ← send on left) */}
                        <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => imageInputRef.current?.click()}
                                    disabled={isLoading}
                                    title="افزودن تصویر"
                                    className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] transition-all"
                                >
                                    <Plus size={15} />
                                </button>
                                {enableActions && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setQuery('');
                                            setMenuOpen(o => !o);
                                            textareaRef.current?.focus();
                                        }}
                                        disabled={isLoading}
                                        title="دستورات هوشمند (@)"
                                        className={`h-6 px-1.5 rounded-full flex items-center gap-1 text-[11px] transition-all ${
                                            menuOpen || selectedAction
                                                ? 'bg-primary/15 text-primary'
                                                : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
                                        }`}
                                    >
                                        <span className="text-xs font-bold leading-none">@</span>
                                        <span className="text-[11px] font-medium">دستورات</span>
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={startRecording}
                                    disabled={isLoading}
                                    title="ضبط پیام صوتی"
                                    className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] transition-all"
                                >
                                    <MicIcon size={15} />
                                </button>
                                <button
                                    type="submit"
                                    disabled={!canSend}
                                    title="ارسال"
                                    className={`shrink-0 rounded-full flex items-center justify-center transition-all ${
                                        isLarge ? 'w-8 h-8' : 'w-7 h-7'
                                    } ${
                                        canSend
                                            ? `bg-gradient-to-r ${vColor.classes.from} ${vColor.classes.to} text-white shadow-md hover:brightness-110 active:scale-95`
                                            : 'bg-white/[0.07] text-slate-500 cursor-not-allowed'
                                    }`}
                                >
                                    <ArrowLeftIcon size={isLarge ? 16 : 14} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </form>
        </div>
    );
}

// ─── Full-Screen Coach Chat Modal ──────────────────────────────────────────
function CoachFullScreenModal({ messages, input, setInput, selectedAction, setSelectedAction, attachedMedia, setAttachedMedia, isLoading, onSend, onMinimize, onClose, viewingItem, courseColor }) {
    const scrollRef = useRef(null);
    const vColor = courseColor;
    const prevLenRef = useRef(messages.length);

    React.useEffect(() => {
        const container = scrollRef.current;
        if (container) {
            const isNewMessage = messages.length > prevLenRef.current;
            const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
            if (isNewMessage || isNearBottom || isLoading) {
                container.scrollTop = container.scrollHeight;
            }
        }
        prevLenRef.current = messages.length;
    }, [messages, isLoading]);

    const featuredActions = COACH_ACTIONS.slice(0, 3);

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#111016] overflow-hidden animate-in fade-in duration-200">
            {/* Soft ambient top light glow */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -top-40 -right-24 w-[520px] h-[520px] rounded-full bg-purple-600/15 blur-[130px]" />
                <div className="absolute -top-48 left-1/4 w-[420px] h-[360px] rounded-full bg-indigo-500/10 blur-[140px]" />
            </div>

            {/* Minimal Top Bar */}
            <header className="relative z-20 h-16 px-5 md:px-8 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/30 to-indigo-500/20 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                        <Sparkles size={15} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-100 leading-tight">دستیار هوشمند بلو</h3>
                        {viewingItem?.title && (
                            <p className="text-[11px] text-slate-400 truncate max-w-[260px] sm:max-w-md">{viewingItem.title}</p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        onClick={onMinimize}
                        title="کوچک کردن"
                        className="w-9 h-9 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] flex items-center justify-center text-slate-400 hover:text-white transition-all"
                    >
                        <Minimize size={16} />
                    </button>
                    <button
                        onClick={onClose}
                        title="بستن"
                        className="w-9 h-9 rounded-full bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.06] flex items-center justify-center text-slate-400 hover:text-rose-300 transition-all"
                    >
                        <X size={18} />
                    </button>
                </div>
            </header>

            {/* Main Scrollable Reading Canvas */}
            <div className="relative z-10 flex-1 overflow-y-auto scroll-smooth" ref={scrollRef}>
                <div className="max-w-3xl mx-auto px-4 md:px-6 min-h-full flex flex-col pb-10">
                    {messages.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/30 via-primary/25 to-indigo-500/25 border border-primary/35 flex items-center justify-center text-purple-200 shadow-[0_0_50px_rgba(168,85,247,0.35)] mb-6">
                                <Sparkles size={30} />
                            </div>
                            <p className="text-xs font-medium text-slate-400 mb-2">به مربی هوشمند بلو خوش آمدید</p>
                            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mb-9">
                                چطور می‌توانم کمکتان کنم؟
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-2xl">
                                {featuredActions.map(act => {
                                    const IconComp = window.Icons[act.icon] || Sparkles;
                                    return (
                                        <button
                                            key={act.id}
                                            type="button"
                                            onClick={() => setSelectedAction(act)}
                                            className="group text-right p-4 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.06] hover:border-primary/30 transition-all flex flex-col justify-between gap-4 min-h-[108px]"
                                        >
                                            <div>
                                                <div className="text-xs font-bold text-slate-200 group-hover:text-white">{act.label}</div>
                                                <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">{act.shortDesc}</div>
                                            </div>
                                            <IconComp size={15} className="text-slate-500 group-hover:text-primary transition-colors" />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="py-6 space-y-7">
                            {messages.map((msg, idx) => (
                                <div key={idx} className="flex flex-col w-full">
                                    {msg.role === 'user' ? (
                                        <div className="bg-primary/15 border border-primary/25 text-slate-100 px-5 py-3.5 rounded-2xl rounded-tr-sm max-w-[82%] ml-auto text-[16px] leading-[1.85] whitespace-pre-wrap space-y-2.5">
                                            {msg.images && msg.images.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {msg.images.map((src, i) => (
                                                        <img key={i} src={src} alt="تصویر ارسالی" className="max-h-44 rounded-xl border border-primary/25 object-cover" />
                                                    ))}
                                                </div>
                                            )}
                                            {msg.audio && msg.audio.length > 0 && (
                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/20 border border-primary/25 text-purple-200 text-xs font-medium">
                                                    <MicIcon size={12} />
                                                    <span>پیام صوتی پیوست شد</span>
                                                </div>
                                            )}
                                            {msg.content && <div>{msg.content}</div>}
                                        </div>
                                    ) : (
                                        <div className="w-full py-1">
                                            <div
                                                dangerouslySetInnerHTML={{ __html: marked.parse(msg.content || '...') }}
                                                className={`prose prose-base prose-invert prose-purple max-w-none prose-p:text-slate-200 prose-p:my-2.5 prose-headings:text-white prose-li:text-slate-200 prose-a:text-primary text-[16px] md:text-[16.5px] leading-[1.95] ${isEnglish(msg.content) ? 'ltr-content' : ''}`}
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-center gap-2.5 py-2 text-slate-400">
                                    <Loader2 size={16} className="text-primary animate-spin" />
                                    <span className="animate-pulse text-xs">در حال فکر کردن...</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Unified Floating Bottom Composer */}
            <div className="relative z-20 shrink-0 bg-gradient-to-t from-[#111016] via-[#111016]/95 to-transparent pt-4 pb-5 px-4 md:px-6">
                <div className="max-w-3xl mx-auto">
                    <CoachInputBox
                        input={input}
                        setInput={setInput}
                        selectedAction={selectedAction}
                        setSelectedAction={setSelectedAction}
                        attachedMedia={attachedMedia}
                        setAttachedMedia={setAttachedMedia}
                        isLoading={isLoading}
                        onSend={onSend}
                        vColor={vColor}
                        size="large"
                        enableActions={true}
                        showGlow={true}
                    />
                </div>
            </div>
        </div>
    );
}

// ─── Course Settings Modal ─────────────────────────────────────────────────

const inputClass = "w-full bg-dark-lightest border border-purple-900/50 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all";
const labelClass = "block text-sm font-medium text-slate-300 mb-2 flex items-center gap-2";

// Free-text tag list editor used for learning outcomes, prerequisites, objectives, key concepts
function TagListEditor({ items, onChange, placeholder }) {
    const [draft, setDraft] = useState('');
    const add = () => {
        const v = draft.trim();
        if (!v) return;
        onChange([...(items || []), v]);
        setDraft('');
    };
    const remove = (idx) => onChange(items.filter((_, i) => i !== idx));
    return (
        <div>
            {(items && items.length > 0) && (
                <div className="flex flex-wrap gap-2 mb-2">
                    {items.map((item, idx) => (
                        <span key={idx} className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-slate-200 text-xs px-3 py-1.5 rounded-lg">
                            {item}
                            <button type="button" onClick={() => remove(idx)} className="text-slate-400 hover:text-red-400" title="حذف">
                                <X size={12} />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            <div className="flex gap-2">
                <input
                    type="text" value={draft} onChange={e => setDraft(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
                    placeholder={placeholder}
                    className="flex-1 bg-dark-lightest border border-purple-900/50 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
                <button type="button" onClick={add} className="px-3.5 py-2 rounded-xl bg-primary/15 text-primary hover:bg-primary/25 transition-all shrink-0" title="افزودن">
                    <Plus size={16} />
                </button>
            </div>
        </div>
    );
}

function CourseGeneralTab({ form, setForm }) {
    const set = (patch) => setForm({ ...form, ...patch });
    return (
        <>
            <div>
                <label className={labelClass}>نام کامل دوره</label>
                <input type="text" value={form.title} onChange={e => set({ title: e.target.value })} required className={inputClass} />
            </div>
            <div>
                <label className={labelClass}>نام کوتاه</label>
                <input type="text" value={form.short_title || ''} onChange={e => set({ short_title: e.target.value })} className={inputClass} placeholder="نام خلاصه برای نمایش در کارت‌ها" />
            </div>
            <div>
                <label className={labelClass}><FileText size={16} /> توضیحات دوره</label>
                <textarea value={form.course_description || ''} onChange={e => set({ course_description: e.target.value })} rows={3} className={`${inputClass} resize-none`} placeholder="دوره درباره چیست؟" />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className={labelClass}><BarChart size={16} /> سطح دوره</label>
                    <input type="text" value={form.level || ''} onChange={e => set({ level: e.target.value })} className={inputClass} placeholder="مقدماتی، متوسط، پیشرفته..." />
                </div>
                <div>
                    <label className={labelClass}><Clock size={16} /> زمان تخمینی (ساعت)</label>
                    <input type="number" min="0" value={form.total_estimated_hours ?? ''} onChange={e => { const v = parseInt(e.target.value); set({ total_estimated_hours: isNaN(v) ? '' : v }); }} className={inputClass} />
                </div>
            </div>
            <div>
                <label className={labelClass}><Target size={16} /> هدف دوره</label>
                <textarea value={form.course_goal || ''} onChange={e => set({ course_goal: e.target.value })} rows={2} className={`${inputClass} resize-none`} placeholder="فراگیر پس از این دوره به چه چیزی می‌رسد؟" />
            </div>
            <div>
                <label className={labelClass}><Users size={16} /> مخاطب هدف</label>
                <textarea value={form.target_user_summary || ''} onChange={e => set({ target_user_summary: e.target.value })} rows={2} className={`${inputClass} resize-none`} placeholder="این دوره برای چه کسانی مناسب است؟" />
            </div>
            <div>
                <label className={labelClass}>دستاوردهای یادگیری</label>
                <TagListEditor items={form.learning_outcomes || []} onChange={v => set({ learning_outcomes: v })} placeholder="یک دستاورد بنویسید و Enter بزنید..." />
            </div>
            <div>
                <label className={labelClass}>پیش‌نیازها</label>
                <TagListEditor items={form.prerequisites || []} onChange={v => set({ prerequisites: v })} placeholder="یک پیش‌نیاز بنویسید و Enter بزنید..." />
            </div>
            {!form.is_cloned && (
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/25 cursor-pointer hover:bg-emerald-500/10 transition-colors">
                    <input
                        type="checkbox"
                        checked={Boolean(form.is_published)}
                        onChange={(e) => set({ is_published: e.target.checked })}
                        className="w-4 h-4 mt-0.5 accent-emerald-500 rounded cursor-pointer"
                    />
                    <div className="space-y-1">
                        <span className="text-sm font-bold text-white flex items-center gap-2">
                            <Globe size={15} className="text-emerald-400" />
                            انتشار عمومی دوره برای همه کاربران
                        </span>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            با فعال کردن این گزینه، این دوره به‌همراه تمام ویدیوها و تصاویر جلساتش در بخش «دوره‌های عمومی» برای همه کاربران قابل مشاهده و ثبت‌نام خواهد بود.
                        </p>
                    </div>
                </label>
            )}
        </>
    );
}

function CourseAppearanceTab({ form, setForm, coverInputRef }) {
    return (
        <>
            <div>
                <label className={labelClass}><Palette size={16} /> رنگ اصلی دوره</label>
                <div className="flex flex-wrap gap-3">
                    {COURSE_COLORS.map(color => (
                        <button
                            key={color.name} type="button"
                            onClick={() => setForm({ ...form, color: color.name })}
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${form.color === color.name ? 'ring-2 ring-offset-2 ring-offset-dark-lighter scale-110 shadow-lg' : 'hover:scale-105 opacity-70 hover:opacity-100'}`}
                            style={{ backgroundColor: color.hex, '--tw-ring-color': color.hex }}
                            title={color.label}
                        >
                            {form.color === color.name && <CheckCircle size={20} className="text-white drop-shadow-md" />}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <label className={labelClass}><Image size={16} /> تصویر کاور</label>
                {form.is_cloned ? (
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-slate-400">
                        {form.preview_image && (
                            <img src={form.preview_image} alt="Cover" className="w-16 h-16 rounded-lg object-cover shrink-0 border border-white/10" />
                        )}
                        <div className="flex items-center gap-2">
                            <Lock size={14} className="text-amber-400 shrink-0" />
                            <span>افزودن یا تغییر تصویر کاور فقط برای سازنده اصلی دوره مجاز است.</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-4">
                        {form.preview_image ? (
                            <div className="w-24 h-24 rounded-xl overflow-hidden relative border border-purple-900/30 group shrink-0">
                                <img src={form.preview_image} alt="Preview" className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-dark/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer" onClick={() => coverInputRef.current?.click()}>
                                    <Edit2 size={20} className="text-white" />
                                </div>
                            </div>
                        ) : (
                            <button type="button" onClick={() => coverInputRef.current?.click()} className="w-24 h-24 shrink-0 rounded-xl border-2 border-dashed border-purple-900/50 flex flex-col items-center justify-center text-slate-500 hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all">
                                <Plus size={24} />
                                <span className="text-xs mt-1">انتخاب</span>
                            </button>
                        )}
                        <div className="flex-1">
                            <input
                                type="file" ref={coverInputRef} accept="image/*" className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) setForm({ ...form, cover_image: file, preview_image: URL.createObjectURL(file) });
                                }}
                            />
                            <p className="text-xs text-slate-400 mb-2 leading-relaxed">یک تصویر زیبا برای کاور دوره خود انتخاب کنید.</p>
                            {form.preview_image && (
                                <button type="button" onClick={() => setForm({ ...form, cover_image: null, preview_image: null })} className="text-xs text-red-400 hover:text-red-300 transition-colors">حذف تصویر فعلی</button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

// Single editable session row inside a chapter (title/description/objectives/concepts/media + reorder/delete)
function OutlineSessionEditor({ session, onChange, onRemove, onMoveUp, onMoveDown, isFirst, isLast, index, canManageMedia = true }) {
    const [expanded, setExpanded] = useState(false);
    const set = (patch) => onChange({ ...session, ...patch });
    const mediaCount = (session.media || []).length;
    return (
        <div className="bg-dark border border-purple-900/20 rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 p-3">
                <span className="text-[10px] font-mono text-slate-500 w-5 text-center shrink-0">{index + 1}</span>
                <input
                    type="text" value={session.title} onChange={e => set({ title: e.target.value })} required
                    placeholder="عنوان جلسه"
                    className="flex-1 bg-dark-lightest border border-purple-900/40 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all min-w-0"
                />
                {canManageMedia && (
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        className={`h-8 px-2.5 shrink-0 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                            mediaCount > 0
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                                : 'text-slate-400 hover:text-primary hover:bg-primary/10'
                        }`}
                        title="افزودن ویدیو یا تصویر به این جلسه"
                    >
                        <Video size={14} />
                        {mediaCount > 0 && <span>{mediaCount}</span>}
                    </button>
                )}
                <button type="button" onClick={() => setExpanded(e => !e)} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-all" title={expanded ? 'بستن جزئیات' : 'ویرایش جزئیات'}>
                    {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                <button type="button" onClick={onMoveUp} disabled={isFirst} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-all disabled:opacity-20 disabled:hover:bg-transparent" title="جابجایی به بالا">
                    <ChevronUp size={15} className="rotate-90" />
                </button>
                <button type="button" onClick={onMoveDown} disabled={isLast} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-all disabled:opacity-20 disabled:hover:bg-transparent" title="جابجایی به پایین">
                    <ChevronDown size={15} className="rotate-90" />
                </button>
                <button type="button" onClick={onRemove} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-all" title="حذف جلسه">
                    <Trash2 size={15} />
                </button>
            </div>
            {expanded && (
                <div className="px-3 pb-3 flex flex-col gap-3 border-t border-purple-900/10 pt-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">توضیحات جلسه</label>
                        <textarea value={session.description || ''} onChange={e => set({ description: e.target.value })} rows={2} className="w-full bg-dark-lightest border border-purple-900/40 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none" />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">اهداف یادگیری</label>
                        <TagListEditor items={session.learning_objectives || []} onChange={v => set({ learning_objectives: v })} placeholder="یک هدف بنویسید و Enter بزنید..." />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">مفاهیم کلیدی</label>
                        <TagListEditor items={session.key_concepts || []} onChange={v => set({ key_concepts: v })} placeholder="یک مفهوم بنویسید و Enter بزنید..." />
                    </div>
                    {canManageMedia && (
                        <DraftSessionMediaEditor media={session.media || []} onChange={m => set({ media: m })} />
                    )}
                </div>
            )}
        </div>
    );
}

// Single chapter block: title/description + its list of sessions
function OutlineChapterEditor({ chapter, onChange, onRemove, onMoveUp, onMoveDown, isFirst, isLast, index, canManageMedia = true }) {
    const set = (patch) => onChange({ ...chapter, ...patch });

    const updateSession = (idx, next) => {
        const sessions = chapter.sessions.slice();
        sessions[idx] = next;
        set({ sessions });
    };
    const removeSession = (idx) => set({ sessions: chapter.sessions.filter((_, i) => i !== idx) });
    const moveSession = (idx, dir) => {
        const sessions = chapter.sessions.slice();
        const target = idx + dir;
        if (target < 0 || target >= sessions.length) return;
        [sessions[idx], sessions[target]] = [sessions[target], sessions[idx]];
        set({ sessions });
    };
    const addSession = () => set({
        sessions: [...chapter.sessions, { id: null, session_id: `s_${Date.now()}`, title: '', description: '', learning_objectives: [], key_concepts: [], media: [] }]
    });

    return (
        <div className="bg-dark-lightest/40 border border-purple-900/25 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 p-4 bg-dark-lightest/40">
                <span className="text-xs font-mono text-primary/70 shrink-0">فصل {index + 1}</span>
                <input
                    type="text" value={chapter.title} onChange={e => set({ title: e.target.value })} required
                    placeholder="عنوان فصل"
                    className="flex-1 bg-dark border border-purple-900/40 rounded-lg px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all min-w-0"
                />
                <button type="button" onClick={onMoveUp} disabled={isFirst} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-all disabled:opacity-20 disabled:hover:bg-transparent" title="جابجایی به بالا">
                    <ChevronUp size={16} />
                </button>
                <button type="button" onClick={onMoveDown} disabled={isLast} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 flex items-center justify-center transition-all disabled:opacity-20 disabled:hover:bg-transparent" title="جابجایی به پایین">
                    <ChevronDown size={16} />
                </button>
                <button type="button" onClick={onRemove} className="w-8 h-8 shrink-0 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-all" title="حذف فصل">
                    <Trash2 size={16} />
                </button>
            </div>
            <div className="p-4 pt-3 flex flex-col gap-2.5">
                {chapter.sessions.map((session, idx) => (
                    <OutlineSessionEditor
                        key={session.id ?? session.session_id ?? idx}
                        session={session} index={idx}
                        onChange={next => updateSession(idx, next)}
                        onRemove={() => removeSession(idx)}
                        onMoveUp={() => moveSession(idx, -1)}
                        onMoveDown={() => moveSession(idx, 1)}
                        isFirst={idx === 0} isLast={idx === chapter.sessions.length - 1}
                        canManageMedia={canManageMedia}
                    />
                ))}
                <button type="button" onClick={addSession} className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary/80 hover:text-primary py-2.5 rounded-xl border border-dashed border-primary/25 hover:border-primary/50 hover:bg-primary/5 transition-all mt-1">
                    <Plus size={14} /> افزودن جلسه
                </button>
            </div>
        </div>
    );
}

function CourseOutlineTab({ chapters, setChapters, canManageMedia = true }) {
    const updateChapter = (idx, next) => {
        const list = chapters.slice();
        list[idx] = next;
        setChapters(list);
    };
    const removeChapter = (idx) => {
        if (chapters.length <= 1) return;
        setChapters(chapters.filter((_, i) => i !== idx));
    };
    const moveChapter = (idx, dir) => {
        const list = chapters.slice();
        const target = idx + dir;
        if (target < 0 || target >= list.length) return;
        [list[idx], list[target]] = [list[target], list[idx]];
        setChapters(list);
    };
    const addChapter = () => setChapters([...chapters, {
        chapter_id: `ch_${Date.now()}`, title: '', description: '',
        sessions: [{ id: null, session_id: `s_${Date.now()}`, title: '', description: '', learning_objectives: [], key_concepts: [], media: [] }]
    }]);

    return (
        <div className="flex flex-col gap-4">
            <p className="text-xs text-slate-400 leading-relaxed -mt-1">
                فصل‌ها و جلسات دوره را ویرایش کنید. جلساتی که قبلاً تکمیل یا تولید شده‌اند، پیشرفت و محتوای خود را حفظ می‌کنند.
            </p>
            {chapters.map((chapter, idx) => (
                <OutlineChapterEditor
                    key={chapter.chapter_id ?? idx} chapter={chapter} index={idx}
                    onChange={next => updateChapter(idx, next)}
                    onRemove={() => removeChapter(idx)}
                    onMoveUp={() => moveChapter(idx, -1)}
                    onMoveDown={() => moveChapter(idx, 1)}
                    isFirst={idx === 0} isLast={idx === chapters.length - 1}
                    canManageMedia={canManageMedia}
                />
            ))}
            <button type="button" onClick={addChapter} className="flex items-center justify-center gap-1.5 text-sm font-medium text-primary/80 hover:text-primary py-3 rounded-xl border border-dashed border-primary/25 hover:border-primary/50 hover:bg-primary/5 transition-all">
                <Plus size={16} /> افزودن فصل جدید
            </button>
        </div>
    );
}

const COURSE_FORM_TABS = [
    ['general', 'اطلاعات عمومی', FileText],
    ['outline', 'سرفصل‌ها', Layers],
    ['appearance', 'ظاهر دوره', Palette],
];

// Shared tabbed body for both editing an existing course and manually creating a new one
function CourseFormModal({ headerIcon: HeaderIcon, headerTitle, defaultTab, submitLabel, form, setForm, outlineChapters, setOutlineChapters, onSave, onClose, loading, coverInputRef }) {
    const [tab, setTab] = useState(defaultTab);
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/80 backdrop-blur-md p-4" onClick={onClose}>
            <div className="bg-dark-lighter w-full max-w-3xl h-full max-h-[88vh] rounded-[2rem] border border-purple-900/30 overflow-hidden shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-purple-900/30 flex justify-between items-center bg-dark-lightest/50 shrink-0">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <HeaderIcon size={20} className="text-primary" /> {headerTitle}
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-white p-2 rounded-full hover:bg-white/5 transition-colors" title="بستن">
                        <X size={20} />
                    </button>
                </div>

                <div className="flex gap-1 px-6 pt-3 border-b border-purple-900/20 shrink-0 overflow-x-auto">
                    {COURSE_FORM_TABS.map(([key, label, Icon]) => (
                        <button
                            key={key} type="button" onClick={() => setTab(key)}
                            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-t-xl text-sm font-medium border-b-2 whitespace-nowrap transition-all ${tab === key ? 'text-primary border-primary bg-primary/5' : 'text-slate-400 border-transparent hover:text-slate-200'}`}
                        >
                            <Icon size={15} /> {label}
                        </button>
                    ))}
                </div>

                <form onSubmit={onSave} className="flex-1 overflow-y-auto flex flex-col min-h-0">
                    <div className="p-6 flex flex-col gap-6 flex-1">
                        {tab === 'general' && <CourseGeneralTab form={form} setForm={setForm} />}
                        {tab === 'outline' && <CourseOutlineTab chapters={outlineChapters} setChapters={setOutlineChapters} canManageMedia={!form.is_cloned} />}
                        {tab === 'appearance' && <CourseAppearanceTab form={form} setForm={setForm} coverInputRef={coverInputRef} />}
                    </div>

                    <div className="flex justify-end gap-3 p-6 pt-4 border-t border-purple-900/30 shrink-0 bg-dark-lightest/30">
                        <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-slate-300 hover:bg-white/5 transition-colors font-medium">انصراف</button>
                        <button type="submit" disabled={loading} className="bg-gradient-to-r from-primary to-indigo-600 hover:brightness-110 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 font-bold shadow-[0_0_20px_rgba(168,85,247,0.3)] transition-all disabled:opacity-50">
                            {loading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                            {submitLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function CourseSettingsModal({ course, form, setForm, outlineChapters, setOutlineChapters, onSave, onClose, loading, coverInputRef }) {
    return (
        <CourseFormModal
            headerIcon={Settings} headerTitle="ویرایش دوره" defaultTab="appearance" submitLabel="ذخیره تغییرات"
            form={form} setForm={setForm} outlineChapters={outlineChapters} setOutlineChapters={setOutlineChapters}
            onSave={onSave} onClose={onClose} loading={loading} coverInputRef={coverInputRef}
        />
    );
}

function CourseCreateModal({ form, setForm, outlineChapters, setOutlineChapters, onSave, onClose, loading, coverInputRef }) {
    return (
        <CourseFormModal
            headerIcon={Plus} headerTitle="ایجاد دوره جدید" defaultTab="general" submitLabel="ایجاد دوره"
            form={form} setForm={setForm} outlineChapters={outlineChapters} setOutlineChapters={setOutlineChapters}
            onSave={onSave} onClose={onClose} loading={loading} coverInputRef={coverInputRef}
        />
    );
}

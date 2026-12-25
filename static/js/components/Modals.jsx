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
    const fileInputRef = useRef(null);
    
    // UI state
    const [isPrefsOpen, setIsPrefsOpen] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [levelOpen, setLevelOpen] = useState(false);
    const [styleOpen, setStyleOpen] = useState(false);
    
    // Refs for recording
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const timerRef = useRef(null);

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

    // Cleanup recording timer on unmount
    React.useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, []);

    // File Selector handler
    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files || []);
        files.forEach(file => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const type = file.type.startsWith('image/') ? 'image' : 'audio';
                setAttachedFiles(prev => [
                    ...prev,
                    { id: Date.now() + Math.random(), name: file.name, type: type, data: reader.result }
                ]);
            };
            reader.readAsDataURL(file);
        });
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removeAttachedFile = (id) => {
        setAttachedFiles(prev => prev.filter(f => f.id !== id));
    };

    // Microphone Recording handlers
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunksRef.current.push(e.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
                const reader = new FileReader();
                reader.onloadend = () => {
                    setAttachedFiles(prev => [
                        ...prev,
                        { id: Date.now() + Math.random(), name: `صدای ضبط‌شده (${recordingTime} ثانیه).mp3`, type: 'audio', data: reader.result }
                    ]);
                };
                reader.readAsDataURL(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            setRecordingTime(0);

            timerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);

        } catch (err) {
            console.error("Recording error:", err);
            alert("امکان دسترسی به میکروفون وجود ندارد. لطفا مجوزهای دسترسی را بررسی نمایید.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/90 backdrop-blur-md p-4">
            <div className="w-full max-w-4xl h-full max-h-[90vh] flex flex-col bg-dark-lighter border border-purple-500/15 rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.5)] overflow-hidden relative">
                
                {/* Header Controls (Minimal Close Button on Left/Right) */}
                <div className="absolute top-4 left-4 z-20">
                    <button 
                        onClick={onClose} 
                        className="w-10 h-10 rounded-xl bg-dark-lightest/40 flex items-center justify-center text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-all backdrop-blur-sm border border-purple-500/5"
                        title="بستن"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Main scrollable area */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scroll-smooth pt-12" ref={scrollRef}>
                    
                    {/* Logo Intro */}
                    <div className="text-center mb-8 mt-4">
                        <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 shadow-[0_0_20px_rgba(168,85,247,0.15)] mb-3">
                            <Bot size={28} className="animate-pulse" />
                        </div>
                        <h2 className="text-xl font-bold text-white tracking-tight">بلو</h2>
                        <p className="text-xs text-primary font-medium mt-1">معمار هوشمند آموزش شخصی‌سازی شده شما</p>
                    </div>

                    {/* Messages list */}
                    {messages.map((msg, idx) => (
                        <div key={idx} className="flex flex-col w-full">
                            {msg.role === 'user' ? (
                                <div className="bg-primary/10 text-slate-200 px-6 py-3.5 rounded-2xl rounded-tr-none max-w-[75%] border border-primary/15 shadow-sm ml-auto text-sm leading-relaxed mb-6">
                                    
                                    {/* Text Content */}
                                    {msg.content && <p className="whitespace-pre-line">{msg.content}</p>}
                                    
                                    {/* Visual files previews */}
                                    {(msg.images?.length > 0 || msg.audio?.length > 0) && (
                                        <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-primary/10">
                                            {msg.images?.map((img, i) => (
                                                <img key={i} src={img} className="w-16 h-16 object-cover rounded-lg border border-white/10" />
                                            ))}
                                            {msg.audio?.map((aud, i) => (
                                                <div key={i} className="flex items-center gap-1.5 bg-dark-lighter/50 px-2.5 py-1 rounded-lg text-[10px] text-slate-300">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                                                    <span>صوت پیوست</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="text-slate-300 w-full text-sm leading-relaxed py-4 pr-5 border-r-[3px] border-primary/40 mb-6">
                                    <div 
                                        dangerouslySetInnerHTML={{ __html: marked.parse(msg.content || '...') }} 
                                        className={`prose prose-invert prose-purple max-w-none prose-p:text-slate-300 prose-p:my-1.5 prose-headings:text-white prose-a:text-primary text-sm ${isEnglish(msg.content) ? 'ltr-content' : ''}`} 
                                    />
                                    
                                    {idx === messages.length - 1 && pendingCourseData && (
                                        <div className="mt-4 flex flex-col gap-4">
                                            <button 
                                                onClick={() => onAcceptCourse(autoGenerateSessionCovers)} 
                                                className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 text-xs shadow-md transition-all hover:scale-103 w-fit"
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
                        <div className="flex items-center gap-3 pr-4 border-r-2 border-primary/20 py-2">
                            <Loader2 size={20} className="text-primary animate-spin" />
                            <span className="animate-pulse text-xs text-slate-400">بلو در حال فکر کردن...</span>
                        </div>
                    )}
                </div>

                {/* Footer Input Area */}
                <div className="p-4 md:p-6 bg-gradient-to-t from-dark-lighter via-dark-lighter to-transparent shrink-0">
                    <form 
                        onSubmit={(e) => { e.preventDefault(); onSend(); }} 
                        className="flex flex-col max-w-3xl mx-auto w-full"
                    >
                        {/* Course preferences/options row directly above the input capsule */}
                        <div className="flex flex-wrap gap-2 mb-3 justify-start px-1 select-none">

                            {/* ── Level Selector (custom popup) ── */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => { setLevelOpen(o => !o); setStyleOpen(false); }}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                                        level !== 'default'
                                            ? 'bg-primary/15 border-primary/40 text-primary'
                                            : 'bg-purple-900/20 border-purple-500/15 text-slate-300 hover:border-primary/30 hover:text-slate-100'
                                    }`}
                                >
                                    <BarChart size={13} className="shrink-0" />
                                    <span>سطح دوره: <span className="font-bold">{{
                                        default: 'هوشمند', beginner: 'مقدماتی',
                                        intermediate: 'متوسط', expert: 'پیشرفته', high_expert: 'فوق تخصصی'
                                    }[level]}</span></span>
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${levelOpen ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"/></svg>
                                </button>
                                {levelOpen && (
                                    <div className="absolute bottom-full mb-2 right-0 z-50 min-w-[160px] bg-[#1a1525] border border-purple-500/20 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-sm">
                                        <div className="px-3 pt-2.5 pb-1 text-[10px] font-bold text-primary/70 uppercase tracking-widest border-b border-purple-500/10">سطح دوره</div>
                                        {[['default','هوشمند 🤖','انتخاب خودکار'],['beginner','مقدماتی','شروع از صفر'],['intermediate','متوسط','دانش پایه'],['expert','پیشرفته','تخصصی'],['high_expert','فوق تخصصی','حرفه‌ای']].map(([val, label, sub]) => (
                                            <button
                                                key={val} type="button"
                                                onClick={() => { setLevel(val); setLevelOpen(false); }}
                                                className={`w-full text-right px-4 py-2.5 flex flex-col gap-0.5 transition-all ${
                                                    level === val
                                                        ? 'bg-primary/15 text-primary'
                                                        : 'text-slate-300 hover:bg-purple-900/30 hover:text-white'
                                                }`}
                                            >
                                                <span className="text-xs font-semibold">{label}</span>
                                                <span className="text-[10px] opacity-60">{sub}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* ── Learning Style Selector (custom popup) ── */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => { setStyleOpen(o => !o); setLevelOpen(false); }}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                                        learningStyle !== 'default'
                                            ? 'bg-primary/15 border-primary/40 text-primary'
                                            : 'bg-purple-900/20 border-purple-500/15 text-slate-300 hover:border-primary/30 hover:text-slate-100'
                                    }`}
                                >
                                    <BookOpen size={13} className="shrink-0" />
                                    <span>سبک یادگیری: <span className="font-bold">{{
                                        default: 'هوشمند', practical: 'عملی',
                                        theoretical: 'تئوری', visual: 'بصری'
                                    }[learningStyle]}</span></span>
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${styleOpen ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"/></svg>
                                </button>
                                {styleOpen && (
                                    <div className="absolute bottom-full mb-2 right-0 z-50 min-w-[160px] bg-[#1a1525] border border-purple-500/20 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-sm">
                                        <div className="px-3 pt-2.5 pb-1 text-[10px] font-bold text-primary/70 uppercase tracking-widest border-b border-purple-500/10">سبک یادگیری</div>
                                        {[['default','هوشمند 🤖','انتخاب خودکار'],['practical','عملی','پروژه‌محور'],['theoretical','تئوری','مفهومی'],['visual','بصری','ویدیو‌محور']].map(([val, label, sub]) => (
                                            <button
                                                key={val} type="button"
                                                onClick={() => { setLearningStyle(val); setStyleOpen(false); }}
                                                className={`w-full text-right px-4 py-2.5 flex flex-col gap-0.5 transition-all ${
                                                    learningStyle === val
                                                        ? 'bg-primary/15 text-primary'
                                                        : 'text-slate-300 hover:bg-purple-900/30 hover:text-white'
                                                }`}
                                            >
                                                <span className="text-xs font-semibold">{label}</span>
                                                <span className="text-[10px] opacity-60">{sub}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* ── Sessions count ── */}
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                                durationSessions > 0
                                    ? 'bg-primary/15 border-primary/40 text-primary'
                                    : 'bg-purple-900/20 border-purple-500/15 text-slate-300'
                            }`}>
                                <Clock size={13} className="shrink-0" />
                                <span>تعداد جلسات:</span>
                                <input
                                    type="number"
                                    min="1" max="50"
                                    value={durationSessions || ''}
                                    placeholder="هوشمند"
                                    onClick={e => e.stopPropagation()}
                                    onChange={(e) => {
                                        const val = parseInt(e.target.value);
                                        setDurationSessions(isNaN(val) ? 0 : val);
                                    }}
                                    className="bg-transparent border-0 w-12 text-center focus:ring-0 focus:outline-none placeholder:text-slate-500 p-0 font-bold"
                                />
                            </div>
                        </div>

                        {/* Input Box capsule */}
                        <div className="bg-dark-lightest/60 border border-purple-500/10 rounded-2xl p-2 shadow-xl hover:border-primary/10 focus-within:border-primary/30 transition-all flex flex-col">
                            {/* Selected Files Preview in footer */}
                            {attachedFiles.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-2 pb-2 border-b border-purple-500/5 px-1">
                                    {attachedFiles.map(file => (
                                        <div key={file.id} className="flex items-center gap-2 bg-dark border border-purple-500/10 rounded-xl p-1.5 pr-2.5 text-[10px] text-slate-300 shadow">
                                            {file.type === 'image' ? (
                                                <img src={file.data} className="w-6 h-6 rounded-md object-cover" />
                                            ) : (
                                                <div className="w-6 h-6 rounded-md bg-primary/25 flex items-center justify-center text-primary font-mono text-[8px] font-bold">صدا</div>
                                            )}
                                            <span className="max-w-[120px] truncate">{file.name}</span>
                                            <button type="button" onClick={() => removeAttachedFile(file.id)} className="text-slate-400 hover:text-red-400 p-0.5">
                                                <X size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Voice Recording wave visualizer */}
                            {isRecording && (
                                <div className="flex items-center justify-between bg-red-500/10 border border-red-500/20 rounded-xl p-2 mb-2 text-red-400 text-xs animate-pulse">
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                                        <span>در حال ضبط صدا...</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-mono font-medium">{recordingTime} ثانیه</span>
                                        <button 
                                            type="button" 
                                            onClick={stopRecording} 
                                            className="bg-red-500 text-white px-3 py-1 rounded-md text-[10px] font-bold hover:bg-red-600 transition-all"
                                        >
                                            توقف
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-1.5">
                                <input
                                    type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*,audio/*" multiple className="hidden"
                                />

                                {/* Voice Record button — LEFT side */}
                                <button
                                    type="button"
                                    onClick={isRecording ? stopRecording : startRecording}
                                    disabled={isLoading}
                                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0 self-center border ${
                                        isRecording
                                            ? 'bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30'
                                            : 'bg-purple-900/25 border-purple-500/20 text-purple-300 hover:bg-primary/20 hover:text-primary hover:border-primary/30'
                                    }`}
                                    title="ضبط صدا"
                                >
                                    <MicIcon size={17} />
                                </button>

                                {/* Paperclip Attach button — LEFT side */}
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isLoading || isRecording}
                                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0 self-center border bg-purple-900/25 border-purple-500/20 text-purple-300 hover:bg-primary/20 hover:text-primary hover:border-primary/30 disabled:opacity-40"
                                    title="پیوست تصویر یا فایل صوتی"
                                >
                                    <PaperclipIcon size={17} />
                                </button>

                                {/* Text Input field — MIDDLE (flex-1) */}
                                <input
                                    type="text" value={input} onChange={(e) => setInput(e.target.value)}
                                    placeholder={pendingCourseData ? 'تغییرات مورد نظر را بنویسید...' : 'پاسخ یا موضوع خود را بنویسید...'}
                                    className="flex-1 bg-transparent border-0 py-2.5 px-2 text-sm text-slate-200 focus:outline-none focus:ring-0 placeholder:text-slate-500 self-center min-w-0"
                                    disabled={isLoading || isRecording} autoFocus
                                    onClick={() => { setLevelOpen(false); setStyleOpen(false); }}
                                />

                                {/* Send button — RIGHT side, minimal arrow */}
                                <button
                                    type="submit"
                                    disabled={isLoading || isRecording || (!input.trim() && attachedFiles.length === 0)}
                                    className="w-10 h-10 rounded-xl bg-primary hover:bg-primary/90 active:scale-95 text-white flex items-center justify-center transition-all shrink-0 self-center shadow-[0_0_12px_rgba(168,85,247,0.35)] disabled:opacity-25 disabled:shadow-none"
                                    title="ارسال"
                                >
                                    <ArrowLeftIcon size={17} />
                                </button>
                            </div>
                        </div>
                    </form>
                    <p className="text-center text-[10px] text-slate-500 mt-2 font-mono font-medium">Powered by Blue AI Assistant</p>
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
    size = 'compact'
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
    const activePlaceholder = selectedAction
        ? selectedAction.placeholder
        : 'سوال خود را بپرسید یا @ را تایپ کنید...';
    const SelectedIcon = selectedAction ? (window.Icons[selectedAction.icon] || Sparkles) : null;

    return (
        <div ref={wrapperRef} className="relative w-full">
            {/* Minimal Glassmorphic Action Popover */}
            {menuOpen && (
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
                className={`bg-dark-lightest/55 border border-white/[0.07] focus-within:border-primary/45 focus-within:bg-dark-lightest/75 transition-all ${
                    isLarge ? 'rounded-[1.35rem] px-3.5 pt-2.5 pb-2' : 'rounded-2xl px-3 pt-2 pb-1.5'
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark/95 backdrop-blur-xl p-4">
            <div className="w-full max-w-4xl h-full max-h-[90vh] flex flex-col bg-dark-lighter border border-purple-500/20 rounded-[2.5rem] shadow-[0_0_80px_rgba(168,85,247,0.15)] overflow-hidden">
                <div className="p-6 md:p-8 border-b border-purple-900/30 flex justify-between items-center bg-dark-lighter shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary border border-primary/20 shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                            <Sparkles size={24} className="animate-pulse" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white">دستیار هوشمند درس</h3>
                            <p className="text-xs text-primary font-medium mt-1">{viewingItem?.title}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={onMinimize} className="w-12 h-12 rounded-full bg-dark-lightest flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/20 transition-all">
                            <Minimize size={24} />
                        </button>
                        <button onClick={onClose} className="w-12 h-12 rounded-full bg-dark-lightest flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/20 transition-all">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scroll-smooth" ref={scrollRef}>
                    {messages.length === 0 && (
                        <div className="h-full flex flex-col items-center justify-center text-center py-10">
                            <p className="text-sm text-slate-400 mb-4">برای شروع یکی از گزینه‌های سریع را انتخاب کنید یا <span className="text-primary font-mono">@</span> بزنید:</p>
                            <div className="flex flex-wrap justify-center gap-2 max-w-xl">
                                {COACH_ACTIONS.map(act => {
                                    const IconComp = window.Icons[act.icon] || Sparkles;
                                    return (
                                        <button
                                            key={act.id}
                                            type="button"
                                            onClick={() => setSelectedAction(act)}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all hover:scale-105 ${act.accent}`}
                                        >
                                            <IconComp size={13} />
                                            <span>{act.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    {messages.map((msg, idx) => (
                        <div key={idx} className="flex flex-col w-full">
                            {msg.role === 'user' ? (
                                <div className={`bg-dark-lightest/50 text-slate-100 px-8 py-5 rounded-[2rem] rounded-tr-sm max-w-[80%] border ${vColor.classes.border} shadow-lg ml-auto text-lg leading-relaxed whitespace-pre-wrap space-y-2.5`}>
                                    {msg.images && msg.images.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {msg.images.map((src, i) => (
                                                <img key={i} src={src} alt="تصویر ارسالی" className="max-h-48 rounded-xl border border-white/10 object-cover" />
                                            ))}
                                        </div>
                                    )}
                                    {msg.audio && msg.audio.length > 0 && (
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/15 text-primary text-xs font-medium">
                                            <MicIcon size={13} />
                                            <span>پیام صوتی پیوست شد</span>
                                        </div>
                                    )}
                                    {msg.content && <div>{msg.content}</div>}
                                </div>
                            ) : (
                                <div className={`text-slate-200 w-full text-lg leading-relaxed py-4 pr-6 border-r-[3px] ${vColor.classes.border}`}>
                                    <div dangerouslySetInnerHTML={{ __html: marked.parse(msg.content || '...') }} className={`prose prose-invert max-w-none prose-p:text-slate-300 ${isEnglish(msg.content) ? 'ltr-content' : ''}`} />
                                </div>
                            )}
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex items-center gap-4 pr-6 border-r-[3px] border-primary/40 py-4">
                            <Loader2 size={28} className="text-primary animate-spin" />
                            <span className="animate-pulse text-xl text-slate-400">در حال فکر کردن...</span>
                        </div>
                    )}
                </div>

                <div className="p-5 md:p-7 bg-dark-lighter border-t border-purple-900/30 shrink-0">
                    <div className="max-w-4xl mx-auto">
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
                        />
                    </div>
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

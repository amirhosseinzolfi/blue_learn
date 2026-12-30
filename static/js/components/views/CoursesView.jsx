const { ChevronRight, Settings, BarChart, Clock, BookOpen, Trophy, Play, Pause, CheckCircle, Layout, Copy, RefreshCw, MoreVertical, ChevronLeft, Sparkles, Maximize, Send, X, Loader2, Bot, Zap, Edit2, Globe, Trash2, FileText, Lock, Video } = window.Icons;

function CourseHero({ course, sColor, onBack, onEditCourse, onContinue, onDelete, onTogglePublish, onCopyCourse, onOpenExercises }) {
    const [isExpanded, setIsExpanded] = React.useState(false);
    const [menuOpen, setMenuOpen] = React.useState(false);
    const menuRef = React.useRef(null);
    React.useEffect(() => {
        const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);
    const lastId = localStorage.getItem(`last_session_${course.id}`);
    const unlockedItems = (course.items || []).filter(i => !i.is_locked);
    const next = (lastId && unlockedItems.find(i => i.id == lastId)) || unlockedItems.find(i => !i.is_completed) || unlockedItems[unlockedItems.length - 1];
    
    // Parse JSON fields
    const learningOutcomes = course.learning_outcomes || [];
    const prerequisites = course.prerequisites || [];
    const displayDescription = course.course_description || course.description;
    const displayHours = course.total_estimated_hours || course.hours;
    
    return (
        <div className="relative bg-dark-lighter/60 backdrop-blur-xl border border-purple-900/30 rounded-[2.5rem] mb-10 overflow-hidden shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] flex flex-col">
            <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                <div className={`absolute -top-20 -left-20 w-64 h-64 ${sColor.classes.glow} rounded-full blur-[80px]`} />
                <div className={`absolute -bottom-32 -right-32 w-80 h-80 ${sColor.classes.bgLight} rounded-full blur-[100px]`} />
            </div>
            {course.cover_image && (
                <div className="w-full h-48 md:h-64 relative border-b border-purple-900/20 shrink-0 z-0">
                    <img src={course.cover_image} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-dark-lighter to-transparent" />
                </div>
            )}
            <div className="relative z-10 flex flex-col gap-6 p-8 md:p-10">
                <div className="flex justify-between items-center">
                    <button onClick={onBack} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-bold bg-dark-lightest/50 px-4 py-2 rounded-xl border border-purple-900/20 hover:bg-dark-lightest transition-all group/back">
                        <ChevronRight size={18} className="group-hover/back:translate-x-1 transition-transform" /> بازگشت به دوره‌ها
                    </button>
                    <div className="flex items-center gap-2">
                        <button onClick={onEditCourse} className={`p-2.5 text-slate-400 hover:text-white bg-dark-lightest/50 rounded-xl border border-purple-900/20 hover:bg-dark-lightest ${sColor.classes.hoverBorder} transition-all`}>
                            <Settings size={20} className={sColor.classes.text} />
                        </button>
                        <div className="relative" ref={menuRef}>
                        <button onClick={() => setMenuOpen(o => !o)} className={`p-2.5 text-slate-400 hover:text-white bg-dark-lightest/50 rounded-xl border border-purple-900/20 hover:bg-dark-lightest ${sColor.classes.hoverBorder} transition-all`}>
                            <MoreVertical size={20} className={sColor.classes.text} />
                        </button>
                        {menuOpen && (
                            <div className="absolute left-0 mt-2 w-52 bg-dark-lightest border border-purple-900/30 rounded-2xl shadow-2xl shadow-black/50 z-20 overflow-hidden backdrop-blur-xl">
                                <button onClick={() => { onEditCourse(); setMenuOpen(false); }}
                                    className="w-full text-right px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-3 text-slate-200 transition-colors">
                                    <Settings size={16} className={sColor.classes.text} /> تنظیمات دوره
                                </button>
                                <button onClick={() => { onTogglePublish(course); setMenuOpen(false); }}
                                    className="w-full text-right px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-3 text-slate-200 transition-colors border-t border-purple-900/20">
                                    {course.is_published
                                        ? <><X size={16} className="text-slate-400" /> لغو انتشار عمومی</>
                                        : <><Globe size={16} className={sColor.classes.text} /> انتشار عمومی دوره</>
                                    }
                                </button>
                                <button onClick={() => { onCopyCourse(course); setMenuOpen(false); }}
                                    className="w-full text-right px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-3 text-slate-200 transition-colors border-t border-purple-900/20">
                                    <Copy size={16} className={sColor.classes.text} /> کپی محتوای دوره
                                </button>
                                <button onClick={(e) => { onDelete(course.id, e); setMenuOpen(false); }}
                                    className="w-full text-right px-4 py-3 text-sm hover:bg-red-500/10 flex items-center gap-3 text-red-400 transition-colors border-t border-purple-900/20">
                                    <Trash2 size={16} /> حذف دوره
                                </button>
                            </div>
                        )}
                        </div>
                    </div>
                </div>
                <div>
                    <h2 className={`text-3xl md:text-4xl font-bold text-white tracking-tight mb-4 ${isEnglish(course.short_title || course.title) ? 'ltr-content' : ''}`}>{course.short_title || course.title}</h2>
                    <p className={`text-slate-300 text-sm md:text-base leading-relaxed max-w-4xl opacity-90 ${isEnglish(displayDescription) ? 'ltr-content' : ''}`}>{displayDescription}</p>
                </div>
                
                {/* Collapsible Details Button */}
                <div className="w-full">
                    <button 
                        onClick={() => setIsExpanded(!isExpanded)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-dark-lightest/60 border ${sColor.classes.border} text-xs font-bold text-slate-300 hover:text-white transition-all`}
                    >
                        <Layout size={14} className={sColor.classes.text} />
                        <span>{isExpanded ? "پنهان کردن جزئیات دوره" : "مشاهده اطلاعات و جزئیات بیشتر دوره"}</span>
                        <ChevronLeft size={12} className={`transition-transform duration-300 ${isExpanded ? '-rotate-90' : ''}`} />
                    </button>
                </div>

                {/* Collapsible Details Container */}
                {isExpanded && (
                    <div className={`flex flex-col gap-5 p-5 md:p-6 rounded-[2rem] bg-dark-lightest/20 border border-purple-900/10 animate-in fade-in slide-in-from-top-3 duration-300`}>
                        {course.target_user_summary && (
                            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                                <span className={`text-xs font-bold ${sColor.classes.text}`}>👤 مخاطب دوره:</span>
                                <span className={`text-sm text-slate-300 ${isEnglish(course.target_user_summary) ? 'ltr-content' : ''}`}>{course.target_user_summary}</span>
                            </div>
                        )}
                        
                        {course.course_goal && (
                            <div className={`flex flex-col gap-2 bg-white/[0.015] border ${sColor.classes.border} rounded-2xl p-4`}>
                                <span className={`text-xs font-bold ${sColor.classes.text} flex items-center gap-1.5`}>🎯 هدف دوره:</span>
                                <span className={`text-sm text-slate-200 leading-relaxed ${isEnglish(course.course_goal) ? 'ltr-content' : ''}`}>{course.course_goal}</span>
                            </div>
                        )}

                        {/* Learning Outcomes */}
                        {learningOutcomes.length > 0 && (
                            <div className={`bg-white/[0.015] border ${sColor.classes.border} rounded-2xl p-5`}>
                                <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                                    <BookOpen size={16} className={sColor.classes.text} /> چیزهایی که یاد خواهید گرفت:
                                </h3>
                                <ul className="space-y-2">
                                    {learningOutcomes.map((outcome, idx) => (
                                        <li key={idx} className={`text-sm text-slate-300 flex items-start gap-2 ${isEnglish(outcome) ? 'ltr-content' : ''}`}>
                                            <CheckCircle size={14} className={`${sColor.classes.text} shrink-0 mt-0.5`} />
                                            <span>{outcome}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        
                        {/* Prerequisites */}
                        {prerequisites.length > 0 && (
                            <div className={`bg-white/[0.015] border ${sColor.classes.border} rounded-2xl p-5`}>
                                <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
                                    <Trophy size={16} className={sColor.classes.text} /> پیشنیازها:
                                </h3>
                                <ul className="space-y-2">
                                    {prerequisites.map((prereq, idx) => (
                                        <li key={idx} className={`text-sm text-slate-300 flex items-start gap-2 ${isEnglish(prereq) ? 'ltr-content' : ''}`}>
                                            <span className={`${sColor.classes.text} shrink-0 font-bold`}>{"•"}</span>
                                            <span>{prereq}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                )}
                
                <div className="flex flex-wrap items-center gap-3 mt-2">
                    {[{ icon: BarChart, label: 'سطح', val: course.level }, { icon: Clock, label: 'زمان', val: displayHours && `${displayHours} ساعت` }, { icon: BookOpen, label: 'تعداد دروس', val: course.sessions && `${course.sessions} درس` }].filter(x => x.val).map(({ icon: Icon, label, val }) => (
                        <div key={label} className="flex items-center gap-2 bg-dark-lightest/80 px-4 py-2 rounded-2xl border border-purple-900/20 shadow-inner">
                            <Icon size={18} className={sColor.classes.text} />
                            <span className="text-sm font-bold text-slate-200">{label}: <span className="text-white font-normal">{val}</span></span>
                        </div>
                    ))}
                    {/* Total reading time for this course */}
                    {(() => {
                        const totalSecs = (course.items || []).reduce((sum, i) => sum + (i.study_time || 0), 0);
                        if (totalSecs < 60) return null;
                        const h = Math.floor(totalSecs / 3600);
                        const m = Math.floor((totalSecs % 3600) / 60);
                        const label = h > 0 ? `${h}h ${m}m مطالعه` : `${m} دقیقه مطالعه`;
                        return (
                            <div className={`flex items-center gap-2 ${sColor.classes.bgLight} px-4 py-2 rounded-2xl border ${sColor.classes.border} shadow-inner`}>
                                <Clock size={16} className={sColor.classes.text} />
                                <span className={`text-sm font-bold ${sColor.classes.text}`}>{label}</span>
                            </div>
                        );
                    })()}
                </div>
                <div className="mt-6 pt-6 border-t border-purple-900/20">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
                        <div className="flex-1 w-full">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-sm font-bold text-slate-300 flex items-center gap-2"><Trophy size={18} className={course.progress === 100 ? 'text-yellow-500' : sColor.classes.text} /> میزان تسلط شما</span>
                                <span className={`text-lg font-bold text-white ${sColor.classes.bgLight} px-3 py-1 rounded-xl border border-purple-900/20 ${sColor.classes.dropShadow}`}>{Math.round(course.progress)}%</span>
                            </div>
                            <div className="w-full bg-dark-lightest/60 h-4 rounded-full overflow-hidden shadow-inner border border-purple-900/30 relative">
                                <div className={`bg-gradient-to-r ${sColor.classes.from} ${sColor.classes.to} h-full transition-all duration-1000 ease-out relative`} style={{ width: `${course.progress}%` }}>
                                    <div className="absolute top-0 right-0 bottom-0 w-20 bg-gradient-to-r from-transparent to-white/30 animate-[shimmer_2s_infinite]" />
                                </div>
                            </div>
                        </div>
                        {next ? (
                            <button onClick={() => onContinue(next)} className={`w-full sm:w-auto mt-4 sm:mt-0 bg-gradient-to-r ${sColor.classes.from} ${sColor.classes.to} text-white px-8 py-3.5 rounded-2xl flex items-center justify-center gap-3 font-bold ${sColor.classes.shadowHover} transition-all flex-shrink-0 group/continue`}>
                                <Play fill="currentColor" size={18} className="rotate-180 group-hover/continue:scale-110 transition-transform" /> ادامه یادگیری
                            </button>
                        ) : (
                            <div className="w-full sm:w-auto mt-4 sm:mt-0 bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 px-8 py-3.5 rounded-2xl flex items-center justify-center gap-3 font-bold flex-shrink-0">
                                <CheckCircle size={18} /> دوره تکمیل شد
                            </div>
                        )}
                    </div>
                    {course.has_department_exercises && onOpenExercises && (
                        <div className="mt-5 p-4 md:p-5 rounded-2xl bg-gradient-to-l from-primary/15 via-indigo-500/10 to-cyan-500/10 border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 rounded-xl bg-primary/20 border border-primary/35 flex items-center justify-center text-purple-200 shrink-0">
                                    <FileText size={19} />
                                </div>
                                <div>
                                    <div className="text-sm font-extrabold text-white flex items-center gap-2">
                                        <span>تمرین‌های عملی اختصاصی دپارتمان شما</span>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">ارزیابی هوشمند AI</span>
                                    </div>
                                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                        سناریوی واقعی دپارتمان خود را انجام دهید و پاسخ‌ها را ارسال کنید تا نمره و تحلیل نقاط ضعف در پروفایل شما ثبت شود.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={onOpenExercises}
                                className="px-5 py-3 rounded-xl bg-gradient-to-l from-primary to-indigo-600 hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(168,85,247,0.3)] transition-all shrink-0"
                            >
                                <Sparkles size={15} />
                                <span>ورود به صفحه تمرین‌ها</span>
                                <ChevronLeft size={15} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


function ItemContent({ item, vColor, studyTimer, isSessionMenuOpen, setIsSessionMenuOpen, sessionMenuRef, onBack, onCopy, copied, onRegenerate, onSyncStudyTime, onQuizSubmitted, prevItem, nextItem, onNavItem, loadingItemId, isTimerPaused, setIsTimerPaused, onManualTimeUpdate, onMobileOutlineClick, canManageMedia, isCoursePublished, onRefreshCourse }) {
    const [isEditingTime, setIsEditingTime] = React.useState(false);
    const [manualMinutes, setManualMinutes] = React.useState(0);
    const [wasPausedBeforeEdit, setWasPausedBeforeEdit] = React.useState(false);
    const wasPausedBeforeQuizRef = React.useRef(false);
    const [isQuizModalOpen, setIsQuizModalOpen] = React.useState(false);
    const [isMediaModalOpen, setIsMediaModalOpen] = React.useState(false);
    const [quizSummary, setQuizSummary] = React.useState(null);

    const handleOpenQuiz = () => {
        wasPausedBeforeQuizRef.current = isTimerPaused;
        setIsTimerPaused(true);
        if (onSyncStudyTime && item?.id) {
            onSyncStudyTime(item.id);
        }
        setIsQuizModalOpen(true);
    };

    const handleCloseQuiz = () => {
        setIsQuizModalOpen(false);
        setIsTimerPaused(wasPausedBeforeQuizRef.current);
    };

    const itemMedia = item?.media || [];
    const topMedia = itemMedia.filter(m => (m.position || 'top') === 'top');
    const bottomMedia = itemMedia.filter(m => m.position === 'bottom');

    const handleDeleteMedia = async (m) => {
        if (!confirm('آیا از حذف این ویدیو/تصویر مطمئن هستید؟')) return;
        try {
            await api.deleteItemMedia(item.id, m.id);
            if (onRefreshCourse) await onRefreshCourse();
        } catch (err) {
            console.error(err);
        }
    };

    const handleToggleMediaPos = async (m) => {
        const nextPos = (m.position || 'top') === 'top' ? 'bottom' : 'top';
        try {
            await api.updateItemMedia(item.id, m.id, { position: nextPos });
            if (onRefreshCourse) await onRefreshCourse();
        } catch (err) {
            console.error(err);
        }
    };

    React.useEffect(() => {
        let cancelled = false;
        setQuizSummary(null);
        setIsQuizModalOpen(false);
        if (item?.id && item?.content) {
            api.fetchQuizHistory(item.id)
                .then(data => { if (!cancelled) setQuizSummary(data); })
                .catch(() => {});
        }
        return () => { cancelled = true; };
    }, [item?.id, Boolean(item?.content)]);

    const handleEditTime = () => {
        const totalSecs = studyTimer;
        setManualMinutes(Math.round(totalSecs / 60));
        setWasPausedBeforeEdit(isTimerPaused);
        setIsTimerPaused(true);
        setIsEditingTime(true);
    };

    const saveManualTime = () => {
        const mins = Math.max(0, Math.min(1440, manualMinutes));
        onManualTimeUpdate(mins * 60, item.id);
        setIsEditingTime(false);
        setIsTimerPaused(wasPausedBeforeEdit);
    };

    const cancelEditTime = () => {
        setIsEditingTime(false);
        setIsTimerPaused(wasPausedBeforeEdit);
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4 mb-8">
                <button onClick={onBack} className="w-10 h-10 rounded-full bg-dark-lightest flex items-center justify-center text-slate-400 hover:text-white transition-colors"><ChevronRight size={20} /></button>
                
                {/* ── Modernized study timer & manual editor ── */}
                <div className={`flex items-center gap-2.5 bg-dark-lightest/30 border border-white/5 px-4 py-2 rounded-full ml-auto backdrop-blur-xl group/timer transition-all duration-500 ${isEditingTime ? 'ring-2 ring-primary/20 bg-dark-lightest/60' : ''}`} title="زمان مطالعه">
                    {!isEditingTime ? (
                        <div className="flex items-center gap-3">
                            <button onClick={() => setIsTimerPaused(!isTimerPaused)} className={`${vColor.classes.text} hover:scale-125 active:scale-95 transition-all duration-300 drop-shadow-[0_0_8px_currentColor]`}>
                                {isTimerPaused ? <Play size={13} fill="currentColor" className="rotate-180" /> : <Pause size={13} fill="currentColor" />}
                            </button>
                            
                            <div className="flex items-center gap-2" onClick={handleEditTime} role="button">
                                <div className={`w-1.5 h-1.5 rounded-full ${vColor.classes.text} ${!isTimerPaused ? 'animate-pulse shadow-[0_0_8px_currentColor]' : 'opacity-40'}`} style={{backgroundColor: 'currentColor'}} />
                                <span className={`text-[13px] font-mono font-black tracking-wider ${vColor.classes.text} transition-all group-hover/timer:scale-105`}>
                                    {(() => { 
                                        const t = studyTimer; 
                                        const h=Math.floor(t/3600),m=Math.floor((t%3600)/60),s=t%60; 
                                        return h>0?`${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; 
                                    })()}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 animate-in fade-in zoom-in duration-300">
                            <div className="relative flex items-center">
                                <input 
                                    type="number" 
                                    value={manualMinutes} 
                                    onChange={(e) => setManualMinutes(parseInt(e.target.value) || 0)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') saveManualTime();
                                        if (e.key === 'Escape') cancelEditTime();
                                    }}
                                    className="w-14 bg-transparent text-sm font-black font-mono text-white focus:outline-none text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    autoFocus
                                />
                                <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[8px] font-black text-primary uppercase tracking-widest opacity-60">دقایق</span>
                            </div>
                            <div className="h-4 w-px bg-white/10 mx-1" />
                            <div className="flex items-center gap-1.5">
                                <button onClick={saveManualTime} className="w-6 h-6 rounded-lg bg-green-500/20 text-green-500 flex items-center justify-center hover:bg-green-500/30 transition-colors">
                                    <CheckCircle size={14} />
                                </button>
                                <button onClick={cancelEditTime} className="w-6 h-6 rounded-lg bg-red-500/20 text-red-500 flex items-center justify-center hover:bg-red-500/30 transition-colors">
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {canManageMedia && (
                        <button
                            type="button"
                            onClick={() => setIsMediaModalOpen(true)}
                            className="h-10 px-3.5 rounded-2xl bg-primary/15 hover:bg-primary/25 text-purple-200 border border-primary/30 flex items-center justify-center gap-1.5 text-xs font-bold transition-all active:scale-95"
                            title="افزودن ویدیو یا تصویر به این جلسه"
                        >
                            <Video size={15} className="text-primary" />
                            <span className="hidden sm:inline">افزودن ویدیو / تصویر</span>
                        </button>
                    )}
                    {/* Sleek mobile outline handler in top bar */}
                    <button 
                        onClick={onMobileOutlineClick}
                        className="lg:hidden h-10 px-3 rounded-2xl bg-dark-lightest/80 text-primary border border-primary/20 flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(168,85,247,0.10)] hover:bg-primary/10 hover:text-white transition-all active:scale-95 group"
                    >
                        <Layout size={16} />
                        <span className="text-[11px] font-bold text-slate-300 group-hover:text-white">سرفصل‌ها</span>
                    </button>

                    {item.content && (
                        <div className="relative" ref={sessionMenuRef}>
                            <button onClick={() => setIsSessionMenuOpen(o => !o)} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isSessionMenuOpen ? 'bg-dark-lightest text-white' : 'text-slate-400 hover:text-white hover:bg-dark-lightest'}`}><MoreVertical size={20} /></button>
                            {isSessionMenuOpen && (
                                <div className="absolute left-0 top-full mt-2 w-48 bg-dark-lightest border border-purple-900/30 rounded-2xl shadow-2xl z-20 overflow-hidden backdrop-blur-xl">
                                    <button onClick={() => { onCopy(); }} className="w-full text-right px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-3 text-slate-200 transition-colors">
                                        {copied ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} className="text-slate-400" />} {copied ? 'کپی شد' : 'کپی متن درس'}
                                    </button>
                                    <button onClick={() => { onRegenerate(item.id); setIsSessionMenuOpen(false); }} className="w-full text-right px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-3 text-primary transition-colors border-t border-purple-900/20">
                                        <RefreshCw size={16} /> تولید مجدد درس
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
            <h3 className={`text-2xl md:text-3xl font-bold mb-8 text-white ${isEnglish(item.title) ? 'ltr-content' : ''}`}>{item.title}</h3>
            
            {/* Attached Top Media (Visible to course author & all enrolled learners) */}
            {topMedia.length > 0 && (
                <SessionMediaGallery
                    media={topMedia}
                    canManage={canManageMedia}
                    onDelete={handleDeleteMedia}
                    onTogglePosition={handleToggleMediaPos}
                />
            )}

            {(!item.content || loadingItemId === item.id) ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="relative w-20 h-20 mb-6">
                        <div className="absolute inset-0 border-4 border-purple-900/30 rounded-full" />
                        <div className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" />
                        <Bot className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-primary" size={24} />
                    </div>
                    <h4 className="text-xl font-bold text-white mb-2">در حال تالیف این درس...</h4>
                    <p className="text-slate-400 max-w-sm">هوش مصنوعی در حال گردآوری بهترین مطالب برای شماست.</p>
                </div>
            ) : (
                <>
                    <MarkdownContent content={item.content} className={`prose prose-invert prose-purple max-w-none prose-pre:bg-dark-lightest prose-pre:border prose-pre:border-purple-900/30 prose-p:text-slate-300 prose-headings:text-white prose-a:text-primary ${isEnglish(item.content) ? 'ltr-content' : ''}`} />
                    {bottomMedia.length > 0 && (
                        <SessionMediaGallery
                            media={bottomMedia}
                            canManage={canManageMedia}
                            onDelete={handleDeleteMedia}
                            onTogglePosition={handleToggleMediaPos}
                        />
                    )}
                    <div className="mt-20 space-y-6">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-10 border-t border-purple-900/10">
                            <div className="flex-1 w-full">
                                {prevItem && <button onClick={() => onNavItem(prevItem)} className="group flex items-center gap-3 text-slate-400 hover:text-white bg-dark-lightest/30 px-4 py-2.5 rounded-xl border border-purple-900/5 hover:border-purple-900/20 w-full sm:w-fit transition-all">
                                    <ChevronRight size={18} className="group-hover:-translate-x-1.5 transition-transform text-slate-500" /><span className="text-sm font-bold truncate max-w-[200px]">{prevItem.title}</span>
                                </button>}
                            </div>
                            <div className="flex-1 w-full flex justify-end">
                                {nextItem && (() => {
                                    const currentPassed = Boolean(item.quiz_passed) || (quizSummary && quizSummary.best_score !== null && quizSummary.best_score !== undefined && quizSummary.best_score >= 70);
                                    const isNextLocked = Boolean(nextItem.is_locked) || !currentPassed;
                                    return isNextLocked ? (
                                        <button
                                            type="button"
                                            onClick={() => onNavItem(nextItem)}
                                            title="برای باز شدن جلسه بعد، باید در آزمون این جلسه حداقل نمره ۷۰٪ کسب کنید"
                                            className="flex items-center gap-2.5 text-slate-500 bg-dark-lightest/20 px-4 py-2.5 rounded-xl border border-white/[0.06] hover:border-amber-500/30 w-full sm:w-fit transition-all cursor-not-allowed"
                                        >
                                            <Lock size={15} className="text-amber-400/80 shrink-0" />
                                            <span className="text-xs sm:text-sm font-bold truncate max-w-[180px]">{nextItem.title}</span>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/25 shrink-0">آزمون ۷۰٪+</span>
                                        </button>
                                    ) : (
                                        <button onClick={() => onNavItem(nextItem)} className="group flex items-center gap-3 text-slate-300 hover:text-white bg-dark-lightest/40 px-4 py-2.5 rounded-xl border border-emerald-500/20 hover:border-emerald-500/40 w-full sm:w-fit transition-all">
                                            <span className="text-sm font-bold truncate max-w-[200px]">{nextItem.title}</span><ChevronLeft size={18} className="group-hover:translate-x-1.5 transition-transform text-emerald-400" />
                                        </button>
                                    );
                                })()}
                            </div>
                        </div>
                        <div>
                            {(() => {
                                const bestScore = (quizSummary && quizSummary.best_score !== null && quizSummary.best_score !== undefined)
                                    ? quizSummary.best_score
                                    : (item.best_quiz_score !== null && item.best_quiz_score !== undefined ? item.best_quiz_score : null);
                                const isPassed = Boolean(item.quiz_passed) || (bestScore !== null && bestScore >= 70);
                                const isFailed = !isPassed && bestScore !== null && bestScore < 70;
                                return (
                                    <button
                                        type="button"
                                        onClick={handleOpenQuiz}
                                        className={`w-full flex items-center justify-center gap-3 text-white py-4 px-5 rounded-2xl font-bold shadow-lg transition-all group ${
                                            isPassed
                                                ? 'bg-gradient-to-r from-emerald-500/90 to-teal-600/90 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-900/20'
                                                : isFailed
                                                    ? 'bg-gradient-to-r from-rose-500/90 to-red-600/90 hover:from-rose-500 hover:to-red-500 shadow-rose-900/25'
                                                    : 'bg-gradient-to-r from-primary/90 to-indigo-600/90 hover:from-primary hover:to-indigo-500 shadow-primary/20'
                                        }`}
                                    >
                                        {isPassed ? (
                                            <CheckCircle size={20} className="group-hover:scale-110 transition-transform shrink-0" />
                                        ) : isFailed ? (
                                            <RefreshCw size={18} className="group-hover:rotate-90 transition-transform shrink-0" />
                                        ) : (
                                            <Sparkles size={20} className="group-hover:rotate-12 transition-transform shrink-0" />
                                        )}
                                        <span>
                                            {isPassed
                                                ? 'آزمون تستی جلسه (قبول‌شده)'
                                                : isFailed
                                                    ? 'آزمون مجدد جلسه'
                                                    : 'آزمون تستی جلسه و تایید یادگیری'}
                                        </span>
                                        {bestScore !== null && (
                                            <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                                                isPassed ? 'bg-black/20 text-emerald-50' : 'bg-black/25 text-rose-100'
                                            }`}>
                                                {Math.round(bestScore)}%
                                            </span>
                                        )}
                                    </button>
                                );
                            })()}
                        </div>

                        {isQuizModalOpen && (
                            <QuizModal
                                item={item}
                                onClose={handleCloseQuiz}
                                onQuizSubmitted={(res) => {
                                    if (res.passed || res.quiz_passed) {
                                        wasPausedBeforeQuizRef.current = true;
                                        setIsTimerPaused(true);
                                    }
                                    setQuizSummary(prev => ({
                                        ...(prev || {}),
                                        best_score: res.best_score,
                                        latest_score: res.score_percent,
                                        attempts_count: res.attempts_count,
                                    }));
                                    if (onQuizSubmitted) onQuizSubmitted(res);
                                }}
                                onGoToNextSession={nextItem ? () => {
                                    setIsQuizModalOpen(false);
                                    onNavItem({ ...nextItem, is_locked: false });
                                } : null}
                            />
                        )}
                    </div>
                </>
            )}

            {isMediaModalOpen && (
                <SessionMediaModal
                    item={item}
                    isPublished={isCoursePublished}
                    onClose={() => setIsMediaModalOpen(false)}
                    onMediaAdded={async () => {
                        if (onRefreshCourse) await onRefreshCourse();
                    }}
                />
            )}
        </div>
    );
}

function CoachSidebar({ course, viewingItem, vColor, isCoachMode, setIsCoachMode, isCoachFullScreen, setIsCoachFullScreen, isSidebarOpen, setIsSidebarOpen, coachMessages, coachInput, setCoachInput, selectedCoachAction, setSelectedCoachAction, coachAttachedMedia, setCoachAttachedMedia, isCoachLoading, onSendCoach, coachScrollRef, openChapters, setOpenChapters, onItemClick }) {
    const prevLenRef = React.useRef(coachMessages.length);
    React.useEffect(() => {
        const container = coachScrollRef.current;
        if (container) {
            const isNewMessage = coachMessages.length > prevLenRef.current;
            const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
            if (isNewMessage || isNearBottom || isCoachLoading) {
                container.scrollTop = container.scrollHeight;
            }
        }
        prevLenRef.current = coachMessages.length;
    }, [coachMessages, isCoachLoading]);

    return (
        <div className="bg-dark-lighter border border-purple-900/20 rounded-[2.5rem] p-6 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] h-full lg:h-[calc(100vh-4rem)] flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    {viewingItem && (
                        <button onClick={() => setIsCoachMode(m => !m)} className={`flex items-center gap-2.5 h-9 px-4 rounded-full transition-all ${isCoachMode ? 'bg-primary text-white shadow-[0_0_20px_rgba(168,85,247,0.4)]' : 'bg-dark-lightest/50 text-slate-400 hover:text-primary border border-purple-900/20'}`}>
                            <Sparkles size={18} className={isCoachMode ? 'animate-pulse' : ''} /><span className="text-xs font-bold">هوش مصنوعی</span>
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {isCoachMode && <button onClick={() => setIsCoachFullScreen(true)} className="w-8 h-8 flex items-center justify-center bg-dark-lightest/50 hover:bg-primary/10 text-slate-400 hover:text-primary rounded-lg transition-all"><Maximize size={16} /></button>}
                    <button onClick={() => setIsSidebarOpen(false)} className="w-8 h-8 flex items-center justify-center bg-dark-lightest/50 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-lg transition-all"><X size={16} /></button>
                </div>
            </div>
            {!isCoachMode && (
                <div className="mb-8 pb-6 border-b border-purple-900/10">
                    <h3 className="text-xl font-bold text-white mb-4 leading-tight">{course.short_title || course.title}</h3>
                    <div className="flex justify-between text-xs mb-2 px-1"><span className={`${vColor.classes.text} font-bold`}>{Math.round(course.progress)}%</span></div>
                    <div className="w-full bg-dark-lightest/50 h-2 rounded-full overflow-hidden shadow-inner">
                        <div className={`bg-gradient-to-r ${vColor.classes.from} ${vColor.classes.to} h-full transition-all duration-700 ${vColor.classes.dropShadow}`} style={{ width: `${course.progress}%` }} />
                    </div>
                </div>
            )}
            <div className="flex-1 flex flex-col overflow-hidden relative">
                {isCoachMode ? (
                    <div className="flex-1 flex flex-col h-full absolute inset-0">
                        <div className="flex-1 overflow-y-auto pr-1 pb-2 space-y-5" ref={coachScrollRef}>
                            {coachMessages.length === 0 && (
                                <div className="py-6 px-2 text-center space-y-3">
                                    <p className="text-xs text-slate-400">از گزینه‌های سریع زیر استفاده کنید یا <span className="text-primary font-mono font-bold">@</span> بزنید:</p>
                                    <div className="flex flex-wrap justify-center gap-1.5">
                                        {COACH_ACTIONS.map(act => {
                                            const IconComp = window.Icons[act.icon] || Sparkles;
                                            return (
                                                <button
                                                    key={act.id}
                                                    type="button"
                                                    onClick={() => setSelectedCoachAction(act)}
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition-all hover:scale-105 ${act.accent}`}
                                                >
                                                    <IconComp size={12} />
                                                    <span>{act.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            {coachMessages.map((msg, idx) => (
                                <div key={idx} className="flex flex-col w-full">
                                    {msg.role === 'user' ? (
                                        <div className="bg-primary/15 border border-primary/25 text-slate-100 px-3.5 py-2.5 rounded-2xl rounded-tr-sm max-w-[92%] ml-auto text-[13px] leading-relaxed whitespace-pre-wrap space-y-2">
                                            {msg.images && msg.images.length > 0 && (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {msg.images.map((src, i) => (
                                                        <img key={i} src={src} alt="تصویر ارسالی" className="max-h-36 rounded-xl border border-primary/25 object-cover" />
                                                    ))}
                                                </div>
                                            )}
                                            {msg.audio && msg.audio.length > 0 && (
                                                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-primary/20 border border-primary/25 text-purple-200 text-[11px] font-medium">
                                                    <span>🎤 پیام صوتی پیوست شد</span>
                                                </div>
                                            )}
                                            {msg.content && <div>{msg.content}</div>}
                                        </div>
                                    ) : (
                                        <div className="text-slate-200 w-full text-[13px] leading-relaxed py-1">
                                            <div dangerouslySetInnerHTML={{ __html: marked.parse(msg.content || '...') }} className={`prose prose-sm prose-invert prose-purple prose-p:my-1 prose-a:text-primary prose-strong:text-white max-w-none ${isEnglish(msg.content) ? 'ltr-content' : ''}`} />
                                        </div>
                                    )}
                                </div>
                            ))}
                            {isCoachLoading && <div className="flex items-center gap-2 py-2"><Loader2 size={14} className="text-primary animate-spin" /><span className="animate-pulse text-xs text-slate-400">در حال فکر کردن...</span></div>}
                        </div>
                        <div className="mt-2">
                            <CoachInputBox
                                input={coachInput}
                                setInput={setCoachInput}
                                selectedAction={selectedCoachAction}
                                setSelectedAction={setSelectedCoachAction}
                                attachedMedia={coachAttachedMedia}
                                setAttachedMedia={setCoachAttachedMedia}
                                isLoading={isCoachLoading}
                                onSend={onSendCoach}
                                vColor={vColor}
                                size="compact"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col gap-2.5 overflow-y-auto pr-1 pb-4 h-full absolute inset-0">
                        <ChapterNav course={course} viewingItem={viewingItem} vColor={vColor} openChapters={openChapters} setOpenChapters={setOpenChapters} onItemClick={onItemClick} />
                    </div>
                )}
            </div>
        </div>
    );
}

function CoursesGrid({ courses, currentUser, onSelectCourse, onEditCourse, onDeleteCourse, onTogglePublish, onCopyCourseContent, onOpenGlobalCourses, activeMenu, setActiveMenu, menuRef }) {
    const storageKey = `course_order_${(currentUser || 'default').trim()}`;
    const [courseOrder, setCourseOrder] = React.useState(() => {
        try {
            const raw = localStorage.getItem(storageKey);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });
    const [draggedId, setDraggedId] = React.useState(null);
    const [dragOverId, setDragOverId] = React.useState(null);
    const [showCompleted, setShowCompleted] = React.useState(true);

    const orderedCourses = React.useMemo(() => {
        const idxMap = new Map(courseOrder.map((id, i) => [id, i]));
        return [...courses].sort((a, b) => {
            const ia = idxMap.has(a.id) ? idxMap.get(a.id) : 1e6;
            const ib = idxMap.has(b.id) ? idxMap.get(b.id) : 1e6;
            return ia - ib;
        });
    }, [courses, courseOrder]);

    const inProgressCourses = orderedCourses.filter(c => (c.progress || 0) < 100);
    const completedCourses = orderedCourses.filter(c => (c.progress || 0) >= 100);

    const handleDrop = (targetId) => {
        if (draggedId === null || draggedId === targetId) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }
        const ids = orderedCourses.map(c => c.id);
        const fromIdx = ids.indexOf(draggedId);
        const toIdx = ids.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }
        const next = [...ids];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        setCourseOrder(next);
        try {
            localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        setDraggedId(null);
        setDragOverId(null);
    };

    const renderDraggableCard = (course) => (
        <div
            key={course.id}
            draggable
            onDragStart={(e) => {
                setDraggedId(course.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(course.id));
            }}
            onDragOver={(e) => {
                e.preventDefault();
                if (draggedId !== null && draggedId !== course.id && dragOverId !== course.id) {
                    setDragOverId(course.id);
                }
            }}
            onDragLeave={() => {
                if (dragOverId === course.id) setDragOverId(null);
            }}
            onDrop={(e) => {
                e.preventDefault();
                handleDrop(course.id);
            }}
            onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
            }}
            className={`h-full rounded-[2rem] transition-all duration-200 ${
                draggedId === course.id ? 'opacity-40 scale-[0.97]' : ''
            } ${
                dragOverId === course.id ? 'ring-2 ring-primary/60 scale-[1.01]' : ''
            }`}
        >
            <CourseCard
                course={course}
                onSelect={onSelectCourse}
                onEdit={onEditCourse}
                onDelete={onDeleteCourse}
                onTogglePublish={onTogglePublish}
                onCopyCourse={onCopyCourseContent}
                activeMenu={activeMenu}
                setActiveMenu={setActiveMenu}
                menuRef={menuRef}
            />
        </div>
    );

    return (
        <div className="space-y-10">
            {/* In-Progress Courses Section */}
            <section className="space-y-6">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                        <h2 className="text-2xl font-bold flex items-center gap-3 text-white">
                            <Layout className="text-primary" size={26} /> دوره‌های در حال یادگیری
                        </h2>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-primary/15 text-primary">
                            {inProgressCourses.length}
                        </span>
                    </div>
                    <button
                        onClick={onOpenGlobalCourses}
                        className="group flex items-center gap-2 bg-primary/10 hover:bg-primary/20 border border-primary/25 hover:border-primary/50 text-primary px-5 py-2.5 rounded-2xl font-bold text-sm transition-all hover:shadow-[0_0_25px_rgba(168,85,247,0.25)]"
                    >
                        <Globe size={18} className="group-hover:rotate-12 transition-transform" />
                        <span>کاوش دوره‌های عمومی</span>
                    </button>
                </div>

                {inProgressCourses.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {inProgressCourses.map(renderDraggableCard)}
                    </div>
                ) : (
                    <div className="py-12 px-6 rounded-[2rem] bg-white/[0.02] border border-dashed border-white/10 text-center space-y-2">
                        <Trophy size={28} className="mx-auto text-emerald-400/80" />
                        <p className="text-sm font-bold text-slate-200">همه دوره‌های شما تکمیل شده‌اند!</p>
                        <p className="text-xs text-slate-500">می‌توانید از دوره‌های عمومی یک دوره جدید انتخاب کنید.</p>
                    </div>
                )}
            </section>

            {/* Completed Courses Separate Section */}
            {completedCourses.length > 0 && (
                <section className="space-y-5 pt-6 border-t border-white/[0.06]">
                    <button
                        type="button"
                        onClick={() => setShowCompleted(v => !v)}
                        className="w-full flex items-center justify-between gap-3 group"
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                                <Trophy size={16} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">
                                دوره‌های تکمیل‌شده
                            </h3>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300">
                                {completedCourses.length}
                            </span>
                        </div>
                        <ChevronLeft
                            size={18}
                            className={`text-slate-500 group-hover:text-slate-300 transition-transform duration-200 ${showCompleted ? '-rotate-90' : ''}`}
                        />
                    </button>

                    {showCompleted && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-95">
                            {completedCourses.map(renderDraggableCard)}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

function CoursesView({ courses, selectedCourse, viewingItem, setViewingItem, onSelectCourse, onBack, onEditCourse, onDeleteCourse, onTogglePublish, onOpenGlobalCourses, onGenerateMicro, onGenerateItem, onSyncStudyTime, onQuizSubmitted, onLockedItemClick, onRefreshCourse, onCopyContent, onCopyCourseContent, onSendCoach, activeMenu, setActiveMenu, menuRef, sessionMenuRef, isSessionMenuOpen, setIsSessionMenuOpen, copied, isSidebarOpen, setIsSidebarOpen, isCoachMode, setIsCoachMode, isCoachFullScreen, setIsCoachFullScreen, coachMessages, coachInput, setCoachInput, selectedCoachAction, setSelectedCoachAction, coachAttachedMedia, setCoachAttachedMedia, isCoachLoading, coachScrollRef, openChapters, setOpenChapters, studyTimer, loadingItemId, sidebarRatio, isDragging, startDrag, contentRef, isTimerPaused, setIsTimerPaused, onManualTimeUpdate, onOpenChatModal, onOpenSourceCourseModal, autoGenerateSessionCovers, setAutoGenerateSessionCovers, coursesLoading, batchGenState, onGenerateAll, onCancelGenerateAll, currentUser, onOpenExercises }) {
    const isAmir = (currentUser || '').trim() === 'amir';
    if (!selectedCourse) {
        if (coursesLoading) {
            return (
                <div className="flex items-center justify-center min-h-[85vh]">
                    <Loader2 size={36} className="text-primary animate-spin" />
                </div>
            );
        }
        if (courses.length === 0) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[85vh] py-6 px-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
                    
                    {/* Unified Premium Hero Card */}
                    <div className="max-w-5xl w-full bg-dark-lighter/40 backdrop-blur-2xl border border-white/[0.05] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] rounded-[2.75rem] p-8 md:p-12 relative overflow-hidden flex flex-col items-center gap-8 text-center">
                        
                        {/* Interactive Background Glows */}
                        <div className="absolute top-[-25%] right-[-10%] w-[400px] h-[400px] bg-primary/20 blur-[130px] rounded-full pointer-events-none" />
                        <div className="absolute bottom-[-25%] left-[-10%] w-[350px] h-[350px] bg-indigo-500/15 blur-[120px] rounded-full pointer-events-none" />
                        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                        
                        {/* Onboarding Header Hero */}
                        <div className="relative z-10 flex flex-col items-center">
                            <div className="w-16 h-16 bg-gradient-to-tr from-primary to-indigo-500 rounded-[1.75rem] flex items-center justify-center text-white shadow-[0_0_45px_rgba(168,85,247,0.45)] mb-5 animate-pulse">
                                <Sparkles size={32} className="text-white" />
                            </div>
                            
                            <h1 className="text-3xl md:text-[42px] font-black text-white mb-4 bg-gradient-to-l from-white via-slate-100 to-purple-200 bg-clip-text text-transparent leading-tight text-center w-full">
                                به <span className="bg-gradient-to-l from-primary to-indigo-400 bg-clip-text text-transparent font-black">پلتفرم هوشمند آموزش کرانسا</span> خوش آمدید
                            </h1>
                            
                            <p className="text-slate-300 text-sm md:text-[15px] max-w-2xl leading-relaxed text-center w-full">
                                کرانسا دستیار هوشمند اختصاصی شماست که مباحث دلخواهتان را با برنامه‌ای منحصر‌به‌فرد، مربی هوشمند و ابزارهای تحلیلی پیشرفته به شما می‌آموزد.
                            </p>
                        </div>

                        {/* Subtle Premium Divider */}
                        <div className="w-full h-px bg-white/[0.04] relative z-10" />

                        {/* Integrated 4 Features Showcase Grid */}
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 text-right relative z-10">
                            {/* Feature 1 */}
                            <div className="bg-white/[0.015] border border-white/[0.02] hover:border-primary/20 hover:bg-white/[0.035] p-5 rounded-2xl shadow-sm transition-all duration-300 hover:-translate-y-0.5 group flex items-start gap-4">
                                <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-primary/10 to-indigo-500/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(168,85,247,0.15)]">
                                    <BookOpen size={20} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-primary transition-colors">ساخت دوره هوشمند</h3>
                                    <p className="text-slate-400 text-xs md:text-[13px] leading-relaxed">
                                        هوش مصنوعی بلو با تحلیل شخصیت و اطلاعات شما، قدم به قدم یک دوره کامل و شخصی طبق ویژگی‌های خودتان به‌سرعت برایتان می‌سازد.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 2 */}
                            <div className="bg-white/[0.015] border border-white/[0.02] hover:border-primary/20 hover:bg-white/[0.035] p-5 rounded-2xl shadow-sm transition-all duration-300 hover:-translate-y-0.5 group flex items-start gap-4">
                                <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500/10 to-primary/5 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                                    <Bot size={20} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-indigo-400 transition-colors">مربی اختصاصی و دستیار هوشمند درس</h3>
                                    <p className="text-slate-400 text-xs md:text-[13px] leading-relaxed">
                                        دستیار هوشمند در سایدبار همواره کنار شماست؛ سوال بپرسید، مثال بخواهید، خلاصه درس بگیرید و اشکالات خود را برطرف کنید.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 3 */}
                            <div className="bg-white/[0.015] border border-white/[0.02] hover:border-primary/20 hover:bg-white/[0.035] p-5 rounded-2xl shadow-sm transition-all duration-300 hover:-translate-y-0.5 group flex items-start gap-4">
                                <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-yellow-500/10 to-orange-500/5 flex items-center justify-center text-yellow-400 group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(234,179,8,0.15)]">
                                    <Zap size={20} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-yellow-400 transition-colors">میکرودوره‌ها و استمرار روزانه</h3>
                                    <p className="text-slate-400 text-xs md:text-[13px] leading-relaxed">
                                        سیستم به صورت خودکار خلاصه‌درس‌های فشرده روزانه (میکرودوره) را آماده می‌کند تا با چند دقیقه مطالعه، زنجیره زنجیره‌ی استمرارتان قطع نشود.
                                    </p>
                                </div>
                            </div>

                            {/* Feature 4 */}
                            <div className="bg-white/[0.015] border border-white/[0.02] hover:border-primary/20 hover:bg-white/[0.035] p-5 rounded-2xl shadow-sm transition-all duration-300 hover:-translate-y-0.5 group flex items-start gap-4">
                                <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/5 flex items-center justify-center text-green-400 group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(34,197,94,0.15)]">
                                    <BarChart size={20} />
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-base font-bold text-white mb-1.5 group-hover:text-green-400 transition-colors">پایش هوشمند زمان و روند پیشرفت</h3>
                                    <p className="text-slate-400 text-xs md:text-[13px] leading-relaxed">
                                        ردیابی دقیق زنده مدت‌زمان مطالعه هر بخش و تحلیل پیشرفت روزهای فعال هفته شما با ارائه‌ی بینش‌های شناختی هوش مصنوعی.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Large, Glowing & Prominent Action Button CTA */}
                        <div className="w-full flex flex-col items-center gap-4 pt-4 relative z-10">
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <div className="relative group/lock">
                                    <button
                                        type="button"
                                        onClick={() => isAmir && onOpenChatModal()}
                                        aria-disabled={!isAmir || undefined}
                                        title={!isAmir ? 'ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.' : undefined}
                                        className={`relative overflow-hidden px-8 py-4 rounded-[1.25rem] font-black text-base transition-all duration-300 flex items-center gap-3 select-none ${
                                            !isAmir
                                                ? 'bg-white/[0.05] border border-white/10 text-slate-400 opacity-65 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-primary via-indigo-600 to-primary/90 text-white shadow-[0_0_35px_rgba(168,85,247,0.35)] hover:shadow-[0_0_55px_rgba(168,85,247,0.6)] hover:scale-[1.03] active:scale-[0.98] cursor-pointer'
                                        }`}
                                    >
                                        {!isAmir ? (
                                            <Lock size={19} className="text-amber-400 shrink-0" />
                                        ) : (
                                            <Sparkles size={20} className="animate-[spin_5s_linear_infinite] text-purple-200" />
                                        )}
                                        <span>ساخت دوره با هوش مصنوعی بلو</span>
                                    </button>
                                    {!isAmir && (
                                        <div className="pointer-events-none opacity-0 invisible group-hover/lock:opacity-100 group-hover/lock:visible transition-all duration-150 absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 z-50 w-64 px-3.5 py-2.5 rounded-xl bg-[#1a1525]/95 border border-amber-500/35 text-amber-100 text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center gap-2 leading-relaxed text-right">
                                            <Lock size={13} className="text-amber-400 shrink-0" />
                                            <span>ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.</span>
                                        </div>
                                    )}
                                </div>
                                <div className="relative group/lock">
                                    <button
                                        type="button"
                                        onClick={() => isAmir && onOpenSourceCourseModal()}
                                        aria-disabled={!isAmir || undefined}
                                        title={!isAmir ? 'ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.' : undefined}
                                        className={`px-7 py-4 rounded-[1.25rem] font-bold text-base transition-all duration-300 flex items-center gap-2.5 ${
                                            !isAmir
                                                ? 'bg-white/[0.04] border border-white/10 text-slate-400 opacity-65 cursor-not-allowed'
                                                : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 hover:text-white cursor-pointer'
                                        }`}
                                    >
                                        {!isAmir ? (
                                            <Lock size={18} className="text-amber-400 shrink-0" />
                                        ) : (
                                            <FileText size={20} className="text-emerald-400" />
                                        )}
                                        <span>ساخت دوره از محتوای خودم</span>
                                    </button>
                                    {!isAmir && (
                                        <div className="pointer-events-none opacity-0 invisible group-hover/lock:opacity-100 group-hover/lock:visible transition-all duration-150 absolute bottom-full mb-2.5 left-1/2 -translate-x-1/2 z-50 w-64 px-3.5 py-2.5 rounded-xl bg-[#1a1525]/95 border border-amber-500/35 text-amber-100 text-xs font-semibold shadow-2xl backdrop-blur-md flex items-center gap-2 leading-relaxed text-right">
                                            <Lock size={13} className="text-amber-400 shrink-0" />
                                            <span>ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={onOpenGlobalCourses}
                                className="group flex items-center gap-2 bg-white/[0.03] hover:bg-primary/10 border border-white/[0.06] hover:border-primary/30 text-slate-300 hover:text-primary px-6 py-3 rounded-2xl font-bold text-sm transition-all"
                            >
                                <Globe size={18} className="group-hover:rotate-12 transition-transform" />
                                <span>یا دوره‌های عمومی کاربران را کاوش کنید</span>
                                <ChevronLeft size={16} className="opacity-60 group-hover:opacity-100 group-hover:-translate-x-0.5 transition-all" />
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <CoursesGrid
                courses={courses}
                currentUser={currentUser}
                onSelectCourse={onSelectCourse}
                onEditCourse={onEditCourse}
                onDeleteCourse={onDeleteCourse}
                onTogglePublish={onTogglePublish}
                onCopyCourseContent={onCopyCourseContent}
                onOpenGlobalCourses={onOpenGlobalCourses}
                activeMenu={activeMenu}
                setActiveMenu={setActiveMenu}
                menuRef={menuRef}
            />
        );
    }

    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = React.useState(false);
    const sColor = getCourseColor(selectedCourse.color);
    const vColor = sColor;
    const items = selectedCourse.items || [];
    const curIdx = viewingItem ? items.findIndex(i => i.id === viewingItem.id) : -1;
    const prevItem = curIdx > 0 ? items[curIdx - 1] : null;
    const nextItem = curIdx !== -1 && curIdx < items.length - 1 ? items[curIdx + 1] : null;
    const navItem = (item) => {
        if (!item) return;
        if (item.is_locked) {
            const blocker = items.find(i => !i.is_locked && !i.quiz_passed);
            if (onLockedItemClick) onLockedItemClick(item, blocker);
            return;
        }
        return item.content ? setViewingItem(item) : onGenerateItem(item.id, autoGenerateSessionCovers);
    };

    return (
        <div className="flex flex-col gap-8">
            {!viewingItem && <CourseHero course={selectedCourse} sColor={sColor} onBack={onBack} onEditCourse={() => onEditCourse(selectedCourse)} onContinue={navItem} onDelete={onDeleteCourse} onTogglePublish={onTogglePublish} onCopyCourse={onCopyCourseContent} onOpenExercises={onOpenExercises} />}
            {viewingItem ? (
                <div className="flex flex-col lg:flex-row gap-3 relative items-start w-full" ref={contentRef}>
                    <div className={`bg-dark-lighter border ${vColor.classes.border} rounded-[2rem] p-6 md:p-10 shadow-[0_0_40px_rgba(0,0,0,0.5)] min-h-[60vh]`}
                        style={{ width: isSidebarOpen ? (window.innerWidth >= 1024 ? `${100 - sidebarRatio}%` : '100%') : '100%', transition: isDragging ? 'none' : 'width 0.3s ease-in-out' }}>
                        <ItemContent 
                            item={viewingItem} vColor={vColor} studyTimer={studyTimer} 
                            isSessionMenuOpen={isSessionMenuOpen} setIsSessionMenuOpen={setIsSessionMenuOpen} 
                            sessionMenuRef={sessionMenuRef} onBack={() => setViewingItem(null)} 
                            onCopy={onCopyContent} copied={copied} onRegenerate={(id) => onGenerateItem(id, autoGenerateSessionCovers)} 
                            onSyncStudyTime={onSyncStudyTime} onQuizSubmitted={onQuizSubmitted} prevItem={prevItem} nextItem={nextItem} 
                            onNavItem={navItem} loadingItemId={loadingItemId}
                            isTimerPaused={isTimerPaused} setIsTimerPaused={setIsTimerPaused}
                            onManualTimeUpdate={onManualTimeUpdate}
                            canManageMedia={!selectedCourse?.source_course_id && !selectedCourse?.assigned_by_admin_id}
                            isCoursePublished={Boolean(selectedCourse?.is_published)}
                            onRefreshCourse={onRefreshCourse}
                            onMobileOutlineClick={() => {
                                setIsCoachMode(false);
                                setIsMobileSidebarOpen(true);
                            }}
                        />
                    </div>
                    {isSidebarOpen && (
                        <div className="w-4 cursor-col-resize hidden lg:flex items-center justify-center group self-stretch z-20 hover:bg-primary/5 transition-all" onMouseDown={startDrag}>
                            <div className="w-1.5 h-16 bg-primary/40 rounded-full group-hover:bg-primary transition-all opacity-0 group-hover:opacity-100" />
                        </div>
                    )}
                    <div className={`sticky top-8 hidden lg:block ${isSidebarOpen ? 'opacity-100' : 'w-0 opacity-0 lg:hidden'}`}
                        style={{ width: isSidebarOpen ? `${sidebarRatio}%` : '0%', transition: isDragging ? 'none' : 'width 0.3s ease-in-out, opacity 0.3s ease-in-out' }}>
                        <CoachSidebar course={selectedCourse} viewingItem={viewingItem} vColor={vColor} isCoachMode={isCoachMode} setIsCoachMode={setIsCoachMode} isCoachFullScreen={isCoachFullScreen} setIsCoachFullScreen={setIsCoachFullScreen} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} coachMessages={coachMessages} coachInput={coachInput} setCoachInput={setCoachInput} selectedCoachAction={selectedCoachAction} setSelectedCoachAction={setSelectedCoachAction} coachAttachedMedia={coachAttachedMedia} setCoachAttachedMedia={setCoachAttachedMedia} isCoachLoading={isCoachLoading} onSendCoach={onSendCoach} coachScrollRef={coachScrollRef} openChapters={openChapters} setOpenChapters={setOpenChapters} onItemClick={navItem} />
                    </div>
                    {!isSidebarOpen && (
                        <button onClick={() => setIsSidebarOpen(true)} className={`fixed left-0 top-1/2 -translate-y-1/2 bg-dark-lighter border ${vColor.classes.border} border-l-0 p-2 py-6 rounded-r-2xl shadow-[0_0_30px_rgba(0,0,0,0.5)] ${vColor.classes.text} transition-all z-40 group hidden lg:block`}>
                            <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    )}

                    {/* Mobile modern attractive handler (FAB) */}
                    <button 
                        onClick={() => {
                            setIsCoachMode(true);
                            setIsMobileSidebarOpen(true);
                        }}
                        className="lg:hidden fixed bottom-6 left-6 z-40 bg-dark-lightest/90 hover:bg-dark-lightest border border-purple-500/30 text-white px-4 py-2.5 rounded-full flex items-center gap-2 font-bold shadow-[0_4px_12px_rgba(0,0,0,0.5)] hover:scale-105 active:scale-95 transition-all duration-300 group backdrop-blur-md"
                    >
                        <Sparkles size={16} className="text-primary group-hover:rotate-12 transition-transform" />
                        <span className="text-[11px] tracking-tight text-slate-300">مربی هوشمند</span>
                    </button>

                    {/* Mobile Sidebar Overlay */}
                    {isMobileSidebarOpen && (
                        <div className="fixed inset-0 z-50 bg-dark/95 backdrop-blur-xl lg:hidden flex flex-col p-3 md:p-6 animate-in fade-in slide-in-from-bottom-8 duration-300">
                            <div className="flex-1 flex flex-col h-full overflow-hidden">
                                <CoachSidebar 
                                    course={selectedCourse} 
                                    viewingItem={viewingItem} 
                                    vColor={vColor} 
                                    isCoachMode={isCoachMode} 
                                    setIsCoachMode={setIsCoachMode} 
                                    isCoachFullScreen={isCoachFullScreen} 
                                    setIsCoachFullScreen={setIsCoachFullScreen} 
                                    isSidebarOpen={true} 
                                    setIsSidebarOpen={() => setIsMobileSidebarOpen(false)} 
                                    coachMessages={coachMessages} 
                                    coachInput={coachInput} 
                                    setCoachInput={setCoachInput} 
                                    selectedCoachAction={selectedCoachAction}
                                    setSelectedCoachAction={setSelectedCoachAction}
                                    coachAttachedMedia={coachAttachedMedia}
                                    setCoachAttachedMedia={setCoachAttachedMedia}
                                    isCoachLoading={isCoachLoading} 
                                    onSendCoach={onSendCoach} 
                                    coachScrollRef={coachScrollRef} 
                                    openChapters={openChapters} 
                                    setOpenChapters={setOpenChapters} 
                                    onItemClick={(item) => {
                                        setIsMobileSidebarOpen(false);
                                        navItem(item);
                                    }} 
                                />
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <CourseRoadmap 
                    course={selectedCourse} sColor={sColor} onItemClick={navItem} viewingItem={viewingItem} 
                    autoGenerateSessionCovers={autoGenerateSessionCovers} setAutoGenerateSessionCovers={setAutoGenerateSessionCovers}
                    batchGenState={batchGenState} onGenerateAll={onGenerateAll} onCancelGenerateAll={onCancelGenerateAll}
                />
            )}
        </div>
    );
}
const { useState, useRef, useEffect } = React;
const {
    BookOpen, Layout, Zap, BarChart, Settings, Sparkles, Edit2, FileText, Trophy, Shield
} = window.Icons;

// Minimal popover offering the three ways to start a new course: AI-guided, from own content, or hand-authored
function NewCourseMenu({ open, align, onPickSmart, onPickSource, onPickManual }) {
    if (!open) return null;
    const posClass = align === 'mobile' ? 'absolute top-full mt-2 left-0' : 'absolute bottom-full mb-2 right-0';
    return (
        <div className={`${posClass} z-50 min-w-[225px] bg-[#1a1525] border border-purple-500/20 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-sm`}>
            <button type="button" onClick={onPickSmart} className="w-full text-right px-4 py-3 flex items-center gap-3 text-slate-200 hover:bg-primary/10 hover:text-primary transition-colors">
                <Sparkles size={16} className="text-primary shrink-0" />
                <span className="flex flex-col items-start">
                    <span className="text-xs font-bold">ساخت هوشمند</span>
                    <span className="text-[10px] opacity-60">با هوش مصنوعی بلو</span>
                </span>
            </button>
            <button type="button" onClick={onPickSource} className="w-full text-right px-4 py-3 flex items-center gap-3 text-slate-200 hover:bg-primary/10 hover:text-primary transition-colors border-t border-purple-500/10">
                <FileText size={16} className="text-emerald-400 shrink-0" />
                <span className="flex flex-col items-start">
                    <span className="text-xs font-bold">ساخت از محتوای خودم</span>
                    <span className="text-[10px] opacity-60">PDF، Word، متن یا جزوه</span>
                </span>
            </button>
            <button type="button" onClick={onPickManual} className="w-full text-right px-4 py-3 flex items-center gap-3 text-slate-200 hover:bg-primary/10 hover:text-primary transition-colors border-t border-purple-500/10">
                <Edit2 size={16} className="text-primary shrink-0" />
                <span className="flex flex-col items-start">
                    <span className="text-xs font-bold">ساخت دستی</span>
                    <span className="text-[10px] opacity-60">وارد کردن اطلاعات دوره توسط خودتان</span>
                </span>
            </button>
        </div>
    );
}

function Sidebar({ currentView, userRole, onNavigate, onOpenChatModal, onOpenSourceCourseModal, onOpenCourseCreateModal, onLogout }) {
    const navItems = [
        { view: 'courses', icon: Layout, label: 'دوره‌ها' },
        { view: 'micro', icon: Zap, label: 'میکرو دوره‌ها' },
        { view: 'progress', icon: BarChart, label: 'پیشرفت' },
        { view: 'ranking', icon: Trophy, label: 'رتبه‌بندی' },
        ...(userRole === 'admin' ? [{ view: 'admin', icon: Shield, label: 'پنل ادمین' }] : []),
        { view: 'settings', icon: Settings, label: 'تنظیمات' },
    ];

    const navigate = (view) => { onNavigate(view); };

    const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const desktopMenuRef = useRef(null);
    const mobileMenuRef = useRef(null);

    useEffect(() => {
        const onClickOutside = (e) => {
            if (desktopMenuRef.current && !desktopMenuRef.current.contains(e.target)) setDesktopMenuOpen(false);
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) setMobileMenuOpen(false);
        };
        document.addEventListener('mousedown', onClickOutside);
        return () => document.removeEventListener('mousedown', onClickOutside);
    }, []);

    return (
        <>
            {/* Desktop sidebar */}
            <div className="hidden md:block w-[72px] shrink-0 z-50 relative">
                <aside className="group fixed top-[110px] bottom-[110px] right-4 w-[72px] hover:w-[218px] bg-dark-lighter/95 backdrop-blur-xl border border-white/[0.06] flex flex-col shadow-[0_8px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.04)] rounded-[1.75rem] transition-[width] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] overflow-hidden">
                    {/* Logo */}
                    <div className="flex items-center h-16 px-[18px] shrink-0 border-b border-white/[0.05]">
                        <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded-xl bg-primary/15 border border-primary/20 shadow-[0_0_12px_rgba(168,85,247,0.15)]">
                            <BookOpen className="text-primary" size={15} />
                        </div>
                        <span className="mr-3 text-[15px] font-bold bg-gradient-to-l from-purple-300 to-indigo-300 bg-clip-text text-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap tracking-wide">
                            بلو لرن
                        </span>
                    </div>

                    {/* Nav */}
                    <nav className="flex-1 flex flex-col gap-0.5 p-2 pt-2.5">
                        {navItems.map(({ view, icon: Icon, label }) => (
                            <button
                                key={view}
                                onClick={() => navigate(view)}
                                title={label}
                                className={`relative flex items-center h-10 rounded-xl transition-all duration-200 group/item overflow-hidden ${currentView === view ? 'bg-primary/15 text-primary' : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.05]'}`}
                            >
                                {currentView === view && (
                                    <span className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-primary rounded-l-full shadow-[0_0_6px_rgba(168,85,247,0.7)]" />
                                )}
                                <span className="flex items-center justify-center w-[52px] shrink-0">
                                    <Icon size={17} className={`transition-transform duration-200 ${currentView === view ? '' : 'group-hover/item:scale-110'}`} />
                                </span>
                                <span className="text-[15px] font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pr-1 leading-none">{label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* New course button */}
                    <div className="p-2.5 pb-4 shrink-0 border-t border-white/[0.04] relative" ref={desktopMenuRef}>
                        <button
                            onClick={() => setDesktopMenuOpen(o => !o)}
                            title="دوره جدید"
                            className="w-full h-10 flex items-center rounded-xl bg-primary/20 hover:bg-primary/30 border border-primary/25 hover:border-primary/50 text-primary transition-all duration-200 group/btn overflow-hidden"
                        >
                            <span className="flex items-center justify-center w-[52px] shrink-0">
                                <Sparkles size={17} className="group-hover/btn:scale-125 group-hover/btn:rotate-[15deg] transition-transform duration-300 text-primary drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                            </span>
                            <span className="text-[15px] font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pr-1">دوره جدید</span>
                        </button>
                        <NewCourseMenu
                            open={desktopMenuOpen} align="desktop"
                            onPickSmart={() => { setDesktopMenuOpen(false); onOpenChatModal(); }}
                            onPickSource={() => { setDesktopMenuOpen(false); onOpenSourceCourseModal(); }}
                            onPickManual={() => { setDesktopMenuOpen(false); onOpenCourseCreateModal(); }}
                        />
                    </div>
                </aside>
            </div>

            {/* Mobile header */}
            <header className="md:hidden flex justify-between items-center px-4 py-2.5 border-b border-white/[0.05] bg-dark-lighter/90 backdrop-blur-xl sticky top-0 z-20">
                <div className="flex items-center gap-2">
                    <div className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary/15 border border-primary/20">
                        <BookOpen size={13} className="text-primary" />
                    </div>
                    <span className="text-sm font-bold bg-gradient-to-l from-purple-300 to-indigo-300 bg-clip-text text-transparent">بلو لرن</span>
                </div>
                <div className="flex items-center gap-1">
                    <div className="flex items-center gap-0.5 bg-dark-lightest/70 p-1 rounded-xl border border-white/[0.05]">
                        {navItems.map(({ view, icon: Icon }) => (
                            <button
                                key={view}
                                onClick={() => navigate(view)}
                                className={`p-2 rounded-lg transition-all duration-200 ${currentView === view ? 'bg-primary/20 text-primary' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                <Icon size={16} />
                            </button>
                        ))}
                    </div>
                    <div className="relative mr-1" ref={mobileMenuRef}>
                        <button
                            onClick={() => setMobileMenuOpen(o => !o)}
                            className="p-2 rounded-xl text-primary bg-primary/15 hover:bg-primary/25 border border-primary/20 transition-all duration-200 flex items-center justify-center"
                            title="دوره جدید"
                        >
                            <Sparkles size={16} />
                        </button>
                        <NewCourseMenu
                            open={mobileMenuOpen} align="mobile"
                            onPickSmart={() => { setMobileMenuOpen(false); onOpenChatModal(); }}
                            onPickSource={() => { setMobileMenuOpen(false); onOpenSourceCourseModal(); }}
                            onPickManual={() => { setMobileMenuOpen(false); onOpenCourseCreateModal(); }}
                        />
                    </div>
                </div>
            </header>
        </>
    );
}

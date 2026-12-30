const { CheckCircle, User, Zap, RefreshCw, Lock, Trash2 } = window.Icons;

const FALLBACK_DEFAULT_MODELS = {
    content_model: 'gemini-flash-lite-latest',
    coach_model: 'gemini-flash-lite-latest',
    knowledge_model: 'gemini-flash-lite-latest',
    image_model: 'gemini-flash-lite-latest',
    auto_generate_covers: false,
};

const FALLBACK_AVAILABLE_MODELS = {
    text: [
        { id: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite Latest', description: 'سریع و پیش‌فرض سیستم' },
        { id: 'gpt-4o-mini', label: 'GPT-4o Mini', description: 'سریع، دقیق و اقتصادی' },
        { id: 'gpt-4o', label: 'GPT-4o', description: 'قدرتمند و متعادل' },
        { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini', description: 'نسل جدید، سریع با دقت بالا' },
        { id: 'gpt-4.1', label: 'GPT-4.1', description: 'بسیار دقیق برای مباحث تخصصی' },
        { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', description: 'سریع و روان در زبان فارسی' },
        { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', description: 'استدلال عمیق و تحلیل پیچیده' },
        { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', description: 'کیفیت نوشتاری بسیار بالا' },
        { id: 'deepseek-chat', label: 'DeepSeek Chat', description: 'اقتصادی با عملکرد مناسب' },
    ],
    image: [
        { id: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite Latest', description: 'پیش‌فرض سیستم' },
        { id: 'dall-e-3', label: 'DALL-E 3', description: 'تولید تصویر باکیفیت' },
        { id: 'gpt-image-1', label: 'GPT Image 1', description: 'نسل جدید OpenAI' },
        { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image', description: 'سریع گوگل' },
        { id: 'imagen-3.0-generate-002', label: 'Imagen 3', description: 'کیفیت بصری بالا' },
    ],
};

function EyeIcon({ open }) {
    if (open) {
        return (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        );
    }
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function SettingsView({ settings, setSettings, settingsMeta, onSave, saved, saving, currentUser, onLogout, showToast }) {
    const isAmir = (currentUser || '').trim() === 'amir';
    const [activeTab, setActiveTab] = React.useState('profile');
    const [showMainKey, setShowMainKey] = React.useState(false);
    const [showImageKey, setShowImageKey] = React.useState(false);
    const [customMode, setCustomMode] = React.useState({});
    const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
    const avatarInputRef = React.useRef(null);

    React.useEffect(() => {
        if (!isAmir && activeTab === 'ai') {
            setActiveTab('profile');
        }
    }, [isAmir, activeTab]);

    const defaults = (settingsMeta && settingsMeta.defaults) || FALLBACK_DEFAULT_MODELS;
    const availableModels = (settingsMeta && settingsMeta.available_models) || FALLBACK_AVAILABLE_MODELS;
    const textModels = availableModels.text || FALLBACK_AVAILABLE_MODELS.text;
    const imageModels = availableModels.image || FALLBACK_AVAILABLE_MODELS.image;

    const hasEnvKey = Boolean(settingsMeta && settingsMeta.has_env_api_key);
    const savedSource = (settingsMeta && settingsMeta.active_api_key_source) || (hasEnvKey ? 'env' : 'none');
    const draftMainKey = (settings.google_api_key || '').trim();
    const effectiveSource = draftMainKey ? 'user' : (hasEnvKey ? 'env' : 'none');

    const handleResetModels = () => {
        setCustomMode({});
        setSettings(s => ({
            ...s,
            content_model: defaults.content_model,
            coach_model: defaults.coach_model,
            knowledge_model: defaults.knowledge_model,
            image_model: defaults.image_model,
        }));
    };

    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploadingAvatar(true);
        try {
            const res = await api.uploadAvatar(file);
            if (res?.avatar_url) {
                setSettings(s => ({ ...s, avatar_url: res.avatar_url }));
                if (showToast) showToast('تصویر پروفایل با موفقیت به‌روزرسانی شد.');
            }
        } catch (err) {
            console.error(err);
            if (showToast) showToast(err?.response?.data?.detail || 'خطا در آپلود تصویر پروفایل', 'error');
        } finally {
            setUploadingAvatar(false);
            if (avatarInputRef.current) avatarInputRef.current.value = '';
        }
    };

    const handleRemoveAvatar = async () => {
        setUploadingAvatar(true);
        try {
            await api.deleteAvatar();
            setSettings(s => ({ ...s, avatar_url: '' }));
            if (showToast) showToast('تصویر پروفایل حذف شد.');
        } catch (err) {
            console.error(err);
            if (showToast) showToast('خطا در حذف تصویر پروفایل', 'error');
        } finally {
            setUploadingAvatar(false);
        }
    };

    const inputBase = "w-full bg-white/[0.035] hover:bg-white/[0.055] focus:bg-white/[0.06] border border-white/[0.07] focus:border-primary/50 rounded-2xl px-4 py-2.5 text-[13.5px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-slate-500";

    const renderTextInput = (key, label, type = 'text', placeholder = '', hint = '') => (
        <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-slate-200">{label}</label>
            <input
                type={type}
                value={settings[key] || ''}
                placeholder={placeholder}
                onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                className={inputBase}
                dir="rtl"
            />
            {hint && <p className="text-[11px] text-slate-500 leading-relaxed">{hint}</p>}
        </div>
    );

    const renderTextarea = (key, label, placeholder = '', hint = '', rows = 3) => (
        <div className="space-y-1.5">
            <label className="block text-[12.5px] font-semibold text-slate-200">{label}</label>
            <textarea
                value={settings[key] || ''}
                placeholder={placeholder}
                rows={rows}
                onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                className={`${inputBase} resize-none leading-relaxed`}
                dir="rtl"
            />
            {hint && <p className="text-[11px] text-slate-500 leading-relaxed">{hint}</p>}
        </div>
    );

    const renderApiKeyField = (key, label, placeholder, isVisible, setIsVisible) => {
        const currentVal = settings[key] || '';
        return (
            <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                    <label className="block text-[12.5px] font-semibold text-slate-200">{label}</label>
                    {currentVal.trim() && (
                        <button
                            type="button"
                            onClick={() => setSettings(s => ({ ...s, [key]: '' }))}
                            className="text-[11px] font-medium text-rose-400 hover:text-rose-300 transition-colors"
                        >
                            حذف کلید
                        </button>
                    )}
                </div>
                <div className="relative flex items-center">
                    <input
                        type={isVisible ? 'text' : 'password'}
                        value={currentVal}
                        placeholder={placeholder}
                        autoComplete="off"
                        spellCheck="false"
                        onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                        className="w-full bg-white/[0.035] hover:bg-white/[0.055] focus:bg-white/[0.06] border border-white/[0.07] focus:border-primary/50 rounded-xl pl-4 pr-11 py-2.5 text-[12.5px] font-mono text-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-slate-500"
                        dir="ltr"
                    />
                    <button
                        type="button"
                        onClick={() => setIsVisible(v => !v)}
                        title={isVisible ? 'مخفی کردن' : 'نمایش'}
                        className="absolute right-2.5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <EyeIcon open={isVisible} />
                    </button>
                </div>
            </div>
        );
    };

    const renderModelSelector = (key, label, optionsList, defaultValue) => {
        const currentValue = (settings[key] || defaultValue || '').trim();
        const isInPresets = optionsList.some(m => m.id === currentValue);
        const isCustom = Boolean(customMode[key]) || (currentValue !== '' && !isInPresets);
        const selectValue = isCustom ? '__custom__' : (currentValue || defaultValue);

        return (
            <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-slate-200 block">{label}</label>
                <select
                    value={selectValue}
                    onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                            setCustomMode(prev => ({ ...prev, [key]: true }));
                        } else {
                            setCustomMode(prev => ({ ...prev, [key]: false }));
                            setSettings(s => ({ ...s, [key]: val }));
                        }
                    }}
                    className="w-full bg-white/[0.035] hover:bg-white/[0.06] border border-white/[0.07] focus:border-primary/50 rounded-xl px-3.5 py-2.5 text-[12.5px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                    dir="rtl"
                >
                    {optionsList.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#1a1825] text-slate-100">
                            {m.label} — {m.description}
                        </option>
                    ))}
                    <option value="__custom__" className="bg-[#1a1825] text-purple-300">
                        سایر (نام مدل دلخواه)
                    </option>
                </select>
                {isCustom && (
                    <input
                        type="text"
                        value={settings[key] || ''}
                        placeholder={defaultValue}
                        spellCheck="false"
                        onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                        className="w-full bg-black/25 border border-primary/40 focus:border-primary rounded-xl px-3.5 py-2 text-[12.5px] font-mono text-slate-100 text-left focus:outline-none placeholder:text-slate-500"
                        dir="ltr"
                    />
                )}
            </div>
        );
    };

    const statusConfig = {
        user: { dot: 'bg-emerald-400', text: 'text-emerald-300', label: 'کلید اختصاصی شما فعال است' },
        env:  { dot: 'bg-indigo-400',  text: 'text-indigo-300',  label: 'کلید پیش‌فرض سرور (.env) فعال است' },
        none: { dot: 'bg-amber-400',   text: 'text-amber-300',   label: 'کلید API تنظیم نشده است' },
    }[effectiveSource];

    const avatarInitials = ((settings.name || currentUser || 'ک').trim().slice(0, 1) || 'ک').toUpperCase();

    return (
        <div className="max-w-5xl mx-auto pb-10" dir="rtl">
            <div className="bg-dark-lighter/80 backdrop-blur-2xl border border-white/[0.06] rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col md:flex-row min-h-[580px]">
                {/* Tabs Sidebar — Profile first, then AI */}
                <div className="md:w-56 bg-black/20 border-b md:border-b-0 md:border-l border-white/[0.06] p-5 flex flex-col gap-2 shrink-0">
                    <h2 className="text-[11px] font-bold mb-2 mt-1 text-slate-400 px-3 tracking-wide">تنظیمات</h2>

                    <div className="flex md:flex-col gap-1.5">
                        <button
                            type="button"
                            onClick={() => setActiveTab('profile')}
                            className={`flex-1 md:flex-none flex items-center justify-center md:justify-start gap-2.5 px-4 py-2.5 rounded-2xl transition-all duration-200 text-[13px] font-bold ${
                                activeTab === 'profile'
                                    ? 'bg-primary/20 text-purple-200'
                                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                            }`}
                        >
                            <User size={16} className={activeTab === 'profile' ? 'text-primary' : 'opacity-70'} />
                            <span>پروفایل من</span>
                        </button>

                        <div className="relative group/lock flex-1 md:flex-none">
                            <button
                                type="button"
                                onClick={() => isAmir && setActiveTab('ai')}
                                aria-disabled={!isAmir || undefined}
                                title={!isAmir ? 'تنظیمات مدل‌ها و هوش مصنوعی فعلاً در دسترس نیست.' : 'هوش مصنوعی و مدل‌ها'}
                                className={`w-full flex items-center justify-center md:justify-between gap-2 px-4 py-2.5 rounded-2xl transition-all duration-200 text-[13px] font-bold ${
                                    !isAmir
                                        ? 'text-slate-500 opacity-55 cursor-not-allowed'
                                        : activeTab === 'ai'
                                            ? 'bg-primary/20 text-purple-200'
                                            : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Zap size={16} className={!isAmir ? 'opacity-50' : activeTab === 'ai' ? 'text-primary' : 'opacity-70'} />
                                    <span>هوش مصنوعی</span>
                                </span>
                                {!isAmir && <Lock size={13} className="text-amber-400/90 shrink-0" />}
                            </button>
                        </div>
                    </div>

                    {onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="mt-auto hidden md:flex items-center gap-2.5 px-4 py-2.5 rounded-2xl transition-all duration-200 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
                        >
                            <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1" />
                            </svg>
                            <span>خروج از حساب</span>
                        </button>
                    )}
                </div>

                {/* Content Area */}
                <div className="flex-1 p-6 md:p-8 flex flex-col">
                    <form onSubmit={onSave} className="flex-1 flex flex-col h-full">
                        <div className="flex-1 space-y-6 max-w-3xl">
                            {/* ── TAB 1: USER PROFILE (Top & Default) ── */}
                            {activeTab === 'profile' && (
                                <div className="space-y-6">
                                    {/* Avatar & Account Header */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.06]">
                                        <div className="flex items-center gap-4">
                                            <div className="relative group shrink-0">
                                                <input
                                                    ref={avatarInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleAvatarChange}
                                                    className="hidden"
                                                />
                                                {settings.avatar_url ? (
                                                    <img
                                                        src={settings.avatar_url}
                                                        alt={settings.name || currentUser}
                                                        className="w-16 h-16 rounded-2xl object-cover ring-2 ring-primary/35"
                                                    />
                                                ) : (
                                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/25 to-indigo-500/20 ring-1 ring-primary/30 flex items-center justify-center text-2xl font-extrabold text-purple-200">
                                                        {avatarInitials}
                                                    </div>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => avatarInputRef.current?.click()}
                                                    disabled={uploadingAvatar}
                                                    title="تغییر تصویر پروفایل"
                                                    className="absolute inset-0 rounded-2xl bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[11px] font-bold text-white"
                                                >
                                                    {uploadingAvatar ? '...' : 'تغییر'}
                                                </button>
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-extrabold text-white">{settings.name || currentUser}</h3>
                                                <p className="text-xs text-slate-400 mt-0.5">نام کاربری: <span className="text-primary font-bold" dir="ltr">@{currentUser}</span></p>
                                            </div>
                                        </div>
                                        {onLogout && (
                                            <button
                                                type="button"
                                                onClick={onLogout}
                                                className="md:hidden shrink-0 flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 px-4 py-2 rounded-xl text-xs font-bold"
                                            >
                                                خروج از حساب
                                            </button>
                                        )}
                                    </div>

                                    {/* Basic Info + Organization */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        {renderTextInput('name', 'نام و نام خانوادگی', 'text', 'مثال: علی رضایی')}
                                        {renderTextInput('age', 'سن', 'number', 'مثال: ۲۵')}
                                        {renderTextInput('education', 'شغل یا رشته تحصیلی', 'text', 'مثال: مهندس نرم‌افزار')}
                                        <div className="space-y-1.5">
                                            <label className="block text-[12.5px] font-semibold text-slate-200 flex items-center justify-between gap-2">
                                                <span>شناسه سازمان / مدرس</span>
                                                {settings.organization_name && (
                                                    <span className="text-[10.5px] font-medium text-emerald-400">
                                                        متصل به: {settings.organization_name}
                                                    </span>
                                                )}
                                            </label>
                                            <input
                                                type="text"
                                                value={settings.admin_username || ''}
                                                placeholder="نام کاربری ادمین سازمان (اختیاری)"
                                                onChange={(e) => setSettings(s => ({ ...s, admin_username: e.target.value, organization_name: '' }))}
                                                className={inputBase}
                                                dir="ltr"
                                            />
                                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                                برای اتصال به پنل سازمان، شناسه (نام کاربری ادمین) را وارد کنید یا برای حالت مستقل خالی بگذارید.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Guided Personalization Fields */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {renderTextarea(
                                            'background_experience',
                                            'تجربیات و مهارت‌ها',
                                            'مثال: ۳ سال تجربه در فروش سازمانی، تسلط به اکسل و CRM، آشنا با تحلیل داده...',
                                            'تجربیات قبلی، مهارت‌های کنونی و ابزارهایی که با آن‌ها کار می‌کنید را بنویسید.',
                                            3
                                        )}
                                        {renderTextarea(
                                            'interests',
                                            'علاقه‌مندی‌ها',
                                            'مثال: هوش مصنوعی کاربردی، مذاکره حرفه‌ای، روانشناسی یادگیری، طراحی محصول...',
                                            'موضوعات و مطالبی که به یادگیری یا دانستن درباره آن‌ها علاقه دارید را بنویسید.',
                                            3
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {renderTextarea(
                                            'primary_goals',
                                            'اهداف اصلی یادگیری',
                                            'مثال: ارتقای شغلی، افزایش سرعت در گزارش‌گیری، تسلط بر هوش مصنوعی...',
                                            'نتیجه‌ای که می‌خواهید از یادگیری در بلو لرن بگیرید چیست؟',
                                            2
                                        )}
                                        {renderTextarea(
                                            'additional_info',
                                            'نکات تکمیلی برای مربی بلو',
                                            'مثال: مثال‌های عملی و پروژه‌محور را بیشتر دوست دارم، زمان روزانه‌ام ۲۰ دقیقه است...',
                                            'سبک یادگیری دلخواه یا هر نکته دیگری که به شخصی‌سازی بهتر کمک می‌کند.',
                                            2
                                        )}
                                    </div>

                                    {/* Department Picker — Moved to the very bottom */}
                                    <div className="pt-4 border-t border-white/[0.06]">
                                        <DepartmentPicker
                                            value={settings.department || ''}
                                            onChange={(val) => setSettings(s => ({ ...s, department: val }))}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* ── TAB 2: MINIMAL AI SETTINGS ── */}
                            {activeTab === 'ai' && isAmir && (
                                <div className="space-y-6">
                                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
                                        <div>
                                            <h3 className="text-lg font-extrabold text-white">تنظیمات هوش مصنوعی</h3>
                                            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                                                <span className={`w-2 h-2 rounded-full ${statusConfig.dot}`} />
                                                <span className={statusConfig.text}>{statusConfig.label}</span>
                                                {effectiveSource !== savedSource && <span className="text-amber-300">(ذخیره نشده)</span>}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleResetModels}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-semibold text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
                                        >
                                            <RefreshCw size={12} />
                                            <span>بازگشت به پیش‌فرض</span>
                                        </button>
                                    </div>

                                    {/* Compact API Keys Row (no extra nested boxes) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-5 border-b border-white/[0.05]">
                                        {renderApiKeyField('google_api_key', 'کلید AvalAI API (اختیاری)', 'aa-xxxxxxxx...', showMainKey, setShowMainKey)}
                                        {renderApiKeyField('image_api_key', 'کلید تولید تصویر (اختیاری)', 'aa-xxxxxxxx...', showImageKey, setShowImageKey)}
                                    </div>

                                    {/* Clean 2x2 Model Selectors Grid (no heavy borders around each) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">
                                        {renderModelSelector('content_model', 'تولید محتوای دوره', textModels, defaults.content_model)}
                                        {renderModelSelector('coach_model', 'مربی هوشمند', textModels, defaults.coach_model)}
                                        {renderModelSelector('knowledge_model', 'پایگاه دانش و تحلیل شناختی', textModels, defaults.knowledge_model)}
                                        {renderModelSelector('image_model', 'تولید تصویر کاور', imageModels, defaults.image_model)}
                                    </div>

                                    {/* Minimal Inline Toggle */}
                                    <label htmlFor="auto_generate_covers" className="flex items-center gap-3 pt-3 border-t border-white/[0.05] cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            id="auto_generate_covers"
                                            checked={Boolean(settings.auto_generate_covers)}
                                            onChange={(e) => setSettings(s => ({ ...s, auto_generate_covers: e.target.checked }))}
                                            className="w-4 h-4 rounded border-white/20 bg-white/5 text-primary focus:ring-primary cursor-pointer"
                                        />
                                        <span className="text-[12.5px] font-semibold text-slate-200">
                                            تولید خودکار تصویر کاور هنگام ساخت هر جلسه
                                        </span>
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Save Footer */}
                        <div className="mt-8 pt-4 border-t border-white/[0.06] flex items-center justify-end gap-3">
                            {saved && (
                                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                                    <CheckCircle size={15} /> ذخیره شد
                                </span>
                            )}
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-6 py-2.5 rounded-2xl bg-primary hover:bg-primary/90 text-white text-sm font-bold shadow-[0_6px_20px_rgba(168,85,247,0.3)] transition-all disabled:opacity-50"
                            >
                                {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

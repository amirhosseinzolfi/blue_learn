const { CheckCircle, User, Zap, RefreshCw } = window.Icons;

const FALLBACK_DEFAULT_MODELS = {
    content_model: 'gpt-4o-mini',
    coach_model: 'gpt-4o-mini',
    knowledge_model: 'gpt-4o-mini',
    image_model: 'dall-e-3',
    auto_generate_covers: false,
};

const FALLBACK_AVAILABLE_MODELS = {
    text: [
        { id: 'gpt-4o-mini', label: 'GPT-4o Mini', description: 'سریع، دقیق و اقتصادی (پیشنهادی)' },
        { id: 'gpt-4o', label: 'GPT-4o', description: 'قدرتمند و متعادل برای تولید محتوای عمیق' },
        { id: 'gpt-4.1-mini', label: 'GPT-4.1 Mini', description: 'نسل جدید، سریع با دقت بالا' },
        { id: 'gpt-4.1', label: 'GPT-4.1', description: 'بسیار دقیق برای مباحث تخصصی و کدنویسی' },
        { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', description: 'سریع و بسیار روان در زبان فارسی' },
        { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', description: 'استدلال عمیق و تحلیل پیچیده' },
        { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', description: 'کیفیت نوشتاری و آموزشی بسیار بالا' },
        { id: 'deepseek-chat', label: 'DeepSeek Chat', description: 'بسیار اقتصادی با عملکرد مناسب' },
    ],
    image: [
        { id: 'dall-e-3', label: 'DALL-E 3', description: 'تولید تصویر باکیفیت (پیش‌فرض)' },
        { id: 'gpt-image-1', label: 'GPT Image 1', description: 'نسل جدید تولید تصویر OpenAI' },
        { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image', description: 'تولید تصویر سریع گوگل' },
        { id: 'imagen-3.0-generate-002', label: 'Imagen 3', description: 'کیفیت بصری بالا از گوگل' },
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

function SettingsView({ settings, setSettings, settingsMeta, onSave, saved, saving, currentUser, onLogout }) {
    const [activeTab, setActiveTab] = React.useState('ai');
    const [showMainKey, setShowMainKey] = React.useState(false);
    const [showImageKey, setShowImageKey] = React.useState(false);
    const [customMode, setCustomMode] = React.useState({});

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

    const renderTextInput = (key, label, type = 'text', placeholder = '', hint = '') => (
        <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-slate-200">{label}</label>
            <input
                type={type}
                value={settings[key] || ''}
                placeholder={placeholder}
                onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                className="w-full bg-dark-lightest/60 hover:bg-dark-lightest/80 border border-white/10 focus:bg-dark-lightest focus:border-primary/60 rounded-2xl px-4 py-3 text-[14px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all placeholder:text-slate-500"
                dir="rtl"
            />
            {hint && <p className="text-[12px] text-slate-400 leading-relaxed">{hint}</p>}
        </div>
    );

    const renderTextarea = (key, label, placeholder = '', hint = '') => (
        <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-slate-200">{label}</label>
            <textarea
                value={settings[key] || ''}
                placeholder={placeholder}
                rows="3"
                onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                className="w-full bg-dark-lightest/60 hover:bg-dark-lightest/80 border border-white/10 focus:bg-dark-lightest focus:border-primary/60 rounded-2xl px-4 py-3 text-[14px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all resize-none placeholder:text-slate-500 leading-relaxed"
                dir="rtl"
            />
            {hint && <p className="text-[12px] text-slate-400 leading-relaxed">{hint}</p>}
        </div>
    );

    const renderApiKeyField = (key, label, placeholder, hint, isVisible, setIsVisible) => {
        const currentVal = settings[key] || '';
        return (
            <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <label className="block text-[13px] font-semibold text-slate-200">{label}</label>
                    {currentVal.trim() && (
                        <button
                            type="button"
                            onClick={() => setSettings(s => ({ ...s, [key]: '' }))}
                            className="text-[11px] font-medium text-rose-400 hover:text-rose-300 transition-colors"
                        >
                            حذف کلید شخصی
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
                        className="w-full bg-dark-lightest/70 hover:bg-dark-lightest/90 border border-white/10 focus:bg-dark-lightest focus:border-primary/60 rounded-2xl pl-4 pr-12 py-3 text-[13px] font-mono text-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all placeholder:text-slate-500"
                        dir="ltr"
                    />
                    <button
                        type="button"
                        onClick={() => setIsVisible(v => !v)}
                        title={isVisible ? 'مخفی کردن کلید' : 'نمایش کلید'}
                        className="absolute right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <EyeIcon open={isVisible} />
                    </button>
                </div>
                <p className="text-[12px] text-slate-400 leading-relaxed">{hint}</p>
            </div>
        );
    };

    const renderModelSelector = (key, label, hint, optionsList, defaultValue) => {
        const currentValue = (settings[key] || defaultValue || '').trim();
        const isInPresets = optionsList.some(m => m.id === currentValue);
        const isCustom = Boolean(customMode[key]) || (currentValue !== '' && !isInPresets);
        const selectValue = isCustom ? '__custom__' : (currentValue || defaultValue);

        return (
            <div className="p-4 rounded-2xl bg-dark-lightest/35 border border-white/[0.06] hover:border-white/10 transition-colors space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[13px] font-bold text-slate-100">{label}</label>
                    <span className="text-[11px] text-slate-400 bg-white/[0.04] border border-white/[0.06] px-2.5 py-0.5 rounded-lg">
                        پیش‌فرض: <span className="font-mono text-primary/90" dir="ltr">{defaultValue}</span>
                    </span>
                </div>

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
                    className="w-full bg-[#1d1a2b] hover:bg-[#231f33] border border-white/10 focus:border-primary/60 rounded-xl px-4 py-2.5 text-[13px] text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/25 transition-all cursor-pointer"
                    dir="rtl"
                >
                    {optionsList.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#1a1825] text-slate-100">
                            {m.label} — {m.description}
                        </option>
                    ))}
                    <option value="__custom__" className="bg-[#1a1825] text-purple-300">
                        سایر (وارد کردن نام مدل دلخواه)
                    </option>
                </select>

                {isCustom && (
                    <input
                        type="text"
                        value={settings[key] || ''}
                        placeholder={defaultValue}
                        spellCheck="false"
                        onChange={(e) => setSettings(s => ({ ...s, [key]: e.target.value }))}
                        className="w-full bg-[#151320] border border-primary/40 focus:border-primary rounded-xl px-4 py-2.5 text-[13px] font-mono text-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-primary/25 placeholder:text-slate-500"
                        dir="ltr"
                    />
                )}

                <p className="text-[12px] text-slate-400 leading-relaxed">{hint}</p>
            </div>
        );
    };

    const statusConfig = {
        user: {
            box: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200',
            dot: 'bg-emerald-400',
            title: 'کلید اختصاصی حساب شما فعال است',
            desc: 'تمام درخواست‌های هوش مصنوعی این حساب با کلید شخصی ذخیره‌شده در دیتابیس ارسال می‌شوند.',
        },
        env: {
            box: 'bg-indigo-500/10 border-indigo-400/25 text-indigo-200',
            dot: 'bg-indigo-400',
            title: 'کلید پیش‌فرض سرور (.env) فعال است',
            desc: 'کلید شخصی برای حساب شما ثبت نشده است؛ سیستم به‌صورت خودکار از کلید تعریف‌شده در فایل .env سرور استفاده می‌کند.',
        },
        none: {
            box: 'bg-amber-500/10 border-amber-500/25 text-amber-200',
            dot: 'bg-amber-400',
            title: 'کلید API تنظیم نشده است',
            desc: 'نه کلید شخصی وارد شده و نه کلید پیش‌فرضی در فایل .env سرور یافت شد. برای استفاده از هوش مصنوعی، کلید AvalAI خود را وارد کنید.',
        },
    }[effectiveSource];

    return (
        <div className="max-w-5xl mx-auto pb-10" dir="rtl">
            <div className="bg-dark-lighter/80 backdrop-blur-2xl border border-white/[0.06] rounded-[2rem] shadow-[0_8px_32px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col md:flex-row min-h-[580px]">
                {/* Tabs Sidebar */}
                <div className="md:w-56 bg-black/20 border-b md:border-b-0 md:border-l border-white/[0.06] p-5 flex flex-col gap-2 shrink-0">
                    <h2 className="text-[11px] font-bold mb-3 mt-1 text-slate-400 px-3 tracking-wide">تنظیمات پلتفرم</h2>

                    <div className="flex md:flex-col gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab('ai')}
                            className={`flex-1 md:flex-none flex items-center justify-center md:justify-start gap-3 px-4 py-3 rounded-2xl transition-all duration-200 text-[13px] font-bold ${
                                activeTab === 'ai'
                                    ? 'bg-primary/20 text-purple-200 border border-primary/30'
                                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                            }`}
                        >
                            <Zap size={16} className={activeTab === 'ai' ? 'text-primary' : 'opacity-70'} />
                            <span>هوش مصنوعی و مدل‌ها</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('profile')}
                            className={`flex-1 md:flex-none flex items-center justify-center md:justify-start gap-3 px-4 py-3 rounded-2xl transition-all duration-200 text-[13px] font-bold ${
                                activeTab === 'profile'
                                    ? 'bg-primary/20 text-purple-200 border border-primary/30'
                                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                            }`}
                        >
                            <User size={16} className={activeTab === 'profile' ? 'text-primary' : 'opacity-70'} />
                            <span>پروفایل من</span>
                        </button>
                    </div>

                    {onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="mt-auto hidden md:flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200 text-[13px] font-semibold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 border border-transparent hover:border-rose-500/20"
                        >
                            <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1" />
                            </svg>
                            <span>خروج از حساب</span>
                        </button>
                    )}
                </div>

                {/* Content Area */}
                <div className="flex-1 p-6 md:p-9 flex flex-col">
                    <form onSubmit={onSave} className="flex-1 flex flex-col h-full">
                        <div className="flex-1 space-y-7 max-w-3xl">
                            {activeTab === 'ai' && (
                                <div className="space-y-6">
                                    <div className="border-b border-white/[0.06] pb-5">
                                        <h3 className="text-xl font-bold text-white mb-1.5">تنظیمات هوش مصنوعی و انتخاب مدل‌ها</h3>
                                        <p className="text-[13px] text-slate-300 leading-relaxed">
                                            کلید API و مدل‌های انتخابی به‌صورت اختصاصی برای حساب کاربری <span className="text-primary font-bold">{currentUser}</span> در دیتابیس ذخیره می‌شوند.
                                        </p>
                                    </div>

                                    {/* Active API key source status */}
                                    <div className={`p-4 rounded-2xl border flex items-start gap-3 ${statusConfig.box}`}>
                                        <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${statusConfig.dot}`} />
                                        <div className="space-y-1">
                                            <div className="text-[13px] font-bold flex flex-wrap items-center gap-2">
                                                <span>{statusConfig.title}</span>
                                                {effectiveSource !== savedSource && (
                                                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white/10 text-white">
                                                        ذخیره نشده
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[12px] opacity-90 leading-relaxed">{statusConfig.desc}</p>
                                        </div>
                                    </div>

                                    {/* API Keys Section */}
                                    <div className="p-5 rounded-2xl bg-black/15 border border-white/[0.06] space-y-5">
                                        <div>
                                            <h4 className="text-[14px] font-bold text-white">کلیدهای دسترسی (API Key)</h4>
                                            <p className="text-[12px] text-slate-400 mt-1">
                                                اولویت اجرا: ابتدا کلید ثبت‌شده در این بخش بررسی می‌شود و در صورت خالی بودن، از کلید پیش‌فرض فایل .env سرور استفاده خواهد شد.
                                            </p>
                                        </div>

                                        {renderApiKeyField(
                                            'google_api_key',
                                            'کلید اختصاصی AvalAI API (اختیاری)',
                                            'aa-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
                                            'برای تمام بخش‌های متنی هوش مصنوعی استفاده می‌شود. اگر خالی باشد، به‌طور خودکار از AVALAI_API_KEY در فایل .env استفاده می‌شود.',
                                            showMainKey,
                                            setShowMainKey
                                        )}

                                        {renderApiKeyField(
                                            'image_api_key',
                                            'کلید اختصاصی تولید تصویر (اختیاری)',
                                            'aa-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
                                            'اگر خالی باشد، ابتدا از کلید AvalAI بالا و در صورت خالی بودن از کلید .env سرور استفاده می‌شود.',
                                            showImageKey,
                                            setShowImageKey
                                        )}
                                    </div>

                                    {/* Models Section */}
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <h4 className="text-[14px] font-bold text-white">انتخاب مدل‌های هوش مصنوعی</h4>
                                                <p className="text-[12px] text-slate-400 mt-0.5">
                                                    مدل مورد نظر خود را برای هر بخش انتخاب کنید یا نام مدل دلخواه را وارد نمایید.
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleResetModels}
                                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-[12px] font-semibold text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors"
                                            >
                                                <RefreshCw size={13} />
                                                <span>بازگشت به پیش‌فرض</span>
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {renderModelSelector(
                                                'content_model',
                                                'مدل تولید محتوای دوره',
                                                'برای نوشتن محتوای جلسات، سرفصل‌ها و بینش‌های یادگیری استفاده می‌شود.',
                                                textModels,
                                                defaults.content_model
                                            )}

                                            {renderModelSelector(
                                                'coach_model',
                                                'مدل مربی هوشمند',
                                                'برای چت با دستیار جلسه و مربی طراحی دوره استفاده می‌شود.',
                                                textModels,
                                                defaults.coach_model
                                            )}

                                            {renderModelSelector(
                                                'knowledge_model',
                                                'مدل پایگاه دانش و تحلیل شناختی',
                                                'برای به‌روزرسانی پروفایل شناختی و گراف دانش کاربر استفاده می‌شود.',
                                                textModels,
                                                defaults.knowledge_model
                                            )}

                                            {renderModelSelector(
                                                'image_model',
                                                'مدل تولید تصویر کاور',
                                                'برای ساخت تصویر کاور دوره‌ها و جلسات آموزشی استفاده می‌شود.',
                                                imageModels,
                                                defaults.image_model
                                            )}
                                        </div>
                                    </div>

                                    {/* Auto cover generation toggle */}
                                    <div className="flex items-start gap-4 p-4 rounded-2xl bg-dark-lightest/35 border border-white/[0.06]">
                                        <input
                                            type="checkbox"
                                            id="auto_generate_covers"
                                            checked={Boolean(settings.auto_generate_covers)}
                                            onChange={(e) => setSettings(s => ({ ...s, auto_generate_covers: e.target.checked }))}
                                            className="w-5 h-5 mt-0.5 rounded border-purple-400/40 bg-dark-lightest text-primary focus:ring-primary cursor-pointer"
                                        />
                                        <div>
                                            <label htmlFor="auto_generate_covers" className="block text-[13px] font-bold text-slate-100 mb-1 cursor-pointer select-none">
                                                تولید خودکار تصویر کاور برای جلسات
                                            </label>
                                            <p className="text-[12px] text-slate-400 leading-relaxed">
                                                با فعال‌سازی این گزینه، هنگام تولید محتوای هر جلسه توسط هوش مصنوعی، یک تصویر کاور اختصاصی نیز ساخته و درج می‌شود.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'profile' && (
                                <div className="space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.06] pb-5">
                                        <div>
                                            <h3 className="text-xl font-bold text-white mb-1.5">حساب کاربری و اطلاعات شخصی</h3>
                                            <p className="text-[13px] text-slate-300 leading-relaxed">
                                                نام کاربری فعال شما در سیستم: <span className="text-primary font-extrabold pr-1 select-all">{currentUser}</span>
                                            </p>
                                        </div>
                                        {onLogout && (
                                            <button
                                                type="button"
                                                onClick={onLogout}
                                                className="shrink-0 flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 hover:border-rose-500/40 text-rose-300 px-5 py-2.5 rounded-2xl text-[13px] font-bold transition-all active:scale-[0.98]"
                                            >
                                                <svg className="w-[16px] h-[16px]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1" />
                                                </svg>
                                                <span>خروج از حساب</span>
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {renderTextInput('name', 'نام کامل', 'text', 'مثال: علی رضایی')}
                                        {renderTextInput('age', 'سن', 'number', 'مثال: ۲۵')}
                                    </div>

                                    {renderTextInput('education', 'تحصیلات یا حوزه کاری', 'text', 'مثال: دانشجوی مهندسی کامپیوتر')}

<<<<<<< HEAD
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                        {renderTextarea('background_experience', 'تجربیات و مهارت‌ها', 'تخصص‌ها و علاقه‌مندی‌های خود را خلاصه بنویسید...')}
                                        {renderTextarea('additional_info', 'نکات تکمیلی برای هوش مصنوعی', 'سبک یادگیری مورد علاقه یا اهداف خاص خود را مشخص کنید...')}
=======
                                        {sectionDivider('کلیدهای دسترسی')}

                                        {inputField('google_api_key', 'کلید AvalAI API (اختیاری در صورت تنظیم در سرور)', 'password', 'aa-...', 'اگر خالی باشد از AVALAI_API_KEY در محیط سرور استفاده میشود.', 'ltr')}
                                        {inputField('image_api_key', 'کلید API اختصاصی تصویر (اختیاری)', 'password', 'اگر خالی باشد از کلید AvalAI بالا استفاده میشود...', '', 'ltr')}

                                        {sectionDivider('مدلهای متنی')}

                                        {inputField('content_model', 'مدل تولید محتوای دوره', 'text', 'gpt-4o-mini', 'برای نوشتن محتوای جلسات و سرفصلها استفاده میشود.', 'ltr')}
                                        {inputField('coach_model', 'مدل مربی هوشمند', 'text', 'gpt-4o-mini', 'برای دستیار جلسه و مربی طراحی دوره استفاده میشود.', 'ltr')}
                                        {inputField('knowledge_model', 'مدل پایگاه دانش', 'text', 'gpt-4o-mini', 'برای بهروزرسانی پروفایل شناختی و گراف دانش استفاده میشود.', 'ltr')}

                                        {sectionDivider('تولید تصویر')}

                                        {inputField('image_model', 'مدل تولید تصویر', 'text', 'dall-e-3', 'مدل تصویر AvalAI برای ساخت کاور جلسات و دورهها.', 'ltr')}

                                        <div className="group flex items-start gap-4 mt-2 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
                                            <input
                                                type="checkbox"
                                                id="auto_generate_covers"
                                                checked={settings.auto_generate_covers || false}
                                                onChange={(e) => setSettings(s => ({ ...s, auto_generate_covers: e.target.checked }))}
                                                className="w-5 h-5 mt-0.5 rounded border-purple-900/50 bg-dark-lightest text-primary focus:ring-primary focus:ring-offset-dark-lighter transition-all"
                                            />
                                            <div>
                                                <label htmlFor="auto_generate_covers" className="block text-[13px] font-bold text-slate-300 mb-1 cursor-pointer select-none">تولید خودکار تصویر کاور جلسات</label>
                                                <p className="text-[11px] text-slate-500 leading-relaxed">با فعالسازی، هنگام تألیف هر جلسه توسط هوش مصنوعی، یک کاور ۱۶:۹ اختصاصی نیز تولید و درج میشود.</p>
                                            </div>
                                        </div>
>>>>>>> 3b8093f3fdc3b733b0cde56689d16a9e9cf6f8f5
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Save Footer */}
                        <div className="pt-7 mt-8 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                            <button
                                type="submit"
                                disabled={Boolean(saving)}
                                className="flex items-center justify-center gap-2 bg-primary hover:brightness-110 disabled:opacity-60 text-white px-8 py-3 rounded-2xl text-[14px] font-bold transition-all shadow-[0_4px_16px_rgba(168,85,247,0.3)] hover:shadow-[0_8px_22px_rgba(168,85,247,0.45)] active:scale-[0.98]"
                            >
                                {saving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                            </button>

                            {saved && (
                                <span className="text-emerald-400 text-[13px] font-semibold flex items-center gap-2">
                                    <CheckCircle size={16} /> تغییرات با موفقیت در دیتابیس ذخیره شد
                                </span>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

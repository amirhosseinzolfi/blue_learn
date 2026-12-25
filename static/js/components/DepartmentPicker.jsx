// ─── KaranSa Department Card Selector (Registration & Profile) ─────────────
const KARANSA_DEPARTMENTS = [
    {
        id: 'فنی و R&D',
        title: 'فنی و R&D',
        subtitle: 'عارضه‌یابی، تمیزسازی دیتا، تحقیق و توسعه محصولات و پشتیبانی فنی',
        accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <rect x="9" y="9" width="6" height="6" />
                <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
            </svg>
        ),
    },
    {
        id: 'بازرگانی خارجی',
        title: 'بازرگانی خارجی',
        subtitle: 'مقایسه پرفورما و قیمت فروشندگان، مدیریت سفارش‌های وارداتی و انسجام داده‌ها',
        accent: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
        ),
    },
    {
        id: 'فروش و CRM',
        title: 'فروش و CRM',
        subtitle: 'مدیریت تماس‌های کال‌سنتر، تحلیل گزارش‌های فروش و پیگیری مشتریان',
        accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
        ),
    },
    {
        id: 'مالی و حسابداری',
        title: 'مالی و حسابداری',
        subtitle: 'مغایرت‌گیری، گزارش‌گیری در اکسل و امور مرتبط با نرم‌افزار سپیدار',
        accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <line x1="8" y1="6" x2="16" y2="6" />
                <line x1="8" y1="10" x2="8" y2="10.01" />
                <line x1="12" y1="10" x2="12" y2="10.01" />
                <line x1="16" y1="10" x2="16" y2="10.01" />
                <line x1="8" y1="14" x2="8" y2="14.01" />
                <line x1="12" y1="14" x2="12" y2="14.01" />
                <line x1="16" y1="14" x2="16" y2="14.01" />
                <line x1="8" y1="18" x2="16" y2="18" />
            </svg>
        ),
    },
    {
        id: 'منابع انسانی (HR)',
        title: 'منابع انسانی (HR)',
        subtitle: 'غربال رزومه، جذب و استخدام، قراردادها، حقوق و دستمزد و امور اداری',
        accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
    {
        id: 'طراحی گرافیک و محتوا',
        title: 'طراحی گرافیک و محتوا',
        subtitle: 'طراحی کاتالوگ محصولات، روتوش تصویر، ویدیوگرافی و تولید نریشن',
        accent: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19l7-7 3 3-7 7-3-3z" />
                <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                <path d="M2 2l7.586 7.586" />
                <circle cx="11" cy="11" r="2" />
            </svg>
        ),
    },
    {
        id: 'فناوری اطلاعات (IT)',
        title: 'فناوری اطلاعات (IT)',
        subtitle: 'مدیریت شبکه و سرورها، تیکتینگ و پشتیبانی فنی، وب‌سایت و گزارش‌های مدیریتی',
        accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
                <line x1="6" y1="6" x2="6.01" y2="6" />
                <line x1="6" y1="18" x2="6.01" y2="18" />
            </svg>
        ),
    },
    {
        id: 'مدیریت',
        title: 'مدیریت',
        subtitle: '',
        accent: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
        ),
    },
    {
        id: 'سیستم‌ها و روش‌ها',
        title: 'سیستم‌ها و روش‌ها',
        subtitle: 'بهینه‌سازی و مهندسی فرآیندها، مستندسازی، کنترل پروژه، طراحی جریان کار و بهبود بهره‌وری سازمانی',
        accent: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
        icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="6" height="6" rx="1" />
                <rect x="15" y="3" width="6" height="6" rx="1" />
                <rect x="9" y="15" width="6" height="6" rx="1" />
                <path d="M6 9v3a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9" />
                <line x1="12" y1="14" x2="12" y2="15" />
            </svg>
        ),
    },
];

function DepartmentPicker({ value = '', onChange, compact = false, required = false }) {
    const { CheckCircle } = window.Icons;

    return (
        <div className="space-y-2.5" dir="rtl">
            <div className="flex items-center justify-between pr-1">
                <label className="block text-[13px] font-semibold text-slate-300">
                    انتخاب دپارتمان
                    {required && <span className="text-rose-400 mr-1">*</span>}
                </label>
                {value && (
                    <span className="text-[11px] font-bold text-primary bg-primary/10 border border-primary/25 px-2.5 py-0.5 rounded-full">
                        {value}
                    </span>
                )}
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-2' : 'gap-2.5'}`}>
                {KARANSA_DEPARTMENTS.map((dept) => {
                    const isSelected = value === dept.id;
                    return (
                        <button
                            key={dept.id}
                            type="button"
                            onClick={() => onChange(dept.id)}
                            className={`text-right rounded-2xl border transition-all duration-200 flex items-start gap-3 group ${
                                compact ? 'p-3' : 'p-3.5'
                            } ${
                                isSelected
                                    ? 'bg-primary/15 border-primary/55 shadow-[0_0_20px_rgba(168,85,247,0.18)] ring-1 ring-primary/30'
                                    : 'bg-dark-lightest/30 hover:bg-dark-lightest/55 border-white/[0.05] hover:border-white/15'
                            }`}
                        >
                            <span
                                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                                    isSelected ? 'bg-primary/25 border-primary/50 text-purple-200' : dept.accent
                                }`}
                            >
                                {dept.icon}
                            </span>

                            <div className={`flex-1 min-w-0 ${dept.subtitle ? '' : 'self-center'}`}>
                                <div className="flex items-center justify-between gap-2">
                                    <span className={`text-[13px] font-bold leading-snug ${isSelected ? 'text-white' : 'text-slate-100'}`}>
                                        {dept.title}
                                    </span>
                                    {isSelected && (
                                        <CheckCircle size={15} className="text-primary shrink-0" />
                                    )}
                                </div>
                                {dept.subtitle && (
                                    <p className="text-[11px] text-slate-400 leading-relaxed mt-1 line-clamp-2">
                                        {dept.subtitle}
                                    </p>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

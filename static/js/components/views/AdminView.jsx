const { useState, useEffect, useMemo } = React;
const {
    Shield, Users, Trophy, BookOpen, UserPlus, Search,
    Sparkles, FileText, Edit2, Trash2, Copy, CheckCircle,
    Award, Flame, Clock, Bot, TrendingUp, ChevronRight,
    X, Loader2, Crown, Settings, RefreshCw, Layout, Globe, Lock,
    SlidersHorizontal, Building, BarChart, Star, Target
} = window.Icons;

const AdminChart = window.ReactApexChart;

const ADMIN_TIER_STYLES = {
    diamond:  'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    platinum: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    gold:     'bg-amber-500/15 text-amber-300 border-amber-400/30',
    silver:   'bg-sky-500/15 text-sky-300 border-sky-400/30',
    bronze:   'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
};

function adminInitials(name) {
    const clean = (name || '?').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
}

function AdminUserAvatar({ src, name, sizeClass = 'w-11 h-11', radiusClass = 'rounded-2xl', textClass = 'text-sm', ringClass = 'border border-primary/25' }) {
    const [imgError, setImgError] = useState(false);
    useEffect(() => { setImgError(false); }, [src]);
    if (src && !imgError) {
        return (
            <img
                src={src}
                alt={name || 'user'}
                onError={() => setImgError(true)}
                className={`${sizeClass} ${radiusClass} object-cover ${ringClass} shrink-0`}
            />
        );
    }
    return (
        <div className={`${sizeClass} ${radiusClass} bg-gradient-to-br from-primary/25 to-indigo-500/20 ${ringClass} flex items-center justify-center ${textClass} font-extrabold text-purple-200 shrink-0`}>
            {adminInitials(name)}
        </div>
    );
}

// ─── Dedicated Admin Sidebar ───────────────────────────────────────────────
function AdminSidebar({ activeTab, onNavigate, orgName, onLogout }) {
    const navItems = [
        { id: 'overview', icon: Layout, label: 'داشبورد' },
        { id: 'users', icon: Users, label: 'کاربران' },
        { id: 'leaderboard', icon: Trophy, label: 'رتبه‌بندی' },
        { id: 'courses', icon: BookOpen, label: 'دوره‌های اختصاصی' },
        { id: 'settings', icon: Settings, label: 'تنظیمات سازمان' },
    ];

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-[240px] shrink-0 h-screen sticky top-0 bg-dark-lighter/95 backdrop-blur-xl border-l border-white/[0.06] flex-col p-4 z-40">
                {/* Brand */}
                <div className="flex items-center gap-3 px-2 py-3 mb-6 border-b border-white/[0.05]">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(168,85,247,0.3)] shrink-0">
                        <Shield size={19} />
                    </div>
                    <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white truncate">{orgName || 'پنل مدیریت'}</div>
                        <div className="text-[11px] text-primary font-semibold">مدیریت کرانسا</div>
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 space-y-1">
                    {navItems.map(({ id, icon: Icon, label }) => {
                        const active = activeTab === id;
                        return (
                            <button
                                key={id}
                                onClick={() => onNavigate(id)}
                                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                                    active
                                        ? 'bg-primary/15 text-primary border border-primary/25'
                                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                                }`}
                            >
                                <Icon size={17} />
                                <span>{label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Logout */}
                <div className="pt-4 border-t border-white/[0.05]">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 transition-all"
                    >
                        <X size={16} />
                        <span>خروج از حساب</span>
                    </button>
                </div>
            </aside>

            {/* Mobile Header */}
            <header className="md:hidden sticky top-0 z-40 bg-dark-lighter/95 backdrop-blur-xl border-b border-white/[0.06] px-4 py-3 space-y-2.5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
                            <Shield size={16} />
                        </div>
                        <span className="text-sm font-extrabold text-white">{orgName || 'پنل مدیریت'}</span>
                    </div>
                    <button onClick={onLogout} className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-rose-400 bg-rose-500/10">
                        خروج
                    </button>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {navItems.map(({ id, icon: Icon, label }) => (
                        <button
                            key={id}
                            onClick={() => onNavigate(id)}
                            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                activeTab === id ? 'bg-primary/20 text-primary' : 'text-slate-400 bg-white/[0.03]'
                            }`}
                        >
                            <Icon size={13} />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>
            </header>
        </>
    );
}

// ─── Add / Attach User Modal ───────────────────────────────────────────────
function AddUserModal({ onClose, onSuccess, showToast }) {
    const [mode, setMode] = useState('create');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [age, setAge] = useState('');
    const [jobEducation, setJobEducation] = useState('');
    const [department, setDepartment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!username.trim()) { setError('نام کاربری الزامی است.'); return; }
        if (mode === 'create' && password.length < 4) { setError('رمز عبور باید حداقل ۴ کاراکتر باشد.'); return; }

        setSubmitting(true);
        try {
            await api.addAdminUser({
                mode,
                username: username.trim(),
                password: mode === 'create' ? password : null,
                full_name: fullName.trim(),
                age: age.trim(),
                job_education: jobEducation.trim(),
                department: department.trim(),
            });
            showToast(mode === 'create' ? 'کاربر جدید با موفقیت افزوده شد.' : 'کاربر با موفقیت متصل شد.');
            onSuccess();
            onClose();
        } catch (err) {
            setError(err?.response?.data?.detail || 'خطا در افزودن کاربر');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-3xl bg-dark-lighter border border-white/[0.08] p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between mb-5">
                    <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                        <UserPlus size={18} className="text-primary" />
                        <span>افزودن کاربر</span>
                    </h3>
                    <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5"><X size={18} /></button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-dark/60 p-1 rounded-2xl border border-white/[0.05] mb-5">
                    <button
                        type="button"
                        onClick={() => { setMode('create'); setError(''); }}
                        className={`py-2 rounded-xl text-xs font-bold transition-all ${mode === 'create' ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        ساخت حساب جدید
                    </button>
                    <button
                        type="button"
                        onClick={() => { setMode('attach'); setError(''); }}
                        className={`py-2 rounded-xl text-xs font-bold transition-all ${mode === 'attach' ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        اتصال کاربر موجود
                    </button>
                </div>

                {error && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">{error}</div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div className={mode === 'create' ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                        <div>
                            <label className="block text-xs text-slate-400 mb-1">نام کاربری</label>
                            <input
                                type="text" value={username} onChange={e => setUsername(e.target.value)} dir="ltr"
                                placeholder="username"
                                className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                            />
                        </div>
                        {mode === 'create' && (
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">رمز عبور</label>
                                <input
                                    type="password" value={password} onChange={e => setPassword(e.target.value)} dir="ltr"
                                    placeholder="حداقل ۴ کاراکتر"
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
                            </div>
                        )}
                    </div>

                    {mode === 'create' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">نام و نام خانوادگی</label>
                                <input
                                    type="text" value={fullName} onChange={e => setFullName(e.target.value)}
                                    placeholder="مثال: سارا محمدی"
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">دپارتمان / کلاس</label>
                                <input
                                    type="text" value={department} onChange={e => setDepartment(e.target.value)}
                                    list="admin-dept-options"
                                    placeholder="انتخاب یا تایپ دپارتمان..."
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
                                <datalist id="admin-dept-options">
                                    {(typeof KARANSA_DEPARTMENTS !== 'undefined' ? KARANSA_DEPARTMENTS : []).map(d => (
                                        <option key={d.id} value={d.id} />
                                    ))}
                                </datalist>
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">سمت / رشته تحصیلی</label>
                                <input
                                    type="text" value={jobEducation} onChange={e => setJobEducation(e.target.value)}
                                    placeholder="اختیاری"
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">سن</label>
                                <input
                                    type="text" value={age} onChange={e => setAge(e.target.value)}
                                    placeholder="اختیاری"
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
                            </div>
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 leading-relaxed bg-white/[0.02] border border-white/[0.05] rounded-xl p-3">
                            نام کاربری یکی از کاربران موجود در پلتفرم را وارد کنید تا به لیست کاربران شما متصل شود.
                        </p>
                    )}

                    <div className="flex justify-end gap-2 pt-3">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5">انصراف</button>
                        <button
                            type="submit" disabled={submitting}
                            className="px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white flex items-center gap-2 disabled:opacity-50"
                        >
                            {submitting && <Loader2 size={14} />}
                            <span>{mode === 'create' ? 'ساخت و افزودن' : 'اتصال کاربر'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ─── Assign Course Modal ───────────────────────────────────────────────────
function AssignCourseModal({ course, users, onClose, onAssigned, showToast }) {
    const alreadySet = useMemo(() => new Set(course.assigned_user_ids || []), [course]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    const unassignedUsers = users.filter(u => !alreadySet.has(u.user_id));

    const toggleUser = (uid) => {
        setSelectedIds(prev => prev.includes(uid) ? prev.filter(x => x !== uid) : [...prev, uid]);
    };

    const toggleAll = () => {
        if (selectedIds.length === unassignedUsers.length) setSelectedIds([]);
        else setSelectedIds(unassignedUsers.map(u => u.user_id));
    };

    const handleAssign = async () => {
        if (selectedIds.length === 0) return;
        setSubmitting(true);
        try {
            const res = await api.assignAdminCourse({ course_id: course.id, user_ids: selectedIds });
            showToast(`دوره «${course.title}» به ${res.assigned_count} کاربر تخصیص داده شد.`);
            onAssigned();
            onClose();
        } catch (err) {
            showToast(err?.response?.data?.detail || 'خطا در تخصیص دوره', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-md rounded-3xl bg-dark-lighter border border-white/[0.08] p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-extrabold text-white">تخصیص دوره اختصاصی</h3>
                        <p className="text-xs text-primary mt-0.5 truncate max-w-[280px]">{course.title}</p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5"><X size={18} /></button>
                </div>

                {users.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">ابتدا کاربری به سازمان خود اضافه کنید.</div>
                ) : (
                    <>
                        <div className="flex items-center justify-between mb-2.5">
                            <span className="text-xs text-slate-400">انتخاب کاربران ({selectedIds.length} انتخاب شده)</span>
                            {unassignedUsers.length > 0 && (
                                <button type="button" onClick={toggleAll} className="text-xs font-bold text-primary hover:underline">
                                    {selectedIds.length === unassignedUsers.length ? 'لغو انتخاب همه' : 'انتخاب همه'}
                                </button>
                            )}
                        </div>
                        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                            {users.map(u => {
                                const already = alreadySet.has(u.user_id);
                                const checked = selectedIds.includes(u.user_id);
                                return (
                                    <label
                                        key={u.user_id}
                                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition-all ${
                                            already ? 'bg-white/[0.02] border-white/[0.04] opacity-60 cursor-not-allowed' :
                                            checked ? 'bg-primary/15 border-primary/40 cursor-pointer' :
                                            'bg-dark/40 border-white/[0.05] hover:border-white/15 cursor-pointer'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <input
                                                type="checkbox" disabled={already} checked={already || checked}
                                                onChange={() => !already && toggleUser(u.user_id)}
                                                className="accent-purple-500 rounded"
                                            />
                                            <div className="min-w-0">
                                                <div className="font-bold text-white truncate">{u.full_name}</div>
                                                <div className="text-[10px] text-slate-400">@{u.username}{u.department ? ` · ${u.department}` : ''}</div>
                                            </div>
                                        </div>
                                        {already && <span className="text-[10px] text-emerald-400 font-bold shrink-0">تخصیص داده شده</span>}
                                    </label>
                                );
                            })}
                        </div>
                    </>
                )}

                <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-white/[0.05]">
                    <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white">بستن</button>
                    <button
                        onClick={handleAssign} disabled={submitting || selectedIds.length === 0}
                        className="px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white flex items-center gap-2 disabled:opacity-40"
                    >
                        {submitting && <Loader2 size={14} />}
                        <span>تخصیص دوره</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── User Deep-Dive Analytics View ─────────────────────────────────────────
function AdminUserDetail({ userId, adminCourses, onBack, onUserChanged, showToast }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [assigningCourseId, setAssigningCourseId] = useState('');
    const [assigning, setAssigning] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editForm, setEditForm] = useState({ full_name: '', department: '', job_education: '', password: '' });

    const loadDetail = async () => {
        setLoading(true);
        try {
            const res = await api.fetchAdminUserDetail(userId);
            setDetail(res);
            setEditForm({
                full_name: res.profile?.name || res.summary?.full_name || '',
                department: res.profile?.department || '',
                job_education: res.profile?.education_level || '',
                password: '',
            });
        } catch (err) {
            showToast('خطا در دریافت جزئیات کاربر', 'error');
            onBack();
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadDetail(); }, [userId]);

    const handleQuickAssign = async () => {
        if (!assigningCourseId) return;
        setAssigning(true);
        try {
            const res = await api.assignAdminCourse({ course_id: Number(assigningCourseId), user_ids: [userId] });
            if (res.assigned_count > 0) {
                showToast('دوره اختصاصی به این کاربر تخصیص داده شد.');
                loadDetail();
                onUserChanged();
            } else {
                showToast('این دوره قبلاً به این کاربر تخصیص داده شده است.', 'error');
            }
            setAssigningCourseId('');
        } catch (err) {
            showToast(err?.response?.data?.detail || 'خطا در تخصیص دوره', 'error');
        } finally {
            setAssigning(false);
        }
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        try {
            await api.updateAdminUser(userId, editForm);
            showToast('اطلاعات کاربر به‌روزرسانی شد.');
            setEditing(false);
            loadDetail();
            onUserChanged();
        } catch (err) {
            showToast(err?.response?.data?.detail || 'خطا در ویرایش کاربر', 'error');
        }
    };

    const handleRemove = async (permanent) => {
        const msg = permanent
            ? 'آیا از حذف کامل این حساب کاربری و تمام داده‌های آن اطمینان دارید؟'
            : 'آیا می‌خواهید این کاربر از سازمان شما جدا شود؟';
        if (!confirm(msg)) return;
        try {
            await api.removeAdminUser(userId, permanent);
            showToast(permanent ? 'کاربر حذف شد.' : 'اتصال کاربر قطع شد.');
            onUserChanged();
            onBack();
        } catch (err) {
            showToast('خطا در حذف کاربر', 'error');
        }
    };

    if (loading || !detail) {
        return (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 gap-3">
                <Loader2 size={26} className="text-primary" />
                <span className="text-xs">در حال بارگذاری پروفایل و تحلیل کاربر...</span>
            </div>
        );
    }

    const { summary, cohort_size, profile, cognitive_profile, knowledge_nodes, courses, activity_30d, recent_quizzes, exercise_stats } = detail;
    const m = summary.metrics;

    const chartOptions = {
        chart: { type: 'area', toolbar: { show: false }, background: 'transparent', fontFamily: 'Vazirmatn, sans-serif' },
        stroke: { curve: 'smooth', width: 2.5, colors: ['#a855f7'] },
        fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.35, opacityTo: 0.02, stops: [0, 100] } },
        dataLabels: { enabled: false },
        grid: { borderColor: 'rgba(255,255,255,0.05)', strokeDashArray: 4 },
        xaxis: {
            categories: activity_30d.map(d => d.date.slice(5)),
            labels: { style: { colors: '#64748b', fontSize: '10px' }, rotate: 0, hideOverlappingLabels: true },
            axisBorder: { show: false }, axisTicks: { show: false },
        },
        yaxis: { labels: { style: { colors: '#64748b', fontSize: '10px' } } },
        tooltip: { theme: 'dark', y: { formatter: v => `${v} دقیقه` } },
    };
    const chartSeries = [{ name: 'مطالعه روزانه', data: activity_30d.map(d => d.minutes) }];

    return (
        <div className="space-y-5 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] text-xs font-bold text-slate-300 hover:text-white transition-all"
                >
                    <ChevronRight size={15} />
                    <span>بازگشت به کاربران</span>
                </button>
                <div className="flex items-center gap-2">
                    <button onClick={() => setEditing(v => !v)} className="px-3 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] text-xs font-bold text-slate-300 hover:text-primary flex items-center gap-1.5">
                        <Edit2 size={13} /><span>ویرایش</span>
                    </button>
                    <button onClick={() => handleRemove(false)} className="px-3 py-2 rounded-xl bg-dark-lighter border border-amber-500/20 text-xs font-bold text-amber-300 hover:bg-amber-500/10">
                        قطع اتصال
                    </button>
                    <button onClick={() => handleRemove(true)} className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-bold text-rose-300 hover:bg-rose-500/20 flex items-center gap-1">
                        <Trash2 size={13} /><span>حذف</span>
                    </button>
                </div>
            </div>

            {editing && (
                <form onSubmit={handleSaveEdit} className="rounded-2xl bg-dark-lighter border border-primary/30 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">نام و نام خانوادگی</label>
                        <input value={editForm.full_name} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} className="w-full bg-dark/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">دپارتمان / کلاس</label>
                        <input
                            value={editForm.department}
                            onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))}
                            list="admin-dept-options-edit"
                            placeholder="انتخاب یا تایپ دپارتمان..."
                            className="w-full bg-dark/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
                        />
                        <datalist id="admin-dept-options-edit">
                            {(typeof KARANSA_DEPARTMENTS !== 'undefined' ? KARANSA_DEPARTMENTS : []).map(d => (
                                <option key={d.id} value={d.id} />
                            ))}
                        </datalist>
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">رمز عبور جدید (اختیاری)</label>
                        <input type="password" dir="ltr" value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))} placeholder="خالی = بدون تغییر" className="w-full bg-dark/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white" />
                    </div>
                    <div className="flex gap-2">
                        <button type="submit" className="flex-1 py-2 rounded-xl bg-primary text-white text-xs font-bold">ذخیره</button>
                        <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 rounded-xl bg-white/5 text-slate-300 text-xs">لغو</button>
                    </div>
                </form>
            )}

            {/* Profile Header */}
            <div className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white text-lg font-extrabold shrink-0">
                        {adminInitials(summary.full_name)}
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-lg font-extrabold text-white">{summary.full_name}</h2>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold">
                                رتبه #{summary.rank || '—'} از {cohort_size}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-primary/15 text-purple-200 text-[11px] font-bold">
                                سطح {summary.level} · {summary.tier?.label}
                            </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                            <span>@{summary.username}</span>
                            {profile?.department && <span>· {profile.department}</span>}
                            {profile?.education_level && <span>· {profile.education_level}</span>}
                            {profile?.age && <span>· {profile.age} سال</span>}
                        </div>
                    </div>
                </div>

                {adminCourses.length > 0 && (
                    <div className="flex items-center gap-2 bg-dark/50 p-2 rounded-2xl border border-white/[0.05]">
                        <select
                            value={assigningCourseId}
                            onChange={e => setAssigningCourseId(e.target.value)}
                            className="bg-transparent text-xs text-slate-200 px-2 py-1.5 focus:outline-none max-w-[190px]"
                        >
                            <option value="" className="bg-dark-lighter">تخصیص دوره اختصاصی...</option>
                            {adminCourses.map(c => (
                                <option key={c.id} value={c.id} className="bg-dark-lighter">{c.title}</option>
                            ))}
                        </select>
                        <button
                            onClick={handleQuickAssign}
                            disabled={!assigningCourseId || assigning}
                            className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold disabled:opacity-40 shrink-0"
                        >
                            {assigning ? '...' : 'ارسال'}
                        </button>
                    </div>
                )}
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>امتیاز کل</span><Trophy size={14} className="text-amber-400" /></div>
                    <div className="text-xl font-black text-amber-400 mt-1">{summary.total_xp.toLocaleString('fa-IR')} XP</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">استریک: {m.current_streak} روز</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>جلسات تکمیل‌شده</span><CheckCircle size={14} className="text-emerald-400" /></div>
                    <div className="text-xl font-black text-white mt-1">{m.completed_sessions} <span className="text-xs font-normal text-slate-500">/ {m.total_sessions}</span></div>
                    <div className="text-[11px] text-emerald-400/90 mt-0.5">{m.completed_courses} دوره کامل</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>میانگین آزمون</span><Award size={14} className="text-sky-400" /></div>
                    <div className="text-xl font-black text-white mt-1">{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{m.passed_quizzes} قبولی از {m.unique_quizzes}</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>زمان مطالعه</span><TrendingUp size={14} className="text-primary" /></div>
                    <div className="text-xl font-black text-white mt-1">{m.study_minutes} <span className="text-xs font-normal text-slate-400">دقیقه</span></div>
                    <div className={`text-[11px] mt-0.5 font-bold ${m.growth_pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {m.growth_pct >= 0 ? `+${m.growth_pct}%` : `${m.growth_pct}%`} رشد · {m.coach_messages} چت بلو
                    </div>
                </div>
            </div>

            {/* Personality Analysis + Growth Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 space-y-3.5">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                            <Sparkles size={15} className="text-primary" />
                            <span>تحلیل شخصیت و سبک یادگیری</span>
                        </h3>
                        {cognitive_profile?.global_learning_velocity && (
                            <span className="text-[11px] px-2 py-0.5 rounded-lg bg-primary/10 text-primary font-bold">
                                سرعت: {Number(cognitive_profile.global_learning_velocity).toFixed(1)}x
                            </span>
                        )}
                    </div>
                    {cognitive_profile && (cognitive_profile.personality_summary || cognitive_profile.learning_style_summary || cognitive_profile.strength_areas?.length > 0) ? (
                        <div className="space-y-3 text-xs leading-relaxed">
                            {cognitive_profile.personality_summary && (
                                <div className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5">
                                    <div className="text-[11px] font-bold text-purple-300 mb-1">تحلیل شخصیتی</div>
                                    <p className="text-slate-300">{cognitive_profile.personality_summary}</p>
                                </div>
                            )}
                            {cognitive_profile.learning_style_summary && (
                                <div className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5">
                                    <div className="text-[11px] font-bold text-sky-300 mb-1">سبک یادگیری</div>
                                    <p className="text-slate-300">{cognitive_profile.learning_style_summary}</p>
                                </div>
                            )}
                            {cognitive_profile.strength_areas?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {cognitive_profile.strength_areas.map((s, i) => (
                                        <span key={i} className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px]">{s}</span>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="py-10 text-center text-xs text-slate-500">
                            تحلیل شخصیتی پس از فعالیت بیشتر کاربر به صورت خودکار تکمیل می‌شود.
                        </div>
                    )}
                </div>

                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                            <TrendingUp size={15} className="text-emerald-400" />
                            <span>فعالیت ۳۰ روز اخیر</span>
                        </h3>
                        <span className="text-[11px] text-slate-400">هفته اخیر: {m.weekly_minutes} دقیقه</span>
                    </div>
                    <div className="w-full h-[220px]" dir="ltr">
                        {AdminChart && <AdminChart options={chartOptions} series={chartSeries} type="area" height={220} />}
                    </div>
                </div>
            </div>

            {/* Courses + Quizzes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5">
                    <h3 className="text-sm font-extrabold text-white mb-3.5">دوره‌های کاربر ({courses.length})</h3>
                    {courses.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">هنوز دوره‌ای ندارد.</div>
                    ) : (
                        <div className="space-y-2.5 max-h-64 overflow-y-auto pl-1">
                            {courses.map(c => (
                                <div key={c.id} className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3">
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                        <span className="text-xs font-bold text-white truncate">{c.title}</span>
                                        <span className="text-xs font-extrabold text-primary shrink-0">{c.progress}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-1.5">
                                        <div className="h-full rounded-full bg-gradient-to-l from-primary to-indigo-400" style={{ width: `${c.progress}%` }} />
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                        <span>{c.completed_sessions} از {c.total_sessions} جلسه</span>
                                        <span>{c.is_assigned ? 'دوره اختصاصی' : `${c.study_minutes} دقیقه`}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 space-y-3.5">
                    <h3 className="text-sm font-extrabold text-white">آزمون‌های اخیر ({recent_quizzes.length})</h3>
                    {recent_quizzes.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">هنوز آزمونی ثبت نشده است.</div>
                    ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto pl-1">
                            {recent_quizzes.map(q => (
                                <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.025] px-3 py-2 text-xs">
                                    <div className="min-w-0">
                                        <div className="font-bold text-slate-200 truncate">{q.session_title}</div>
                                        <div className="text-[10px] text-slate-500 truncate">{q.course_title}</div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded-lg font-extrabold shrink-0 ${q.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                                        {Math.round(q.score_percent)}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    {knowledge_nodes.length > 0 && (
                        <div className="pt-2.5 border-t border-white/[0.05] flex flex-wrap gap-1.5">
                            {knowledge_nodes.slice(0, 12).map((n, idx) => (
                                <span key={idx} className="px-2 py-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07] text-[10px] text-slate-300">
                                    {n.concept} ({Math.round(n.mastery_score * 100)}%)
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Enterprise Exercise Submissions */}
            {exercise_stats && exercise_stats.submissions && exercise_stats.submissions.length > 0 && (
                <div className="rounded-3xl bg-dark-lighter border border-primary/25 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-white">تمرین‌های عملی دوره هوش مصنوعی سازمانی</h3>
                        {exercise_stats.average_score !== null && exercise_stats.average_score !== undefined && (
                            <span className="text-xs font-extrabold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-xl">
                                میانگین: {Math.round(exercise_stats.average_score)}%
                            </span>
                        )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {exercise_stats.submissions.map(ex => (
                            <div key={ex.id} className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-white truncate">{ex.exercise_title}</span>
                                    <span className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                                        ex.status === 'graded'
                                            ? (ex.score_percent >= 70 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300')
                                            : 'bg-cyan-500/15 text-cyan-300'
                                    }`}>
                                        {ex.status === 'graded' ? `${Math.round(ex.score_percent)}%` : ex.status === 'pending' ? 'در حال بررسی' : 'خطا'}
                                    </span>
                                </div>
                                {ex.weakness_keywords?.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                        {ex.weakness_keywords.map((kw, idx) => (
                                            <span key={idx} className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-200">
                                                {kw}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {ex.feedback_summary && <p className="text-[11px] text-slate-400 leading-relaxed">{ex.feedback_summary}</p>}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Admin Course Preview (Hero Info + Read-Only Outline Roadmap) ──────────
function AdminCoursePreview({ course, totalUsersCount, onBack, onAssign, showToast }) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        api.fetchCourse(course.id)
            .then(res => {
                if (!cancelled) setDetail(res);
            })
            .catch(err => {
                console.error(err);
                if (!cancelled && showToast) {
                    showToast('خطا در بارگذاری جزئیات دوره', 'error');
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => { cancelled = true; };
    }, [course.id]);

    const data = detail || course;
    const c = getCourseColor(data.color || course.color);
    const items = detail?.items || [];
    const description = data.course_description || data.description || '';
    const displayHours = data.total_estimated_hours || data.hours || '';
    const assignCount = course.assigned_count || 0;
    const assignPct = totalUsersCount > 0 ? Math.min(100, Math.round((assignCount / totalUsersCount) * 100)) : 0;

    const parseList = (val) => {
        if (!val) return [];
        if (Array.isArray(val)) return val.filter(Boolean);
        try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed.filter(Boolean);
        } catch {}
        return String(val).split('\n').map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
    };

    const learningOutcomes = parseList(data.learning_outcomes);
    const prerequisites = parseList(data.prerequisites);

    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-400">
            {/* Hero Card */}
            <div className={`relative bg-dark-lighter/70 backdrop-blur-xl border ${c.classes.border} rounded-[2.5rem] overflow-hidden shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)]`}>
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                    <div className={`absolute -top-20 -left-20 w-64 h-64 ${c.classes.glow} rounded-full blur-[80px]`} />
                    <div className={`absolute -bottom-32 -right-32 w-80 h-80 ${c.classes.bgLight} rounded-full blur-[100px]`} />
                </div>

                {data.cover_image && (
                    <div className="w-full h-48 md:h-64 relative border-b border-purple-900/20 shrink-0 z-0">
                        <img src={data.cover_image} alt={data.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-dark-lighter via-dark-lighter/30 to-transparent" />
                    </div>
                )}

                <div className="relative z-10 flex flex-col gap-6 p-6 md:p-10">
                    {/* Top Row: Back + Type Badge */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={onBack}
                            className="flex items-center gap-2 text-slate-300 hover:text-white text-xs sm:text-sm font-bold bg-dark-lightest/60 px-4 py-2 rounded-xl border border-white/[0.08] hover:bg-dark-lightest transition-all group/back"
                        >
                            <ChevronRight size={17} className="group-hover/back:translate-x-1 transition-transform" />
                            <span>بازگشت به دوره‌های اختصاصی</span>
                        </button>
                        <span className="inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/30 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-300">
                            <Shield size={13} />
                            <span>{course.source_course_id ? 'دوره عمومی (افزوده‌شده)' : 'دوره اختصاصی سازمان'}</span>
                        </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                        <h2 className={`text-2xl md:text-4xl font-extrabold text-white mb-3 tracking-tight ${isEnglish(data.short_title || data.title) ? 'ltr-content' : ''}`}>
                            {data.short_title || data.title}
                        </h2>
                        {description && (
                            <p className={`text-slate-300 text-sm md:text-base leading-relaxed max-w-4xl opacity-90 ${isEnglish(description) ? 'ltr-content' : ''}`}>
                                {description}
                            </p>
                        )}
                    </div>

                    {/* Meta Chips */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        {[
                            { icon: BarChart, label: 'سطح', val: data.level },
                            { icon: Clock, label: 'مدت زمان', val: displayHours && `${displayHours} ساعت` },
                            { icon: BookOpen, label: 'تعداد دروس', val: `${items.length || course.sessions || 0} درس` },
                            { icon: Users, label: 'تخصیص داده شده', val: `${assignCount}${totalUsersCount > 0 ? ` از ${totalUsersCount}` : ''} کاربر` },
                        ].filter(x => x.val).map(({ icon: Icon, label, val }) => (
                            <div key={label} className="flex items-center gap-2 bg-dark-lightest/80 px-3.5 py-2 rounded-2xl border border-white/[0.06] shadow-inner">
                                <Icon size={15} className={c.classes.text} />
                                <span className="text-xs font-bold text-slate-300">{label}: <span className="text-white font-semibold">{val}</span></span>
                            </div>
                        ))}
                    </div>

                    {/* Goal */}
                    {data.course_goal && (
                        <div className={`flex flex-col gap-2 bg-white/[0.02] border ${c.classes.border} rounded-2xl p-4`}>
                            <span className={`text-xs font-bold ${c.classes.text} flex items-center gap-1.5`}><Target size={15} /> هدف دوره:</span>
                            <span className={`text-sm text-slate-200 leading-relaxed ${isEnglish(data.course_goal) ? 'ltr-content' : ''}`}>{data.course_goal}</span>
                        </div>
                    )}

                    {/* Learning Outcomes */}
                    {learningOutcomes.length > 0 && (
                        <div className={`bg-white/[0.02] border ${c.classes.border} rounded-2xl p-5`}>
                            <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                                <BookOpen size={15} className={c.classes.text} /> چیزهایی که یادگیرندگان فرا می‌گیرند:
                            </h3>
                            <ul className="space-y-2">
                                {learningOutcomes.map((outcome, idx) => (
                                    <li key={idx} className={`text-sm text-slate-300 flex items-start gap-2 ${isEnglish(outcome) ? 'ltr-content' : ''}`}>
                                        <CheckCircle size={14} className={`${c.classes.text} shrink-0 mt-1`} />
                                        <span>{outcome}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Prerequisites */}
                    {prerequisites.length > 0 && (
                        <div className={`bg-white/[0.02] border ${c.classes.border} rounded-2xl p-5`}>
                            <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center gap-2">
                                <Target size={15} className={c.classes.text} /> پیشنیازها:
                            </h3>
                            <ul className="space-y-2">
                                {prerequisites.map((prereq, idx) => (
                                    <li key={idx} className={`text-sm text-slate-300 flex items-start gap-2 ${isEnglish(prereq) ? 'ltr-content' : ''}`}>
                                        <span className={`${c.classes.text} shrink-0 font-bold`}>•</span>
                                        <span>{prereq}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Coverage Bar + Assign Action */}
                    <div className="pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex-1 max-w-md space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-400 font-semibold">پوشش تخصیص در سازمان</span>
                                <span className="font-extrabold text-white">{assignPct}% ({assignCount}{totalUsersCount > 0 ? `/${totalUsersCount}` : ''})</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-dark-lightest/60 overflow-hidden">
                                <div
                                    className={`h-full rounded-full bg-gradient-to-r ${c.classes.from} ${c.classes.to} transition-all duration-500`}
                                    style={{ width: `${assignPct}%` }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onAssign}
                            className={`px-6 py-3.5 rounded-2xl bg-gradient-to-r ${c.classes.from} ${c.classes.to} text-white text-sm font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-lg`}
                        >
                            <Users size={17} />
                            <span>تخصیص دوره به کاربران</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Course Outline Roadmap */}
            <div className={`bg-dark-lighter border ${c.classes.border} rounded-[2.5rem] p-6 md:p-10 shadow-[0_0_50px_rgba(0,0,0,0.45)] relative overflow-hidden`}>
                <div className={`absolute top-0 right-0 w-72 h-72 ${c.classes.glow} rounded-full blur-[120px] pointer-events-none opacity-20`} />
                <div className="relative z-10 flex flex-col gap-8">
                    <div className="flex items-center gap-4">
                        <div className={`p-3.5 rounded-2xl ${c.classes.bgLight} border border-white/10`}>
                            <BookOpen className={c.classes.text} size={24} />
                        </div>
                        <div>
                            <h3 className="text-xl md:text-2xl font-black text-white tracking-tight">سرفصل‌های دوره</h3>
                            <p className="text-xs text-slate-400 mt-1">{items.length} درس در این دوره</p>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-14 text-slate-400 gap-3">
                            <Loader2 size={24} className="text-primary" />
                            <span className="text-xs">در حال بارگذاری سرفصل‌های دوره...</span>
                        </div>
                    ) : typeof GlobalOutline !== 'undefined' ? (
                        <GlobalOutline items={items} sColor={c} />
                    ) : items.length === 0 ? (
                        <p className="text-sm text-slate-500 text-center py-8">سرفصلی برای این دوره ثبت نشده است.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {items.map((item, idx) => (
                                <div key={item.id || idx} className="p-5 rounded-2xl bg-dark-lightest/20 border border-white/[0.06]">
                                    <div className="text-[10px] font-bold text-slate-500 mb-1">{item.chapter || 'بخش اصلی'}</div>
                                    <h4 className="text-sm font-bold text-white">{item.title}</h4>
                                    {item.description && <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">{item.description}</p>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Main Standalone Admin Panel Shell ─────────────────────────────────────
function AdminView({
    showToast,
    currentUser,
    onLogout,
    onOpenChatModal,
    onOpenSourceCourseModal,
    onOpenCourseCreateModal,
    coursesVersion,
    settings,
    setSettings,
    onSaveSettings,
    settingsSaving,
}) {
    const isAmir = (currentUser || '').trim() === 'amir';
    const [activeTab, setActiveTab] = useState('overview'); // overview | users | leaderboard | courses | settings
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [adminCourses, setAdminCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDept, setSelectedDept] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all'); // all | active7d | inactive7d | streak
    const [quizFilter, setQuizFilter] = useState('all'); // all | excellent | passed | needs_work | no_quiz
    const [tierFilter, setTierFilter] = useState('all'); // all | diamond | platinum | gold | silver | bronze
    const [progressFilter, setProgressFilter] = useState('all'); // all | completed_course | in_progress | no_course
    const [sortBy, setSortBy] = useState('rank'); // rank | weekly | growth | quiz | sessions | streak | name
    const [showMoreFilters, setShowMoreFilters] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [assignCourseModalTarget, setAssignCourseModalTarget] = useState(null);
    const [previewCourseId, setPreviewCourseId] = useState(null);
    const [isBrowsingGlobal, setIsBrowsingGlobal] = useState(false);
    const [isNewCourseMenuOpen, setIsNewCourseMenuOpen] = useState(false);
    const newCourseMenuRef = React.useRef(null);
    const [orgNameDraft, setOrgNameDraft] = useState('');

    useEffect(() => {
        const onClickOutside = (e) => {
            if (newCourseMenuRef.current && !newCourseMenuRef.current.contains(e.target)) {
                setIsNewCourseMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', onClickOutside);
        return () => document.removeEventListener('mousedown', onClickOutside);
    }, []);
    const [savingOrg, setSavingOrg] = useState(false);

    const loadAdminData = async () => {
        setLoading(true);
        try {
            const [ov, us, cs] = await Promise.all([
                api.fetchAdminOverview(),
                api.fetchAdminUsers(),
                api.fetchAdminCourses(),
            ]);
            setOverview(ov);
            setOrgNameDraft(ov.organization_name || '');
            setUsers(us);
            setAdminCourses(cs);
        } catch (err) {
            console.error(err);
            showToast('خطا در بارگذاری پنل مدیریت', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadAdminData(); }, [coursesVersion]);

    const departmentOptions = useMemo(() => {
        const counts = {};
        let unassignedCount = 0;
        users.forEach(u => {
            const dept = (u.department || '').trim();
            if (!dept) {
                unassignedCount += 1;
            } else {
                counts[dept] = (counts[dept] || 0) + 1;
            }
        });

        const baseDepts = (typeof KARANSA_DEPARTMENTS !== 'undefined' ? KARANSA_DEPARTMENTS : []).map(d => d.id);
        const ordered = [];
        const seen = new Set();

        baseDepts.forEach(name => {
            if (!seen.has(name)) {
                seen.add(name);
                ordered.push({ value: name, label: name, count: counts[name] || 0 });
            }
        });

        Object.keys(counts).sort((a, b) => a.localeCompare(b, 'fa')).forEach(name => {
            if (!seen.has(name)) {
                seen.add(name);
                ordered.push({ value: name, label: name, count: counts[name] });
            }
        });

        if (unassignedCount > 0) {
            ordered.push({ value: '__none__', label: 'تعیین نشده', count: unassignedCount });
        }

        return ordered;
    }, [users]);

    const extraActiveFilterCount = useMemo(() => {
        let count = 0;
        if (quizFilter !== 'all') count += 1;
        if (tierFilter !== 'all') count += 1;
        if (progressFilter !== 'all') count += 1;
        return count;
    }, [quizFilter, tierFilter, progressFilter]);

    const hasActiveFilters = Boolean(
        searchQuery.trim()
        || selectedDept !== 'all'
        || statusFilter !== 'all'
        || quizFilter !== 'all'
        || tierFilter !== 'all'
        || progressFilter !== 'all'
        || sortBy !== 'rank'
    );

    const resetUserFilters = () => {
        setSearchQuery('');
        setSelectedDept('all');
        setStatusFilter('all');
        setQuizFilter('all');
        setTierFilter('all');
        setProgressFilter('all');
        setSortBy('rank');
    };

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const filtered = users.filter(u => {
            const m = u.metrics || {};
            const dept = (u.department || '').trim();

            if (selectedDept === '__none__' && dept !== '') return false;
            if (selectedDept !== 'all' && selectedDept !== '__none__' && dept !== selectedDept) return false;

            if (statusFilter === 'active7d' && !(m.weekly_minutes > 0)) return false;
            if (statusFilter === 'inactive7d' && (m.weekly_minutes > 0)) return false;
            if (statusFilter === 'streak' && !(m.current_streak > 0)) return false;

            if (quizFilter === 'excellent' && !(m.avg_quiz_score !== null && m.avg_quiz_score >= 85)) return false;
            if (quizFilter === 'passed' && !(m.avg_quiz_score !== null && m.avg_quiz_score >= 70)) return false;
            if (quizFilter === 'needs_work' && !(m.avg_quiz_score !== null && m.avg_quiz_score < 70)) return false;
            if (quizFilter === 'no_quiz' && m.avg_quiz_score !== null) return false;

            if (tierFilter !== 'all' && (u.tier?.id || '') !== tierFilter) return false;

            if (progressFilter === 'completed_course' && !(m.completed_courses > 0)) return false;
            if (progressFilter === 'in_progress' && !(m.total_courses > 0 && m.completed_courses < m.total_courses)) return false;
            if (progressFilter === 'no_course' && m.total_courses > 0) return false;

            if (!q) return true;
            return (u.full_name || '').toLowerCase().includes(q)
                || (u.username || '').toLowerCase().includes(q)
                || dept.toLowerCase().includes(q)
                || (u.education_level || '').toLowerCase().includes(q);
        });

        const sorted = [...filtered];
        sorted.sort((a, b) => {
            const ma = a.metrics || {};
            const mb = b.metrics || {};
            switch (sortBy) {
                case 'weekly':
                    return (mb.weekly_minutes || 0) - (ma.weekly_minutes || 0);
                case 'growth':
                    return (mb.growth_pct || 0) - (ma.growth_pct || 0);
                case 'quiz':
                    return (mb.avg_quiz_score ?? -1) - (ma.avg_quiz_score ?? -1);
                case 'sessions':
                    return (mb.completed_sessions || 0) - (ma.completed_sessions || 0);
                case 'streak':
                    return (mb.current_streak || 0) - (ma.current_streak || 0);
                case 'name':
                    return (a.full_name || '').localeCompare(b.full_name || '', 'fa');
                case 'rank':
                default:
                    return (a.rank || 999999) - (b.rank || 999999);
            }
        });
        return sorted;
    }, [users, searchQuery, selectedDept, statusFilter, quizFilter, tierFilter, progressFilter, sortBy]);

    const copyInviteCode = () => {
        if (!overview?.admin_username) return;
        navigator.clipboard?.writeText(overview.admin_username);
        showToast(`شناسه اتصال (${overview.admin_username}) کپی شد!`);
    };

    const handleSaveOrgName = async (e) => {
        e.preventDefault();
        if (!orgNameDraft.trim()) return;
        setSavingOrg(true);
        try {
            await api.updateAdminOrg(orgNameDraft.trim());
            showToast('نام سازمان با موفقیت ذخیره شد.');
            loadAdminData();
        } catch (err) {
            showToast(err?.response?.data?.detail || 'خطا در ذخیره نام سازمان', 'error');
        } finally {
            setSavingOrg(false);
        }
    };

    const handleNavigate = (tab) => {
        setSelectedUserId(null);
        setPreviewCourseId(null);
        setIsBrowsingGlobal(false);
        setActiveTab(tab);
    };

    const previewCourse = useMemo(
        () => (previewCourseId ? adminCourses.find(c => c.id === previewCourseId) || null : null),
        [adminCourses, previewCourseId]
    );

    const importedSourceIds = useMemo(() => {
        const s = new Set();
        adminCourses.forEach(c => { if (c.source_course_id) s.add(c.source_course_id); });
        return s;
    }, [adminCourses]);

    const handleImportGlobalCourse = async (course) => {
        try {
            const res = await api.importGlobalCourseForAdmin(course.id);
            if (res.already_imported) {
                showToast(`دوره «${course.short_title || course.title}» قبلاً به دوره‌های سازمان اضافه شده است.`);
            } else {
                showToast(`دوره «${course.short_title || course.title}» به دوره‌های اختصاصی سازمان اضافه شد!`);
            }
            await loadAdminData();
        } catch (err) {
            showToast(err?.response?.data?.detail || 'خطا در افزودن دوره عمومی', 'error');
        }
    };

    const openUserDetail = (uid) => {
        setSelectedUserId(uid);
        setActiveTab('users');
    };

    return (
        <div className="min-h-screen bg-dark text-slate-200 flex flex-col md:flex-row relative overflow-x-clip">
            {/* Subtle ambient background */}
            <div className="fixed inset-0 -z-10 pointer-events-none">
                <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-primary/15 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[28rem] h-[28rem] bg-indigo-500/10 blur-[120px] rounded-full" />
            </div>

            <AdminSidebar
                activeTab={activeTab}
                onNavigate={handleNavigate}
                orgName={overview?.organization_name}
                onLogout={onLogout}
            />

            <main className="flex-1 min-h-screen p-5 md:p-8 lg:p-10">
                <div className="max-w-6xl mx-auto space-y-6 pb-12">
                    {selectedUserId ? (
                        <AdminUserDetail
                            userId={selectedUserId}
                            adminCourses={adminCourses}
                            onBack={() => setSelectedUserId(null)}
                            onUserChanged={loadAdminData}
                            showToast={showToast}
                        />
                    ) : loading && !overview ? (
                        <div className="py-32 flex flex-col items-center gap-3 text-slate-400">
                            <Loader2 size={28} className="text-primary" />
                            <span className="text-xs">در حال بارگذاری پنل مدیریت...</span>
                        </div>
                    ) : (
                        <>
                            {/* ── 1. DASHBOARD OVERVIEW ── */}
                            {activeTab === 'overview' && overview && (
                                <div className="space-y-6 animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <h1 className="text-2xl font-extrabold text-white tracking-tight">داشبورد {overview.organization_name}</h1>
                                            <p className="text-xs text-slate-400 mt-1">نمای کلی فعالیت، رشد و عملکرد کاربران شما</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={copyInviteCode} className="px-3.5 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] hover:border-primary/40 text-xs text-slate-300 flex items-center gap-2">
                                                <Copy size={13} className="text-primary" />
                                                <span>کد اتصال: <strong className="text-white" dir="ltr">{overview.admin_username}</strong></span>
                                            </button>
                                            <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-1.5">
                                                <UserPlus size={15} /><span>افزودن کاربر</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* KPIs */}
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-5">
                                            <div className="flex items-center justify-between text-xs text-slate-400"><span>کل کاربران</span><Users size={16} className="text-primary" /></div>
                                            <div className="text-3xl font-black text-white mt-2">{overview.total_users}</div>
                                            <div className="text-[11px] text-emerald-400 mt-1">{overview.active_users_7d} فعال در ۷ روز اخیر</div>
                                        </div>
                                        <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-5">
                                            <div className="flex items-center justify-between text-xs text-slate-400"><span>میانگین آزمون‌ها</span><Award size={16} className="text-amber-400" /></div>
                                            <div className="text-3xl font-black text-white mt-2">{overview.avg_quiz_score !== null ? `${overview.avg_quiz_score}%` : '—'}</div>
                                            <div className="text-[11px] text-slate-500 mt-1">میانگین امتیاز: {overview.avg_xp} XP</div>
                                        </div>
                                        <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-5">
                                            <div className="flex items-center justify-between text-xs text-slate-400"><span>جلسات تکمیل‌شده</span><CheckCircle size={16} className="text-emerald-400" /></div>
                                            <div className="text-3xl font-black text-white mt-2">{overview.total_completed_sessions}</div>
                                            <div className="text-[11px] text-slate-500 mt-1">مجموع مطالعه: {overview.total_study_hours} ساعت</div>
                                        </div>
                                        <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-5">
                                            <div className="flex items-center justify-between text-xs text-slate-400"><span>دوره‌های اختصاصی</span><BookOpen size={16} className="text-sky-400" /></div>
                                            <div className="text-3xl font-black text-white mt-2">{overview.assigned_courses_count}</div>
                                            <div className="text-[11px] text-slate-500 mt-1">{adminCourses.length} دوره آماده تخصیص</div>
                                        </div>
                                    </div>

                                    {/* Top Learners + Quick Actions */}
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                        <div className="lg:col-span-7 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5">
                                            <div className="flex items-center justify-between mb-4">
                                                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                                                    <Trophy size={16} className="text-amber-400" />
                                                    <span>کاربران برتر</span>
                                                </h3>
                                                <button onClick={() => handleNavigate('leaderboard')} className="text-xs font-bold text-primary hover:underline">مشاهده همه</button>
                                            </div>
                                            {users.length === 0 ? (
                                                <div className="py-10 text-center text-xs text-slate-500">هنوز کاربری اضافه نشده است.</div>
                                            ) : (
                                                <div className="space-y-2.5">
                                                    {users.slice(0, 5).map(u => (
                                                        <div key={u.user_id} onClick={() => openUserDetail(u.user_id)} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] cursor-pointer transition-colors">
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <span className="w-7 h-7 rounded-xl bg-amber-500/15 text-amber-300 text-xs font-black flex items-center justify-center shrink-0">#{u.rank}</span>
                                                                <div className="min-w-0">
                                                                    <div className="text-xs font-bold text-white truncate">{u.full_name}</div>
                                                                    <div className="text-[10px] text-slate-500">{u.department || `@${u.username}`}</div>
                                                                </div>
                                                            </div>
                                                            <span className="text-xs font-black text-amber-400 shrink-0">{u.total_xp.toLocaleString('fa-IR')} XP</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <div className="lg:col-span-5 space-y-4">
                                            <div className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 space-y-3">
                                                <h3 className="text-sm font-extrabold text-white">دسترسی سریع</h3>
                                                <button onClick={() => setIsAddModalOpen(true)} className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] hover:bg-primary/10 border border-white/[0.05] hover:border-primary/30 text-xs font-bold text-slate-200 transition-all">
                                                    <span className="flex items-center gap-2.5"><UserPlus size={16} className="text-primary" />افزودن یا اتصال کاربر جدید</span>
                                                    <ChevronRight size={14} className="rotate-180 text-slate-500" />
                                                </button>
                                                <button onClick={() => handleNavigate('courses')} className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] hover:bg-emerald-500/10 border border-white/[0.05] hover:border-emerald-500/30 text-xs font-bold text-slate-200 transition-all">
                                                    <span className="flex items-center gap-2.5"><BookOpen size={16} className="text-emerald-400" />ساخت و تخصیص دوره اختصاصی</span>
                                                    <ChevronRight size={14} className="rotate-180 text-slate-500" />
                                                </button>
                                                <button onClick={() => handleNavigate('users')} className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] hover:bg-sky-500/10 border border-white/[0.05] hover:border-sky-500/30 text-xs font-bold text-slate-200 transition-all">
                                                    <span className="flex items-center gap-2.5"><Users size={16} className="text-sky-400" />تحلیل پروفایل و رشد کاربران</span>
                                                    <ChevronRight size={14} className="rotate-180 text-slate-500" />
                                                </button>
                                            </div>

                                            {overview.departments && Object.keys(overview.departments).length > 0 && (
                                                <div className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-5">
                                                    <h3 className="text-xs font-extrabold text-slate-300 mb-3">توزیع کاربران بر اساس دپارتمان</h3>
                                                    <div className="space-y-1.5">
                                                        {Object.entries(overview.departments).map(([dept, count]) => (
                                                            <button
                                                                key={dept}
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedDept(dept === 'تعیین نشده' ? '__none__' : dept);
                                                                    handleNavigate('users');
                                                                }}
                                                                className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-xl hover:bg-white/[0.04] transition-colors group"
                                                            >
                                                                <span className="text-slate-400 group-hover:text-white truncate transition-colors">{dept}</span>
                                                                <span className="font-bold text-white group-hover:text-primary transition-colors">{count} نفر</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ── 2. USERS CARDS ── */}
                            {activeTab === 'users' && (
                                <div className="space-y-5 animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <h1 className="text-2xl font-extrabold text-white tracking-tight">کاربران و پروفایل‌ها</h1>
                                            <p className="text-xs text-slate-400 mt-1">برای مشاهده تحلیل شخصیتی، روند رشد و فعالیت کامل روی هر کارت کلیک کنید</p>
                                        </div>
                                        <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-1.5 self-start">
                                            <UserPlus size={15} /><span>افزودن کاربر</span>
                                        </button>
                                    </div>

                                    {/* Minimal Modern Filter Toolbar */}
                                    <div className="rounded-3xl bg-dark-lighter/80 border border-white/[0.06] p-3.5 sm:p-4 space-y-3">
                                        {/* Row 1: Search + Primary Selects */}
                                        <div className="flex flex-col lg:flex-row gap-2.5">
                                            <div className="relative flex-1 min-w-0">
                                                <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    value={searchQuery}
                                                    onChange={e => setSearchQuery(e.target.value)}
                                                    placeholder="جستجو نام، نام کاربری، سمت یا دپارتمان..."
                                                    className="w-full bg-dark/60 border border-white/[0.06] rounded-2xl pr-10 pl-9 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-primary/45 transition-colors"
                                                />
                                                {searchQuery && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSearchQuery('')}
                                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                                                        title="پاک کردن جستجو"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                                                {/* Department Select */}
                                                <div className="relative">
                                                    <Building size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/80 pointer-events-none" />
                                                    <select
                                                        value={selectedDept}
                                                        onChange={e => setSelectedDept(e.target.value)}
                                                        aria-label="فیلتر دپارتمان"
                                                        className={`w-full sm:w-auto appearance-none bg-dark/60 border rounded-2xl pr-8 pl-3.5 py-2.5 text-xs focus:outline-none cursor-pointer transition-colors ${
                                                            selectedDept !== 'all'
                                                                ? 'border-primary/45 text-white bg-primary/10'
                                                                : 'border-white/[0.06] text-slate-200 hover:border-white/15'
                                                        }`}
                                                    >
                                                        <option value="all" className="bg-dark-lighter text-slate-200">همه دپارتمان‌ها ({users.length})</option>
                                                        {departmentOptions.map(d => (
                                                            <option key={d.value} value={d.value} className="bg-dark-lighter text-slate-200">
                                                                {d.label} ({d.count})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>

                                                {/* Activity Status Select */}
                                                <select
                                                    value={statusFilter}
                                                    onChange={e => setStatusFilter(e.target.value)}
                                                    aria-label="فیلتر وضعیت فعالیت"
                                                    className={`w-full sm:w-auto bg-dark/60 border rounded-2xl px-3.5 py-2.5 text-xs focus:outline-none cursor-pointer transition-colors ${
                                                        statusFilter !== 'all'
                                                            ? 'border-emerald-500/45 text-emerald-200 bg-emerald-500/10'
                                                            : 'border-white/[0.06] text-slate-200 hover:border-white/15'
                                                    }`}
                                                >
                                                    <option value="all" className="bg-dark-lighter text-slate-200">همه وضعیت‌ها</option>
                                                    <option value="active7d" className="bg-dark-lighter text-slate-200">فعال (۷ روز اخیر)</option>
                                                    <option value="inactive7d" className="bg-dark-lighter text-slate-200">غیرفعال (۷ روز اخیر)</option>
                                                    <option value="streak" className="bg-dark-lighter text-slate-200">دارای استریک فعال</option>
                                                </select>

                                                {/* Sort Select */}
                                                <select
                                                    value={sortBy}
                                                    onChange={e => setSortBy(e.target.value)}
                                                    aria-label="مرتب‌سازی کاربران"
                                                    className={`w-full sm:w-auto bg-dark/60 border rounded-2xl px-3.5 py-2.5 text-xs focus:outline-none cursor-pointer transition-colors ${
                                                        sortBy !== 'rank'
                                                            ? 'border-sky-500/45 text-sky-200 bg-sky-500/10'
                                                            : 'border-white/[0.06] text-slate-200 hover:border-white/15'
                                                    }`}
                                                >
                                                    <option value="rank" className="bg-dark-lighter text-slate-200">مرتب‌سازی: رتبه / XP</option>
                                                    <option value="weekly" className="bg-dark-lighter text-slate-200">مطالعه هفته اخیر</option>
                                                    <option value="growth" className="bg-dark-lighter text-slate-200">بیشترین رشد</option>
                                                    <option value="quiz" className="bg-dark-lighter text-slate-200">میانگین آزمون</option>
                                                    <option value="sessions" className="bg-dark-lighter text-slate-200">جلسات تکمیل‌شده</option>
                                                    <option value="streak" className="bg-dark-lighter text-slate-200">طول استریک</option>
                                                    <option value="name" className="bg-dark-lighter text-slate-200">نام (الفبا)</option>
                                                </select>

                                                {/* More Filters Toggle */}
                                                <button
                                                    type="button"
                                                    onClick={() => setShowMoreFilters(v => !v)}
                                                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                                                        showMoreFilters || extraActiveFilterCount > 0
                                                            ? 'bg-primary/15 border-primary/40 text-primary'
                                                            : 'bg-dark/60 border-white/[0.06] text-slate-300 hover:text-white hover:border-white/15'
                                                    }`}
                                                >
                                                    <SlidersHorizontal size={13} />
                                                    <span>فیلتر بیشتر</span>
                                                    {extraActiveFilterCount > 0 && (
                                                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-black flex items-center justify-center">
                                                            {extraActiveFilterCount}
                                                        </span>
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Row 2: Collapsible Advanced Filters */}
                                        {showMoreFilters && (
                                            <div className="pt-3 border-t border-white/[0.05] grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-in fade-in duration-150">
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-500 mb-1 pr-1">عملکرد آزمون</label>
                                                    <select
                                                        value={quizFilter}
                                                        onChange={e => setQuizFilter(e.target.value)}
                                                        className="w-full bg-dark/60 border border-white/[0.06] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-primary/45"
                                                    >
                                                        <option value="all" className="bg-dark-lighter">همه</option>
                                                        <option value="excellent" className="bg-dark-lighter">عالی (۸۵٪ به بالا)</option>
                                                        <option value="passed" className="bg-dark-lighter">قبول (۷۰٪ به بالا)</option>
                                                        <option value="needs_work" className="bg-dark-lighter">نیاز به تمرین (زیر ۷۰٪)</option>
                                                        <option value="no_quiz" className="bg-dark-lighter">بدون آزمون ثبت‌شده</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-500 mb-1 pr-1">سطح کاربری</label>
                                                    <select
                                                        value={tierFilter}
                                                        onChange={e => setTierFilter(e.target.value)}
                                                        className="w-full bg-dark/60 border border-white/[0.06] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-primary/45"
                                                    >
                                                        <option value="all" className="bg-dark-lighter">همه سطوح</option>
                                                        <option value="diamond" className="bg-dark-lighter">اسطوره بلو</option>
                                                        <option value="platinum" className="bg-dark-lighter">استاد</option>
                                                        <option value="gold" className="bg-dark-lighter">متخصص</option>
                                                        <option value="silver" className="bg-dark-lighter">کاوشگر</option>
                                                        <option value="bronze" className="bg-dark-lighter">نوظهور</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-slate-500 mb-1 pr-1">پیشرفت دوره‌ها</label>
                                                    <select
                                                        value={progressFilter}
                                                        onChange={e => setProgressFilter(e.target.value)}
                                                        className="w-full bg-dark/60 border border-white/[0.06] rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-primary/45"
                                                    >
                                                        <option value="all" className="bg-dark-lighter">همه</option>
                                                        <option value="completed_course" className="bg-dark-lighter">دارای دوره تکمیل‌شده</option>
                                                        <option value="in_progress" className="bg-dark-lighter">در حال یادگیری</option>
                                                        <option value="no_course" className="bg-dark-lighter">بدون دوره</option>
                                                    </select>
                                                </div>
                                            </div>
                                        )}

                                        {/* Results Summary Bar */}
                                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                                            <span>
                                                نمایش <strong className="text-white">{filteredUsers.length}</strong> از <strong className="text-slate-300">{users.length}</strong> کاربر
                                                {selectedDept !== 'all' && (
                                                    <span className="mr-2 px-2 py-0.5 rounded-lg bg-primary/10 text-purple-200 font-semibold">
                                                        {selectedDept === '__none__' ? 'تعیین نشده' : selectedDept}
                                                    </span>
                                                )}
                                            </span>
                                            {hasActiveFilters && (
                                                <button
                                                    type="button"
                                                    onClick={resetUserFilters}
                                                    className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-bold transition-colors"
                                                >
                                                    <X size={12} />
                                                    <span>پاک کردن فیلترها</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {filteredUsers.length === 0 ? (
                                        <div className="rounded-3xl bg-dark-lighter/60 border border-dashed border-white/10 py-16 text-center space-y-3">
                                            <Users size={32} className="text-slate-600 mx-auto" />
                                            <p className="text-sm font-bold text-slate-300">
                                                {users.length === 0 ? 'هنوز کاربری در این لیست نیست' : 'کاربری با فیلترهای انتخاب‌شده یافت نشد'}
                                            </p>
                                            {users.length === 0 ? (
                                                <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 rounded-xl bg-primary/20 text-primary text-xs font-bold">+ افزودن اولین کاربر</button>
                                            ) : (
                                                <button onClick={resetUserFilters} className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs font-bold transition-colors">پاک کردن فیلترها</button>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {filteredUsers.map(u => {
                                                const m = u.metrics;
                                                const isActive7d = m.weekly_minutes > 0;
                                                return (
                                                    <div
                                                        key={u.user_id}
                                                        onClick={() => setSelectedUserId(u.user_id)}
                                                        className="group cursor-pointer rounded-3xl bg-dark-lighter/90 hover:bg-dark-lighter border border-white/[0.06] hover:border-primary/40 p-5 transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-4"
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <div className="relative shrink-0">
                                                                    <AdminUserAvatar
                                                                        src={u.avatar_url}
                                                                        name={u.full_name}
                                                                        sizeClass="w-11 h-11"
                                                                        radiusClass="rounded-2xl"
                                                                        textClass="text-sm"
                                                                        ringClass="border border-primary/25"
                                                                    />
                                                                    <span
                                                                        title={isActive7d ? 'فعال در ۷ روز اخیر' : 'بدون فعالیت در ۷ روز اخیر'}
                                                                        className={`absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-full border-2 border-dark-lighter ${isActive7d ? 'bg-emerald-400' : 'bg-slate-600'}`}
                                                                    />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <h3 className="text-sm font-extrabold text-white truncate group-hover:text-primary transition-colors">{u.full_name}</h3>
                                                                    <p className="text-[11px] text-slate-500 truncate">@{u.username}</p>
                                                                    {u.department && (
                                                                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.06] text-[10px] text-slate-300 font-semibold truncate max-w-full">
                                                                            {u.department}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-black shrink-0">#{u.rank}</span>
                                                        </div>
                                                        <div className="grid grid-cols-3 gap-2 text-center">
                                                            <div className="rounded-xl bg-white/[0.025] py-2">
                                                                <div className="text-xs font-black text-amber-400">{u.total_xp}</div>
                                                                <div className="text-[10px] text-slate-500">XP</div>
                                                            </div>
                                                            <div className="rounded-xl bg-white/[0.025] py-2">
                                                                <div className="text-xs font-black text-white">{m.completed_sessions}</div>
                                                                <div className="text-[10px] text-slate-500">جلسه</div>
                                                            </div>
                                                            <div className="rounded-xl bg-white/[0.025] py-2">
                                                                <div className="text-xs font-black text-emerald-400">{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</div>
                                                                <div className="text-[10px] text-slate-500">آزمون</div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.04]">
                                                            <span className="text-slate-400 flex items-center gap-1"><Flame size={12} className="text-orange-400" />استریک {m.current_streak} روز</span>
                                                            <span className={`font-bold ${m.growth_pct > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                                                {m.growth_pct > 0 ? `+${m.growth_pct}% رشد` : `${m.study_minutes} دقیقه`}
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── 3. LEADERBOARD ── */}
                            {activeTab === 'leaderboard' && (() => {
                                const topThree = users.slice(0, 3);
                                const podiumOrder = topThree.length >= 3
                                    ? [topThree[1], topThree[0], topThree[2]]
                                    : topThree.length === 2
                                        ? [topThree[1], topThree[0]]
                                        : topThree;
                                const maxXp = Math.max(1, users[0]?.total_xp || 1);

                                return (
                                    <div className="space-y-6 animate-in fade-in duration-300">
                                        {/* Header */}
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
                                                    <Trophy size={21} />
                                                </div>
                                                <div>
                                                    <h1 className="text-2xl font-extrabold text-white tracking-tight">رتبه‌بندی کاربران</h1>
                                                    <p className="text-xs text-slate-400 mt-0.5">عملکرد کامل کاربران بر اساس آزمون، جلسات، تعامل با مربی و تداوم مطالعه</p>
                                                </div>
                                            </div>
                                            <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-2xl bg-dark-lighter border border-white/[0.06] text-xs text-slate-300">
                                                <Users size={14} className="text-primary" />
                                                <span><strong className="text-white">{users.length}</strong> شرکت‌کننده</span>
                                            </div>
                                        </div>

                                        {users.length === 0 ? (
                                            <div className="rounded-3xl bg-dark-lighter/70 border border-dashed border-white/10 py-16 text-center text-xs text-slate-500">
                                                کاربری برای رتبه‌بندی ثبت نشده است.
                                            </div>
                                        ) : (
                                            <>
                                                {/* Top 3 Podium */}
                                                {topThree.length >= 1 && (
                                                    <div className={`grid grid-cols-1 gap-4 items-end pt-2 ${
                                                        topThree.length === 1 ? 'md:grid-cols-1 max-w-sm mx-auto' :
                                                        topThree.length === 2 ? 'md:grid-cols-2 max-w-2xl mx-auto' :
                                                        'md:grid-cols-3'
                                                    }`}>
                                                        {podiumOrder.map((u) => {
                                                            const m = u.metrics || {};
                                                            const isFirst = u.rank === 1;
                                                            const isSecond = u.rank === 2;
                                                            const cardStyle = isFirst
                                                                ? 'from-amber-400/[0.14] via-amber-500/[0.05] to-dark-lighter border-amber-400/35 shadow-[0_14px_40px_rgba(245,158,11,0.12)] md:-mt-4 md:py-7'
                                                                : isSecond
                                                                    ? 'from-slate-300/[0.11] via-slate-400/[0.04] to-dark-lighter border-slate-300/25'
                                                                    : 'from-orange-400/[0.11] via-orange-500/[0.04] to-dark-lighter border-orange-400/25';
                                                            const ringStyle = isFirst
                                                                ? 'ring-2 ring-amber-400/80 shadow-[0_8px_24px_rgba(245,158,11,0.25)]'
                                                                : isSecond
                                                                    ? 'ring-2 ring-slate-300/60'
                                                                    : 'ring-2 ring-orange-400/60';
                                                            const badgeBg = isFirst
                                                                ? 'bg-amber-400 text-slate-950'
                                                                : isSecond
                                                                    ? 'bg-slate-200 text-slate-950'
                                                                    : 'bg-orange-400 text-slate-950';
                                                            const tStyle = ADMIN_TIER_STYLES[u.tier?.id] || ADMIN_TIER_STYLES.bronze;

                                                            return (
                                                                <div
                                                                    key={u.user_id}
                                                                    onClick={() => openUserDetail(u.user_id)}
                                                                    className={`group cursor-pointer rounded-3xl bg-gradient-to-b ${cardStyle} border p-5 flex flex-col items-center text-center transition-all duration-300 hover:-translate-y-1`}
                                                                >
                                                                    <div className="h-5 mb-1 flex items-center justify-center">
                                                                        {isFirst ? (
                                                                            <Crown size={20} className="text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
                                                                        ) : (
                                                                            <span className="text-[10px] font-bold text-slate-500">نفر {u.rank === 2 ? 'دوم' : 'سوم'}</span>
                                                                        )}
                                                                    </div>

                                                                    <div className="relative mb-3.5">
                                                                        <AdminUserAvatar
                                                                            src={u.avatar_url}
                                                                            name={u.full_name}
                                                                            sizeClass={isFirst ? 'w-20 h-20' : 'w-16 h-16'}
                                                                            radiusClass="rounded-3xl"
                                                                            textClass={isFirst ? 'text-xl' : 'text-lg'}
                                                                            ringClass={ringStyle}
                                                                        />
                                                                        <span className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-black shadow-md ${badgeBg}`}>
                                                                            #{u.rank}
                                                                        </span>
                                                                    </div>

                                                                    <h3 className="text-sm font-extrabold text-white mt-2 truncate max-w-full group-hover:text-primary transition-colors">
                                                                        {u.full_name}
                                                                    </h3>
                                                                    <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-full">
                                                                        @{u.username}{u.department ? ` · ${u.department}` : ''}
                                                                    </p>

                                                                    <div className="mt-2.5 flex items-center gap-1.5 flex-wrap justify-center">
                                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${tStyle}`}>
                                                                            سطح {u.level} · {u.tier?.label}
                                                                        </span>
                                                                    </div>

                                                                    <div className="mt-3.5 flex items-baseline gap-1">
                                                                        <span className={`font-black text-amber-400 ${isFirst ? 'text-2xl' : 'text-xl'}`}>
                                                                            {u.total_xp.toLocaleString('fa-IR')}
                                                                        </span>
                                                                        <span className="text-[10px] font-bold text-slate-500">XP</span>
                                                                    </div>

                                                                    <div className="w-full grid grid-cols-4 gap-1.5 mt-4 pt-3.5 border-t border-white/[0.06] text-center">
                                                                        <div>
                                                                            <div className="text-[11px] font-extrabold text-white">{m.completed_sessions || 0}</div>
                                                                            <div className="text-[9px] text-slate-500">جلسه</div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-extrabold text-emerald-400">{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</div>
                                                                            <div className="text-[9px] text-slate-500">آزمون</div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-extrabold text-orange-400">{m.current_streak || 0}</div>
                                                                            <div className="text-[9px] text-slate-500">استریک</div>
                                                                        </div>
                                                                        <div>
                                                                            <div className="text-[11px] font-extrabold text-sky-400">{m.study_minutes || 0}</div>
                                                                            <div className="text-[9px] text-slate-500">دقیقه</div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* Complete Ranking Table */}
                                                <div className="rounded-3xl bg-dark-lighter/90 border border-white/[0.06] overflow-hidden">
                                                    <div className="px-5 py-3.5 border-b border-white/[0.05] flex items-center justify-between">
                                                        <h3 className="text-sm font-extrabold text-white">جدول کامل رتبه‌بندی</h3>
                                                        <span className="text-[11px] text-slate-500">برای مشاهده تحلیل کامل روی هر کاربر کلیک کنید</span>
                                                    </div>

                                                    {/* Desktop Column Headers */}
                                                    <div className="hidden lg:grid lg:grid-cols-12 items-center gap-3 px-5 py-2.5 bg-white/[0.015] border-b border-white/[0.04] text-[10px] font-bold text-slate-500">
                                                        <div className="col-span-4">رتبه / کاربر</div>
                                                        <div className="col-span-1 text-center">جلسات</div>
                                                        <div className="col-span-1 text-center">آزمون</div>
                                                        <div className="col-span-1 text-center">چت بلو</div>
                                                        <div className="col-span-1 text-center">مطالعه</div>
                                                        <div className="col-span-1 text-center">استریک</div>
                                                        <div className="col-span-1 text-center">رشد</div>
                                                        <div className="col-span-2 text-left pl-1">امتیاز کل</div>
                                                    </div>

                                                    <div className="divide-y divide-white/[0.04]">
                                                        {users.map((u) => {
                                                            const m = u.metrics || {};
                                                            const isActive7d = m.weekly_minutes > 0;
                                                            const tStyle = ADMIN_TIER_STYLES[u.tier?.id] || ADMIN_TIER_STYLES.bronze;
                                                            const xpPct = Math.max(4, Math.min(100, Math.round((u.total_xp / maxXp) * 100)));
                                                            return (
                                                                <div
                                                                    key={u.user_id}
                                                                    onClick={() => openUserDetail(u.user_id)}
                                                                    className="px-5 py-3.5 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 hover:bg-white/[0.03] cursor-pointer transition-colors group"
                                                                >
                                                                    {/* Rank + Avatar + Identity */}
                                                                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                                                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                                                            u.rank === 1 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35' :
                                                                            u.rank === 2 ? 'bg-slate-300/15 text-slate-200 border border-slate-300/25' :
                                                                            u.rank === 3 ? 'bg-orange-400/15 text-orange-300 border border-orange-400/25' :
                                                                            'bg-white/[0.04] text-slate-400'
                                                                        }`}>
                                                                            {u.rank === 1 ? <Crown size={14} /> : u.rank}
                                                                        </div>

                                                                        <div className="relative shrink-0">
                                                                            <AdminUserAvatar
                                                                                src={u.avatar_url}
                                                                                name={u.full_name}
                                                                                sizeClass="w-10 h-10"
                                                                                radiusClass="rounded-2xl"
                                                                                textClass="text-xs"
                                                                                ringClass={
                                                                                    u.rank === 1 ? 'ring-1 ring-amber-400/50' :
                                                                                    u.rank === 2 ? 'ring-1 ring-slate-300/40' :
                                                                                    u.rank === 3 ? 'ring-1 ring-orange-400/40' :
                                                                                    'ring-1 ring-white/10'
                                                                                }
                                                                            />
                                                                            <span
                                                                                title={isActive7d ? 'فعال در ۷ روز اخیر' : 'بدون فعالیت در ۷ روز اخیر'}
                                                                                className={`absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full border-2 border-dark-lighter ${isActive7d ? 'bg-emerald-400' : 'bg-slate-600'}`}
                                                                            />
                                                                        </div>

                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                                <span className="text-sm font-bold text-white truncate group-hover:text-primary transition-colors">{u.full_name}</span>
                                                                                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${tStyle}`}>
                                                                                    سطح {u.level}
                                                                                </span>
                                                                                {u.badges && u.badges.length > 0 && (
                                                                                    <span
                                                                                        title={u.badges.map(b => b.title).join('، ')}
                                                                                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-400/90"
                                                                                    >
                                                                                        <Star size={10} />
                                                                                        {u.badges.length}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate mt-0.5">
                                                                                <span>@{u.username}</span>
                                                                                {u.department && <span>· {u.department}</span>}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    {/* Complete Metrics (Desktop columns) */}
                                                                    <div className="hidden lg:block lg:col-span-1 text-center text-xs">
                                                                        <span className="font-bold text-white">{m.completed_sessions}</span>
                                                                        <span className="text-slate-600 text-[10px]">/{m.total_sessions || 0}</span>
                                                                    </div>
                                                                    <div className="hidden lg:block lg:col-span-1 text-center text-xs font-bold">
                                                                        {m.avg_quiz_score !== null ? (
                                                                            <span className={m.avg_quiz_score >= 85 ? 'text-emerald-400' : m.avg_quiz_score >= 70 ? 'text-sky-300' : 'text-amber-300'}>
                                                                                {m.avg_quiz_score}%
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-slate-600">—</span>
                                                                        )}
                                                                    </div>
                                                                    <div className="hidden lg:block lg:col-span-1 text-center text-xs text-slate-300 font-semibold">
                                                                        {m.coach_messages || 0}
                                                                    </div>
                                                                    <div className="hidden lg:block lg:col-span-1 text-center text-xs text-sky-300/90 font-semibold">
                                                                        {m.study_minutes || 0}<span className="text-[10px] text-slate-500 mr-0.5">د</span>
                                                                    </div>
                                                                    <div className="hidden lg:flex lg:col-span-1 items-center justify-center gap-1 text-xs font-bold text-orange-400">
                                                                        <Flame size={12} />
                                                                        <span>{m.current_streak || 0}</span>
                                                                    </div>
                                                                    <div className="hidden lg:block lg:col-span-1 text-center text-[11px] font-bold">
                                                                        <span className={m.growth_pct > 0 ? 'text-emerald-400' : m.growth_pct < 0 ? 'text-rose-400' : 'text-slate-500'}>
                                                                            {m.growth_pct > 0 ? `+${m.growth_pct}%` : `${m.growth_pct || 0}%`}
                                                                        </span>
                                                                    </div>

                                                                    {/* Mobile compact metrics + XP */}
                                                                    <div className="flex lg:hidden items-center justify-between gap-2 text-[11px] text-slate-400 pr-11">
                                                                        <div className="flex items-center gap-3 flex-wrap">
                                                                            <span className="flex items-center gap-1"><CheckCircle size={11} className="text-emerald-400" />{m.completed_sessions}</span>
                                                                            <span className="flex items-center gap-1"><Award size={11} className="text-amber-400" />{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</span>
                                                                            <span className="flex items-center gap-1"><Bot size={11} className="text-primary" />{m.coach_messages || 0}</span>
                                                                            <span className="flex items-center gap-1"><Clock size={11} className="text-sky-400" />{m.study_minutes || 0}د</span>
                                                                            <span className="flex items-center gap-1"><Flame size={11} className="text-orange-400" />{m.current_streak || 0}</span>
                                                                        </div>
                                                                        <span className="font-black text-amber-400 text-xs shrink-0">{u.total_xp.toLocaleString('fa-IR')} XP</span>
                                                                    </div>

                                                                    {/* Desktop XP + Relative Bar */}
                                                                    <div className="hidden lg:flex lg:col-span-2 flex-col items-end gap-1.5 pl-1">
                                                                        <div className="text-sm font-black text-amber-400 leading-none">
                                                                            {u.total_xp.toLocaleString('fa-IR')} <span className="text-[10px] font-semibold text-slate-500">XP</span>
                                                                        </div>
                                                                        <div className="w-24 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                                                                            <div
                                                                                className={`h-full rounded-full ${u.rank === 1 ? 'bg-gradient-to-l from-amber-400 to-orange-500' : 'bg-gradient-to-l from-primary to-indigo-400'}`}
                                                                                style={{ width: `${xpPct}%` }}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* ── 4. SPECIAL COURSES ── */}
                            {activeTab === 'courses' && isBrowsingGlobal && (
                                <GlobalCoursesView
                                    adminMode={true}
                                    onBack={() => setIsBrowsingGlobal(false)}
                                    onSelectForAdmin={handleImportGlobalCourse}
                                    importedSourceIds={importedSourceIds}
                                    showToast={showToast}
                                    backLabel="بازگشت به دوره‌های اختصاصی"
                                />
                            )}
                            {activeTab === 'courses' && !isBrowsingGlobal && previewCourse && (
                                <AdminCoursePreview
                                    course={previewCourse}
                                    totalUsersCount={users.length}
                                    onBack={() => setPreviewCourseId(null)}
                                    onAssign={() => setAssignCourseModalTarget(previewCourse)}
                                    showToast={showToast}
                                />
                            )}
                            {activeTab === 'courses' && !isBrowsingGlobal && !previewCourse && (
                                <div className="space-y-5 animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div>
                                            <h1 className="text-2xl font-extrabold text-white tracking-tight">دوره‌های اختصاصی</h1>
                                            <p className="text-xs text-slate-400 mt-1">دوره بسازید یا از دوره‌های عمومی انتخاب کنید و به کاربران تخصیص دهید</p>
                                        </div>
                                        <div className="relative" ref={newCourseMenuRef}>
                                            <button
                                                type="button"
                                                onClick={() => setIsNewCourseMenuOpen(o => !o)}
                                                className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-2 shadow-[0_4px_18px_rgba(168,85,247,0.3)] transition-all"
                                            >
                                                <Sparkles size={15} />
                                                <span>افزودن دوره جدید</span>
                                            </button>
                                            {isNewCourseMenuOpen && (
                                                <div className="absolute left-0 top-full mt-2 z-50 min-w-[235px] bg-[#1a1525] border border-purple-500/20 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.55)] overflow-hidden backdrop-blur-md animate-in fade-in zoom-in-95 duration-150">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setIsNewCourseMenuOpen(false); setIsBrowsingGlobal(true); }}
                                                        className="w-full text-right px-4 py-3 flex items-center gap-3 text-slate-200 hover:bg-indigo-500/10 hover:text-indigo-300 transition-colors"
                                                    >
                                                        <Globe size={16} className="text-indigo-400 shrink-0" />
                                                        <span className="flex flex-col items-start">
                                                            <span className="text-xs font-bold">انتخاب از دوره‌های عمومی</span>
                                                            <span className="text-[10px] opacity-60">جستجو و افزودن از کاتالوگ عمومی</span>
                                                        </span>
                                                    </button>
                                                    <div className="relative group/lock">
                                                        <button
                                                            type="button"
                                                            onClick={() => { if (!isAmir) return; setIsNewCourseMenuOpen(false); onOpenChatModal(); }}
                                                            title={!isAmir ? 'ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.' : undefined}
                                                            className={`w-full text-right px-4 py-3 flex items-center justify-between gap-2 border-t border-purple-500/10 transition-colors ${!isAmir ? 'text-slate-500 opacity-60 cursor-not-allowed' : 'text-slate-200 hover:bg-primary/10 hover:text-primary'}`}
                                                        >
                                                            <span className="flex items-center gap-3">
                                                                <Sparkles size={16} className={!isAmir ? 'text-slate-500 shrink-0' : 'text-primary shrink-0'} />
                                                                <span className="flex flex-col items-start">
                                                                    <span className="text-xs font-bold">ساخت هوشمند</span>
                                                                    <span className="text-[10px] opacity-60">با هوش مصنوعی بلو</span>
                                                                </span>
                                                            </span>
                                                            {!isAmir && <Lock size={12} className="text-amber-400 shrink-0" />}
                                                        </button>
                                                        {!isAmir && (
                                                            <div className="pointer-events-none opacity-0 invisible group-hover/lock:opacity-100 group-hover/lock:visible transition-all duration-150 px-3 py-1.5 bg-[#151220] border-t border-amber-500/20 text-[10px] text-amber-200 font-semibold">
                                                                فعلاً در دسترس نیست و به‌زودی فعال می‌شود.
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative group/lock">
                                                        <button
                                                            type="button"
                                                            onClick={() => { if (!isAmir) return; setIsNewCourseMenuOpen(false); onOpenSourceCourseModal(); }}
                                                            title={!isAmir ? 'ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.' : undefined}
                                                            className={`w-full text-right px-4 py-3 flex items-center justify-between gap-2 border-t border-purple-500/10 transition-colors ${!isAmir ? 'text-slate-500 opacity-60 cursor-not-allowed' : 'text-slate-200 hover:bg-emerald-500/10 hover:text-emerald-300'}`}
                                                        >
                                                            <span className="flex items-center gap-3">
                                                                <FileText size={16} className={!isAmir ? 'text-slate-500 shrink-0' : 'text-emerald-400 shrink-0'} />
                                                                <span className="flex flex-col items-start">
                                                                    <span className="text-xs font-bold">از فایل / جزوه</span>
                                                                    <span className="text-[10px] opacity-60">PDF، Word، متن یا جزوه</span>
                                                                </span>
                                                            </span>
                                                            {!isAmir && <Lock size={12} className="text-amber-400 shrink-0" />}
                                                        </button>
                                                        {!isAmir && (
                                                            <div className="pointer-events-none opacity-0 invisible group-hover/lock:opacity-100 group-hover/lock:visible transition-all duration-150 px-3 py-1.5 bg-[#151220] border-t border-amber-500/20 text-[10px] text-amber-200 font-semibold">
                                                                فعلاً در دسترس نیست و به‌زودی فعال می‌شود.
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="relative group/lock">
                                                        <button
                                                            type="button"
                                                            onClick={() => { if (!isAmir) return; setIsNewCourseMenuOpen(false); onOpenCourseCreateModal(); }}
                                                            title={!isAmir ? 'ساخت دوره جدید فعلاً در دسترس نیست و به‌زودی فعال می‌شود.' : undefined}
                                                            className={`w-full text-right px-4 py-3 flex items-center justify-between gap-2 border-t border-purple-500/10 transition-colors ${!isAmir ? 'text-slate-500 opacity-60 cursor-not-allowed' : 'text-slate-200 hover:bg-white/5 hover:text-white'}`}
                                                        >
                                                            <span className="flex items-center gap-3">
                                                                <Edit2 size={16} className={!isAmir ? 'text-slate-500 shrink-0' : 'text-slate-300 shrink-0'} />
                                                                <span className="flex flex-col items-start">
                                                                    <span className="text-xs font-bold">ساخت دستی</span>
                                                                    <span className="text-[10px] opacity-60">وارد کردن سرفصل‌ها توسط خودتان</span>
                                                                </span>
                                                            </span>
                                                            {!isAmir && <Lock size={12} className="text-amber-400 shrink-0" />}
                                                        </button>
                                                        {!isAmir && (
                                                            <div className="pointer-events-none opacity-0 invisible group-hover/lock:opacity-100 group-hover/lock:visible transition-all duration-150 px-3 py-1.5 bg-[#151220] border-t border-amber-500/20 text-[10px] text-amber-200 font-semibold">
                                                                فعلاً در دسترس نیست و به‌زودی فعال می‌شود.
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {adminCourses.length === 0 ? (
                                        <div className="rounded-3xl bg-dark-lighter/60 border border-dashed border-white/10 py-16 text-center text-xs text-slate-400">
                                            هنوز دوره اختصاصی نساخته‌اید. از دکمه‌های بالا یک دوره ایجاد و به کاربران تخصیص دهید.
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {adminCourses.map(c => {
                                                const cc = getCourseColor(c.color);
                                                const totalUsersCount = users.length;
                                                const assignPct = totalUsersCount > 0 ? Math.min(100, Math.round(((c.assigned_count || 0) / totalUsersCount) * 100)) : 0;
                                                const allAssigned = totalUsersCount > 0 && c.assigned_count >= totalUsersCount;
                                                return (
                                                    <div
                                                        key={c.id}
                                                        onClick={() => setPreviewCourseId(c.id)}
                                                        className={`h-full flex flex-col bg-dark-lighter border ${cc.classes.border} p-6 rounded-[2rem] cursor-pointer ${cc.classes.hoverBorder} transition-all duration-300 group relative shadow-lg shadow-black/20 ${cc.classes.shadowHover}`}
                                                    >
                                                        {c.cover_image && (
                                                            <div className="w-full h-32 md:h-36 rounded-[1.5rem] mb-4 overflow-hidden relative shadow-inner shrink-0">
                                                                <img
                                                                    src={c.cover_image}
                                                                    alt={c.title}
                                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                                                                />
                                                                <div className="absolute inset-0 bg-gradient-to-t from-dark-lighter via-dark-lighter/20 to-transparent" />
                                                                <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1 bg-black/50 border border-amber-400/30 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-300 shadow-sm">
                                                                    <Shield size={11} /> {c.source_course_id ? 'دوره عمومی' : 'دوره اختصاصی'}
                                                                </div>
                                                            </div>
                                                        )}
                                                        {!c.cover_image && (
                                                            <div className="mb-2 flex items-center gap-1.5">
                                                                <span className="inline-flex items-center gap-1 bg-amber-500/15 border border-amber-400/25 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-amber-300">
                                                                    <Shield size={10} /> {c.source_course_id ? 'دوره عمومی' : 'دوره اختصاصی'}
                                                                </span>
                                                            </div>
                                                        )}

                                                        <div className="flex justify-between items-start gap-2 mb-4 flex-1">
                                                            <h3 className={`text-lg font-bold leading-snug line-clamp-2 ${cc.classes.hoverText} transition-colors pr-1 text-slate-100 flex-1 ${isEnglish(c.short_title || c.title) ? 'ltr-content' : ''}`}>
                                                                {c.short_title || c.title}
                                                            </h3>
                                                            <Trophy
                                                                className={allAssigned ? 'text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)] shrink-0' : 'text-slate-600 shrink-0'}
                                                                size={22}
                                                            />
                                                        </div>

                                                        <div className="mt-auto">
                                                            <div className="w-full bg-dark-lightest/50 h-2 rounded-full overflow-hidden shadow-inner">
                                                                <div
                                                                    className={`bg-gradient-to-r ${cc.classes.from} ${cc.classes.to} h-full transition-all duration-700 ease-out ${cc.classes.dropShadow}`}
                                                                    style={{ width: `${assignPct}%` }}
                                                                />
                                                            </div>
                                                            <div className="flex justify-between items-center mt-3 pr-1 gap-2">
                                                                <p className="text-xs text-slate-400 font-medium truncate">
                                                                    تخصیص به <strong className="text-slate-200">{c.assigned_count}</strong>{totalUsersCount > 0 ? ` از ${totalUsersCount}` : ''} کاربر
                                                                </p>
                                                                <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium shrink-0">
                                                                    {c.level && <span className="flex items-center gap-1"><BarChart size={12} /> {c.level}</span>}
                                                                    <span className="flex items-center gap-1"><BookOpen size={12} /> {c.sessions} درس</span>
                                                                </div>
                                                            </div>
                                                            <div className="mt-3 pt-3 border-t border-white/[0.05] flex items-center justify-between">
                                                                <span className="text-[11px] font-bold text-slate-400">{assignPct}% پوشش کاربران</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); setAssignCourseModalTarget(c); }}
                                                                    className={`px-3.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-primary/25 border border-white/[0.08] hover:border-primary/40 text-xs font-bold text-slate-100 hover:text-white transition-all`}
                                                                >
                                                                    تخصیص دوره
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ── 5. ADMIN SETTINGS ── */}
                            {activeTab === 'settings' && overview && (
                                <div className="space-y-6 max-w-2xl animate-in fade-in duration-300">
                                    <div>
                                        <h1 className="text-2xl font-extrabold text-white tracking-tight">تنظیمات سازمان</h1>
                                        <p className="text-xs text-slate-400 mt-1">مدیریت مشخصات سازمان و تنظیمات هوش مصنوعی برای ساخت دوره‌های اختصاصی</p>
                                    </div>

                                    <form onSubmit={handleSaveOrgName} className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-6 space-y-4">
                                        <h3 className="text-sm font-bold text-white">اطلاعات سازمان</h3>
                                        <div>
                                            <label className="block text-xs text-slate-400 mb-1.5">نام شرکت، سازمان یا آموزشگاه</label>
                                            <input
                                                type="text" value={orgNameDraft} onChange={e => setOrgNameDraft(e.target.value)}
                                                className="w-full bg-dark/60 border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between rounded-2xl bg-white/[0.025] border border-white/[0.05] px-4 py-3 text-xs">
                                            <span className="text-slate-400">شناسه اتصال کاربران هنگام ثبت‌نام:</span>
                                            <button type="button" onClick={copyInviteCode} className="flex items-center gap-2 font-bold text-primary hover:underline" dir="ltr">
                                                <span>{overview.admin_username}</span>
                                                <Copy size={13} />
                                            </button>
                                        </div>
                                        <button type="submit" disabled={savingOrg} className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold disabled:opacity-50">
                                            {savingOrg ? 'در حال ذخیره...' : 'ذخیره نام سازمان'}
                                        </button>
                                    </form>

                                    {settings && setSettings && onSaveSettings && (
                                        !isAmir ? (
                                            <div className="relative group/lock rounded-3xl bg-dark-lighter/60 border border-white/[0.06] p-6 opacity-65 cursor-not-allowed flex items-center justify-between gap-3">
                                                <div>
                                                    <h3 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                                                        <Lock size={14} className="text-amber-400" />
                                                        <span>تنظیمات هوش مصنوعی و مدل‌ها</span>
                                                    </h3>
                                                    <p className="text-[11px] text-slate-400 mt-1">این بخش فعلاً در دسترس نیست و به‌زودی فعال می‌شود.</p>
                                                </div>
                                            </div>
                                        ) : (
                                            <form onSubmit={onSaveSettings} className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-6 space-y-4">
                                                <h3 className="text-sm font-bold text-white">کلید هوش مصنوعی (اختیاری)</h3>
                                                <p className="text-[11px] text-slate-400 leading-relaxed">برای تولید دوره‌های اختصاصی با هوش مصنوعی؛ در صورت خالی بودن از کلید پیش‌فرض سرور استفاده می‌شود.</p>
                                                <div>
                                                    <label className="block text-xs text-slate-400 mb-1.5">API Key</label>
                                                    <input
                                                        type="password" dir="ltr"
                                                        value={settings.google_api_key || ''}
                                                        onChange={e => setSettings(s => ({ ...s, google_api_key: e.target.value }))}
                                                        placeholder="sk-..."
                                                        className="w-full bg-dark/60 border border-white/[0.08] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                                    />
                                                </div>
                                                <button type="submit" disabled={settingsSaving} className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold disabled:opacity-50">
                                                    {settingsSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات هوش مصنوعی'}
                                                </button>
                                            </form>
                                        )
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>

            {isAddModalOpen && (
                <AddUserModal
                    onClose={() => setIsAddModalOpen(false)}
                    onSuccess={loadAdminData}
                    showToast={showToast}
                />
            )}
            {assignCourseModalTarget && (
                <AssignCourseModal
                    course={assignCourseModalTarget}
                    users={users}
                    onClose={() => setAssignCourseModalTarget(null)}
                    onAssigned={loadAdminData}
                    showToast={showToast}
                />
            )}
        </div>
    );
}

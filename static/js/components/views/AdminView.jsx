const { useState, useEffect, useMemo } = React;
const {
    Shield, Users, Trophy, BookOpen, UserPlus, Search,
    Sparkles, FileText, Edit2, Trash2, Copy, CheckCircle,
    Award, Flame, Clock, Bot, TrendingUp, ChevronRight,
    X, Loader2, Crown, Settings, RefreshCw, Layout, Globe, Lock
} = window.Icons;

const AdminChart = window.ReactApexChart;

function adminInitials(name) {
    const clean = (name || '?').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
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
                                    placeholder="مثال: فنی، فروش، کلاس..."
                                    className="w-full bg-dark-lightest/50 border border-white/[0.06] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                />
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
                        <input value={editForm.department} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} className="w-full bg-dark/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white" />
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
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [assignCourseModalTarget, setAssignCourseModalTarget] = useState(null);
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

    const departments = useMemo(() => {
        const set = new Set();
        users.forEach(u => { if (u.department) set.add(u.department); });
        return Array.from(set);
    }, [users]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return users.filter(u => {
            if (selectedDept !== 'all' && (u.department || '') !== selectedDept) return false;
            if (!q) return true;
            return (u.full_name || '').toLowerCase().includes(q)
                || (u.username || '').toLowerCase().includes(q)
                || (u.department || '').toLowerCase().includes(q);
        });
    }, [users, searchQuery, selectedDept]);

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
        setIsBrowsingGlobal(false);
        setActiveTab(tab);
    };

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
                                                    <div className="space-y-2">
                                                        {Object.entries(overview.departments).map(([dept, count]) => (
                                                            <div key={dept} className="flex items-center justify-between text-xs">
                                                                <span className="text-slate-400 truncate">{dept}</span>
                                                                <span className="font-bold text-white">{count} نفر</span>
                                                            </div>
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

                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <div className="relative flex-1">
                                            <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                                            <input
                                                type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                                placeholder="جستجو بر اساس نام، نام کاربری یا دپارتمان..."
                                                className="w-full bg-dark-lighter border border-white/[0.06] rounded-2xl pr-10 pl-4 py-2.5 text-xs text-white focus:outline-none focus:border-primary/40"
                                            />
                                        </div>
                                        {departments.length > 0 && (
                                            <select
                                                value={selectedDept} onChange={e => setSelectedDept(e.target.value)}
                                                className="bg-dark-lighter border border-white/[0.06] rounded-2xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none"
                                            >
                                                <option value="all">همه دپارتمان‌ها</option>
                                                {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        )}
                                    </div>

                                    {filteredUsers.length === 0 ? (
                                        <div className="rounded-3xl bg-dark-lighter/60 border border-dashed border-white/10 py-16 text-center space-y-3">
                                            <Users size={32} className="text-slate-600 mx-auto" />
                                            <p className="text-sm font-bold text-slate-300">هنوز کاربری در این لیست نیست</p>
                                            <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 rounded-xl bg-primary/20 text-primary text-xs font-bold">+ افزودن اولین کاربر</button>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {filteredUsers.map(u => {
                                                const m = u.metrics;
                                                return (
                                                    <div
                                                        key={u.user_id}
                                                        onClick={() => setSelectedUserId(u.user_id)}
                                                        className="group cursor-pointer rounded-3xl bg-dark-lighter/90 hover:bg-dark-lighter border border-white/[0.06] hover:border-primary/40 p-5 transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-4"
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="flex items-center gap-3 min-w-0">
                                                                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/25 to-indigo-500/20 border border-primary/25 flex items-center justify-center text-sm font-extrabold text-purple-200 shrink-0">
                                                                    {adminInitials(u.full_name)}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <h3 className="text-sm font-extrabold text-white truncate group-hover:text-primary transition-colors">{u.full_name}</h3>
                                                                    <p className="text-[11px] text-slate-500 truncate">@{u.username}{u.department ? ` · ${u.department}` : ''}</p>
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
                            {activeTab === 'leaderboard' && (
                                <div className="space-y-5 animate-in fade-in duration-300">
                                    <div>
                                        <h1 className="text-2xl font-extrabold text-white tracking-tight">رتبه‌بندی کاربران</h1>
                                        <p className="text-xs text-slate-400 mt-1">مقایسه عملکرد کاربران بر اساس آزمون، جلسات تکمیل‌شده، تعامل با مربی و تداوم مطالعه</p>
                                    </div>
                                    <div className="rounded-3xl bg-dark-lighter border border-white/[0.06] overflow-hidden">
                                        {users.length === 0 ? (
                                            <div className="py-16 text-center text-xs text-slate-500">کاربری برای رتبه‌بندی ثبت نشده است.</div>
                                        ) : (
                                            <div className="divide-y divide-white/[0.04]">
                                                {users.map(u => (
                                                    <div key={u.user_id} onClick={() => openUserDetail(u.user_id)} className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.03] cursor-pointer transition-colors">
                                                        <div className="flex items-center gap-3.5 min-w-0">
                                                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                                                u.rank === 1 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30' :
                                                                u.rank === 2 ? 'bg-slate-300/15 text-slate-200' :
                                                                u.rank === 3 ? 'bg-orange-400/15 text-orange-300' :
                                                                'bg-white/[0.04] text-slate-400'
                                                            }`}>
                                                                {u.rank === 1 ? <Crown size={15} /> : u.rank}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="text-sm font-bold text-white truncate">{u.full_name}</div>
                                                                <div className="text-[11px] text-slate-500">@{u.username}{u.department ? ` · ${u.department}` : ''} · سطح {u.level}</div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-5 shrink-0 text-xs">
                                                            <span className="hidden sm:inline text-slate-400">{u.metrics.completed_sessions} جلسه</span>
                                                            <span className="hidden md:inline text-emerald-400">{u.metrics.avg_quiz_score !== null ? `${u.metrics.avg_quiz_score}% آزمون` : '—'}</span>
                                                            <span className="hidden md:inline text-slate-400">{u.metrics.coach_messages} چت بلو</span>
                                                            <span className="font-black text-amber-400 min-w-[74px] text-left">{u.total_xp.toLocaleString('fa-IR')} XP</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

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
                            {activeTab === 'courses' && !isBrowsingGlobal && (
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
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {adminCourses.map(c => (
                                                <div key={c.id} className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 flex flex-col justify-between gap-4">
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-2">
                                                            <span className="px-2.5 py-0.5 rounded-lg bg-primary/15 text-primary text-[10px] font-bold">{c.level || 'اختصاصی'}</span>
                                                            <span className="text-[11px] text-slate-400">{c.sessions} جلسه</span>
                                                        </div>
                                                        <h4 className="text-sm font-extrabold text-white line-clamp-2">{c.title}</h4>
                                                        {c.description && <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{c.description}</p>}
                                                    </div>
                                                    <div className="flex items-center justify-between pt-3 border-t border-white/[0.05]">
                                                        <span className="text-[11px] text-emerald-400 font-bold">تخصیص به {c.assigned_count} کاربر</span>
                                                        <button onClick={() => setAssignCourseModalTarget(c)} className="px-3.5 py-1.5 rounded-xl bg-primary/20 hover:bg-primary/30 text-primary text-xs font-bold">
                                                            تخصیص
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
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

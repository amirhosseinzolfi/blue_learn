const { useState, useEffect, useMemo } = React;
const {
    Shield, Users, Trophy, BookOpen, UserPlus, Search,
    Sparkles, FileText, Edit2, Trash2, Copy, CheckCircle,
    Award, Flame, Clock, Bot, TrendingUp, ChevronRight,
    X, Loader2, Crown, Star, Target, RefreshCw
} = window.Icons;

const AdminChart = window.ReactApexChart;

function adminInitials(name) {
    const clean = (name || '?').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
}

// ─── Add / Attach User Modal ───────────────────────────────────────────────
function AddUserModal({ onClose, onSuccess, showToast }) {
    const [mode, setMode] = useState('create'); // create | attach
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
            showToast(mode === 'create' ? 'کاربر جدید ساخته و به سازمان شما اضافه شد.' : 'کاربر با موفقیت به سازمان شما متصل شد.');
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
                        <span>افزودن کاربر به سازمان / کلاس</span>
                    </h3>
                    <button onClick={onClose} className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/5"><X size={18} /></button>
                </div>

                {/* Mode tabs */}
                <div className="grid grid-cols-2 gap-1.5 bg-dark/60 p-1 rounded-2xl border border-white/[0.05] mb-5">
                    <button
                        type="button"
                        onClick={() => { setMode('create'); setError(''); }}
                        className={`py-2 rounded-xl text-xs font-bold transition-all ${mode === 'create' ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                    >
                        ساخت حساب کاربری جدید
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
                                    placeholder="مثال: فنی، فروش، کلاس دهم..."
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
                            نام کاربری یکی از کاربران موجود در پلتفرم را وارد کنید تا بدون تغییر رمز عبور به لیست کاربران شما متصل شود.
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
            showToast(`دوره «${course.title}» با موفقیت به ${res.assigned_count} کاربر تخصیص داده شد.`);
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
                showToast('دوره اختصاصی با موفقیت به این کاربر اضافه شد.');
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
            : 'آیا می‌خواهید این کاربر از سازمان شما جدا شود؟ (حساب او حفظ می‌شود)';
        if (!confirm(msg)) return;
        try {
            await api.removeAdminUser(userId, permanent);
            showToast(permanent ? 'کاربر به طور کامل حذف شد.' : 'کاربر از لیست سازمان جدا شد.');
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
                <span className="text-xs">در حال بارگذاری پروفایل و تحلیل یادگیری کاربر...</span>
            </div>
        );
    }

    const { summary, cohort_size, profile, cognitive_profile, knowledge_nodes, courses, activity_30d, recent_quizzes } = detail;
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
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] text-xs font-bold text-slate-300 hover:text-white hover:border-white/15 transition-all"
                >
                    <ChevronRight size={15} />
                    <span>بازگشت به لیست کاربران</span>
                </button>
                <div className="flex items-center gap-2">
                    <button onClick={() => setEditing(v => !v)} className="px-3 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] text-xs font-bold text-slate-300 hover:text-primary flex items-center gap-1.5">
                        <Edit2 size={13} />
                        <span>ویرایش</span>
                    </button>
                    <button onClick={() => handleRemove(false)} className="px-3 py-2 rounded-xl bg-dark-lighter border border-amber-500/20 text-xs font-bold text-amber-300 hover:bg-amber-500/10">
                        قطع اتصال
                    </button>
                    <button onClick={() => handleRemove(true)} className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-bold text-rose-300 hover:bg-rose-500/20 flex items-center gap-1">
                        <Trash2 size={13} />
                        <span>حذف کاربر</span>
                    </button>
                </div>
            </div>

            {/* Inline Edit Form */}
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

            {/* Profile Header Card */}
            <div className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white text-xl font-extrabold shrink-0">
                        {adminInitials(summary.full_name)}
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-xl font-extrabold text-white">{summary.full_name}</h2>
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[11px] font-bold">
                                رتبه #{summary.rank || '—'} از {cohort_size}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/25 text-purple-200 text-[11px] font-bold">
                                سطح {summary.level} · {summary.tier?.label}
                            </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1.5 flex-wrap">
                            <span>@{summary.username}</span>
                            {profile?.department && <span>· {profile.department}</span>}
                            {profile?.education_level && <span>· {profile.education_level}</span>}
                            {profile?.age && <span>· {profile.age} سال</span>}
                        </div>
                    </div>
                </div>

                {/* Quick assign special course to this user */}
                {adminCourses.length > 0 && (
                    <div className="flex items-center gap-2 bg-dark/50 p-2 rounded-2xl border border-white/[0.05]">
                        <select
                            value={assigningCourseId}
                            onChange={e => setAssigningCourseId(e.target.value)}
                            className="bg-transparent text-xs text-slate-200 px-2 py-1.5 focus:outline-none max-w-[200px]"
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
                            {assigning ? '...' : 'ارسال دوره'}
                        </button>
                    </div>
                )}
            </div>

            {/* 4 Key Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>امتیاز کل (XP)</span><Trophy size={15} className="text-amber-400" /></div>
                    <div className="text-2xl font-black text-amber-400 mt-1">{summary.total_xp.toLocaleString('fa-IR')}</div>
                    <div className="text-[11px] text-slate-500 mt-1">استریک فعلی: {m.current_streak} روز</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>جلسات تکمیل‌شده</span><CheckCircle size={15} className="text-emerald-400" /></div>
                    <div className="text-2xl font-black text-white mt-1">{m.completed_sessions} <span className="text-xs font-normal text-slate-500">/ {m.total_sessions}</span></div>
                    <div className="text-[11px] text-emerald-400/90 mt-1">{m.completed_courses} دوره تکمیل‌شده</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>میانگین آزمون‌ها</span><Award size={15} className="text-sky-400" /></div>
                    <div className="text-2xl font-black text-white mt-1">{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{m.passed_quizzes} قبولی از {m.unique_quizzes} آزمون</div>
                </div>
                <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between"><span>رشد مطالعه هفتگی</span><TrendingUp size={15} className="text-primary" /></div>
                    <div className="text-2xl font-black text-white mt-1">{m.study_minutes} <span className="text-xs font-normal text-slate-400">دقیقه</span></div>
                    <div className={`text-[11px] mt-1 font-bold ${m.growth_pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {m.growth_pct >= 0 ? `+${m.growth_pct}%` : `${m.growth_pct}%`} نسبت به هفته قبل · {m.coach_messages} چت بلو
                    </div>
                </div>
            </div>

            {/* Cognitive & Personality Analysis + Growth Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Personality & Cognitive Analysis */}
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                            <Sparkles size={16} className="text-primary" />
                            <span>تحلیل شخصیت و سبک یادگیری (هوش مصنوعی)</span>
                        </h3>
                        {cognitive_profile?.global_learning_velocity && (
                            <span className="text-[11px] px-2.5 py-1 rounded-xl bg-primary/10 text-primary font-bold">
                                سرعت یادگیری: {Number(cognitive_profile.global_learning_velocity).toFixed(1)}x
                            </span>
                        )}
                    </div>

                    {cognitive_profile && (cognitive_profile.personality_summary || cognitive_profile.learning_style_summary || cognitive_profile.strength_areas?.length > 0) ? (
                        <div className="space-y-3.5 text-xs leading-relaxed">
                            {cognitive_profile.personality_summary && (
                                <div className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5">
                                    <div className="text-[11px] font-bold text-purple-300 mb-1">تحلیل شخصیتی و رفتاری</div>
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
                                <div>
                                    <div className="text-[11px] font-bold text-slate-400 mb-1.5">نقاط قوت کلیدی</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {cognitive_profile.strength_areas.map((s, i) => (
                                            <span key={i} className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px]">{s}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {cognitive_profile.recommended_topics?.length > 0 && (
                                <div>
                                    <div className="text-[11px] font-bold text-slate-400 mb-1.5">موضوعات پیشنهادی برای رشد</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {cognitive_profile.recommended_topics.map((t, i) => (
                                            <span key={i} className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px]">{t}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="py-10 text-center text-xs text-slate-500">
                            هنوز تحلیل شخصیتی و شناختی برای این کاربر تولید نشده است. پس از فعالیت و تکمیل جلسات، تحلیل هوشمند به صورت خودکار تکمیل می‌شود.
                        </div>
                    )}
                </div>

                {/* 30-Day Activity & Growth Chart */}
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                            <TrendingUp size={16} className="text-emerald-400" />
                            <span>روند فعالیت و مطالعه (۳۰ روز اخیر)</span>
                        </h3>
                        <span className="text-[11px] text-slate-400">هفته اخیر: {m.weekly_minutes} دقیقه</span>
                    </div>
                    <div className="w-full h-[230px]" dir="ltr">
                        {AdminChart && <AdminChart options={chartOptions} series={chartSeries} type="area" height={230} />}
                    </div>
                </div>
            </div>

            {/* Courses Progress + Quiz History */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Courses */}
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5">
                    <h3 className="text-sm font-extrabold text-white mb-4 flex items-center gap-2">
                        <BookOpen size={16} className="text-primary" />
                        <span>دوره‌های کاربر ({courses.length})</span>
                    </h3>
                    {courses.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">این کاربر هنوز دوره‌ای ندارد.</div>
                    ) : (
                        <div className="space-y-3 max-h-72 overflow-y-auto pl-1">
                            {courses.map(c => (
                                <div key={c.id} className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5">
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-xs font-bold text-white truncate">{c.title}</span>
                                            {c.is_assigned && (
                                                <span className="px-2 py-0.5 rounded-md bg-primary/20 text-primary text-[10px] font-bold shrink-0">دوره اختصاصی</span>
                                            )}
                                        </div>
                                        <span className="text-xs font-extrabold text-primary shrink-0">{c.progress}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden mb-2">
                                        <div className="h-full rounded-full bg-gradient-to-l from-primary to-indigo-400" style={{ width: `${c.progress}%` }} />
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                        <span>{c.completed_sessions} از {c.total_sessions} جلسه</span>
                                        <span>{c.study_minutes} دقیقه مطالعه</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Quizzes & Knowledge Mastery */}
                <div className="lg:col-span-6 rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 space-y-4">
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <Award size={16} className="text-amber-400" />
                        <span>نتایج آزمون‌های اخیر ({recent_quizzes.length})</span>
                    </h3>
                    {recent_quizzes.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500">هنوز آزمونی ثبت نشده است.</div>
                    ) : (
                        <div className="space-y-2 max-h-52 overflow-y-auto pl-1">
                            {recent_quizzes.map(q => (
                                <div key={q.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.025] border border-white/[0.04] px-3.5 py-2.5 text-xs">
                                    <div className="min-w-0">
                                        <div className="font-bold text-slate-200 truncate">{q.session_title}</div>
                                        <div className="text-[10px] text-slate-500 truncate">{q.course_title}</div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-lg font-extrabold shrink-0 ${q.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                                        {Math.round(q.score_percent)}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {knowledge_nodes.length > 0 && (
                        <div className="pt-3 border-t border-white/[0.05]">
                            <div className="text-[11px] font-bold text-slate-400 mb-2">نقشه تسلط مفاهیم ({knowledge_nodes.length})</div>
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                                {knowledge_nodes.slice(0, 14).map((n, idx) => (
                                    <span
                                        key={idx}
                                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                                            n.mastery_score >= 0.7 ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300' :
                                            n.mastery_score >= 0.3 ? 'bg-sky-500/10 border-sky-500/25 text-sky-300' :
                                            'bg-white/[0.04] border-white/[0.08] text-slate-400'
                                        }`}
                                    >
                                        {n.concept} ({Math.round(n.mastery_score * 100)}%)
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Main Admin Panel View ─────────────────────────────────────────────────
function AdminView({ showToast, onOpenChatModal, onOpenSourceCourseModal, onOpenCourseCreateModal }) {
    const [activeTab, setActiveTab] = useState('users'); // users | leaderboard | courses
    const [overview, setOverview] = useState(null);
    const [users, setUsers] = useState([]);
    const [adminCourses, setAdminCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedDept, setSelectedDept] = useState('all');
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [assignCourseModalTarget, setAssignCourseModalTarget] = useState(null);

    const loadAdminData = async () => {
        setLoading(true);
        try {
            const [ov, us, cs] = await Promise.all([
                api.fetchAdminOverview(),
                api.fetchAdminUsers(),
                api.fetchAdminCourses(),
            ]);
            setOverview(ov);
            setUsers(us);
            setAdminCourses(cs);
        } catch (err) {
            console.error(err);
            showToast('خطا در بارگذاری پنل مدیریت', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadAdminData(); }, []);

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
        showToast(`شناسه اتصال سازمان (${overview.admin_username}) کپی شد!`);
    };

    if (selectedUserId) {
        return (
            <AdminUserDetail
                userId={selectedUserId}
                adminCourses={adminCourses}
                onBack={() => setSelectedUserId(null)}
                onUserChanged={loadAdminData}
                showToast={showToast}
            />
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                        <Shield size={22} />
                    </div>
                    <div>
                        <h1 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
                            پنل مدیریت {overview?.organization_name ? `· ${overview.organization_name}` : ''}
                        </h1>
                        <p className="text-xs text-slate-400 mt-0.5">پایش پیشرفت، تحلیل شناختی کاربران، رتبه‌بندی و تخصیص دوره‌های اختصاصی</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {overview?.admin_username && (
                        <button
                            onClick={copyInviteCode}
                            title="کپی شناسه سازمان برای ثبت‌نام کاربران"
                            className="px-3 py-2 rounded-xl bg-dark-lighter border border-white/[0.06] hover:border-primary/40 text-xs text-slate-300 flex items-center gap-2 transition-all"
                        >
                            <Copy size={13} className="text-primary" />
                            <span>شناسه اتصال: <strong className="text-white" dir="ltr">{overview.admin_username}</strong></span>
                        </button>
                    )}
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_4px_18px_rgba(168,85,247,0.3)] transition-all"
                    >
                        <UserPlus size={15} />
                        <span>افزودن کاربر</span>
                    </button>
                </div>
            </div>

            {/* Executive KPI Strip */}
            {overview && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>کل کاربران شما</span>
                            <Users size={15} className="text-primary" />
                        </div>
                        <div className="text-2xl font-black text-white mt-1.5">{overview.total_users}</div>
                        <div className="text-[11px] text-emerald-400 mt-0.5">{overview.active_users_7d} نفر فعال در ۷ روز اخیر</div>
                    </div>
                    <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>میانگین نمره آزمون</span>
                            <Award size={15} className="text-amber-400" />
                        </div>
                        <div className="text-2xl font-black text-white mt-1.5">{overview.avg_quiz_score !== null ? `${overview.avg_quiz_score}%` : '—'}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">میانگین امتیاز: {overview.avg_xp} XP</div>
                    </div>
                    <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>جلسات تکمیل‌شده</span>
                            <CheckCircle size={15} className="text-emerald-400" />
                        </div>
                        <div className="text-2xl font-black text-white mt-1.5">{overview.total_completed_sessions}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">مجموع مطالعه: {overview.total_study_hours} ساعت</div>
                    </div>
                    <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>دوره‌های تخصیص‌داده‌شده</span>
                            <BookOpen size={15} className="text-sky-400" />
                        </div>
                        <div className="text-2xl font-black text-white mt-1.5">{overview.assigned_courses_count}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{adminCourses.length} دوره آماده تخصیص</div>
                    </div>
                </div>
            )}

            {/* Sub-Navigation Tabs */}
            <div className="flex items-center justify-between gap-3 flex-wrap border-b border-white/[0.06] pb-3">
                <div className="inline-flex bg-dark-lighter border border-white/[0.06] p-1 rounded-2xl gap-1">
                    {[
                        { id: 'users', label: 'کاربران و پروفایل‌ها', icon: Users },
                        { id: 'leaderboard', label: 'رتبه‌بندی کاربران', icon: Trophy },
                        { id: 'courses', label: 'دوره‌های اختصاصی', icon: BookOpen },
                    ].map(tab => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${activeTab === tab.id ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                <Icon size={14} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
                <button onClick={loadAdminData} className="p-2 rounded-xl bg-dark-lighter border border-white/[0.06] text-slate-400 hover:text-white" title="بروزرسانی">
                    <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>

            {loading && !overview ? (
                <div className="py-20 flex justify-center"><Loader2 size={26} className="text-primary" /></div>
            ) : (
                <>
                    {/* TAB 1: Minimal Modern User Cards */}
                    {activeTab === 'users' && (
                        <div className="space-y-4">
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
                                        className="bg-dark-lighter border border-white/[0.06] rounded-2xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-primary/40"
                                    >
                                        <option value="all">همه دپارتمان‌ها / کلاس‌ها</option>
                                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                )}
                            </div>

                            {filteredUsers.length === 0 ? (
                                <div className="rounded-3xl bg-dark-lighter/60 border border-dashed border-white/10 py-16 text-center space-y-3">
                                    <Users size={32} className="text-slate-600 mx-auto" />
                                    <p className="text-sm font-bold text-slate-300">هنوز کاربری در این بخش وجود ندارد</p>
                                    <p className="text-xs text-slate-500">کاربر جدید بسازید یا کاربران موجود را با نام کاربری به سازمان خود متصل کنید.</p>
                                    <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 rounded-xl bg-primary/20 text-primary text-xs font-bold hover:bg-primary/30">
                                        + افزودن اولین کاربر
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {filteredUsers.map(u => {
                                        const m = u.metrics;
                                        return (
                                            <div
                                                key={u.user_id}
                                                onClick={() => setSelectedUserId(u.user_id)}
                                                className="group cursor-pointer rounded-3xl bg-dark-lighter/85 hover:bg-dark-lighter border border-white/[0.06] hover:border-primary/40 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-4"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary/25 to-indigo-500/20 border border-primary/25 flex items-center justify-center text-sm font-extrabold text-purple-200 shrink-0 group-hover:scale-105 transition-transform">
                                                            {adminInitials(u.full_name)}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h3 className="text-sm font-extrabold text-white truncate group-hover:text-primary transition-colors">{u.full_name}</h3>
                                                            <p className="text-[11px] text-slate-500 truncate">@{u.username}{u.department ? ` · ${u.department}` : ''}</p>
                                                        </div>
                                                    </div>
                                                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-black shrink-0">
                                                        #{u.rank}
                                                    </span>
                                                </div>

                                                {/* Compact 3-stat strip */}
                                                <div className="grid grid-cols-3 gap-2 text-center">
                                                    <div className="rounded-xl bg-white/[0.025] py-2 px-1">
                                                        <div className="text-xs font-black text-amber-400">{u.total_xp}</div>
                                                        <div className="text-[10px] text-slate-500">XP</div>
                                                    </div>
                                                    <div className="rounded-xl bg-white/[0.025] py-2 px-1">
                                                        <div className="text-xs font-black text-white">{m.completed_sessions}</div>
                                                        <div className="text-[10px] text-slate-500">جلسه</div>
                                                    </div>
                                                    <div className="rounded-xl bg-white/[0.025] py-2 px-1">
                                                        <div className="text-xs font-black text-emerald-400">{m.avg_quiz_score !== null ? `${m.avg_quiz_score}%` : '—'}</div>
                                                        <div className="text-[10px] text-slate-500">آزمون</div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.04]">
                                                    <span className="text-slate-400 flex items-center gap-1">
                                                        <Flame size={12} className="text-orange-400" />
                                                        <span>استریک {m.current_streak} روز</span>
                                                    </span>
                                                    <span className={`font-bold ${m.growth_pct > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                                                        {m.growth_pct > 0 ? `+${m.growth_pct}% رشد` : `${m.study_minutes} دقیقه مطالعه`}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: Admin Cohort Leaderboard */}
                    {activeTab === 'leaderboard' && (
                        <div className="rounded-3xl bg-dark-lighter/85 border border-white/[0.06] overflow-hidden">
                            <div className="px-6 py-4 border-b border-white/[0.05] flex items-center justify-between">
                                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                                    <Trophy size={16} className="text-amber-400" />
                                    <span>جدول برترین کاربران سازمان</span>
                                </h3>
                                <span className="text-xs text-slate-400">برای مشاهده تحلیل کامل روی هر کاربر کلیک کنید</span>
                            </div>
                            {users.length === 0 ? (
                                <div className="py-14 text-center text-xs text-slate-500">کاربری برای رتبه‌بندی ثبت نشده است.</div>
                            ) : (
                                <div className="divide-y divide-white/[0.04]">
                                    {users.map(u => (
                                        <div
                                            key={u.user_id}
                                            onClick={() => setSelectedUserId(u.user_id)}
                                            className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03] cursor-pointer transition-colors"
                                        >
                                            <div className="flex items-center gap-3.5 min-w-0">
                                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                                    u.rank === 1 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30' :
                                                    u.rank === 2 ? 'bg-slate-300/15 text-slate-200' :
                                                    u.rank === 3 ? 'bg-orange-400/15 text-orange-300' :
                                                    'bg-white/[0.04] text-slate-400'
                                                }`}>
                                                    {u.rank === 1 ? <Crown size={14} /> : u.rank}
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
                                                <span className="font-black text-amber-400 min-w-[70px] text-left">{u.total_xp.toLocaleString('fa-IR')} XP</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 3: Special Courses Management */}
                    {activeTab === 'courses' && (
                        <div className="space-y-4">
                            <div className="rounded-2xl bg-dark-lighter border border-white/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-bold text-white">تعریف و تخصیص دوره‌های اختصاصی</h3>
                                    <p className="text-xs text-slate-400 mt-0.5">دوره‌هایی که می‌سازید را می‌توانید به صورت اختصاصی برای همه یا تعدادی از کاربران ارسال کنید.</p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <button onClick={onOpenChatModal} className="px-3 py-2 rounded-xl bg-primary/15 border border-primary/25 text-primary text-xs font-bold flex items-center gap-1.5 hover:bg-primary/25">
                                        <Sparkles size={14} />
                                        <span>ساخت با هوش مصنوعی</span>
                                    </button>
                                    <button onClick={onOpenSourceCourseModal} className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-500/25">
                                        <FileText size={14} />
                                        <span>از فایل / جزوه</span>
                                    </button>
                                    <button onClick={onOpenCourseCreateModal} className="px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 hover:bg-white/10">
                                        <Edit2 size={14} />
                                        <span>ساخت دستی</span>
                                    </button>
                                </div>
                            </div>

                            {adminCourses.length === 0 ? (
                                <div className="rounded-3xl bg-dark-lighter/60 border border-dashed border-white/10 py-14 text-center text-xs text-slate-400">
                                    هنوز دوره‌ای در حساب ادمین ایجاد نکرده‌اید. از دکمه‌های بالا یک دوره بسازید و سپس آن را به کاربران تخصیص دهید.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {adminCourses.map(c => (
                                        <div key={c.id} className="rounded-3xl bg-dark-lighter border border-white/[0.06] p-5 flex flex-col justify-between gap-4">
                                            <div>
                                                <div className="flex items-center justify-between gap-2 mb-2">
                                                    <span className="px-2.5 py-0.5 rounded-lg bg-primary/15 text-primary text-[10px] font-bold">{c.level || 'تخصصی'}</span>
                                                    <span className="text-[11px] text-slate-400">{c.sessions} جلسه</span>
                                                </div>
                                                <h4 className="text-sm font-extrabold text-white line-clamp-2">{c.title}</h4>
                                                {c.description && <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">{c.description}</p>}
                                            </div>
                                            <div className="flex items-center justify-between pt-3 border-t border-white/[0.05]">
                                                <span className="text-[11px] text-emerald-400 font-bold">تخصیص به {c.assigned_count} کاربر</span>
                                                <button
                                                    onClick={() => setAssignCourseModalTarget(c)}
                                                    className="px-3.5 py-1.5 rounded-xl bg-primary/20 hover:bg-primary/30 text-primary text-xs font-bold transition-colors"
                                                >
                                                    تخصیص به کاربران
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Modals */}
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

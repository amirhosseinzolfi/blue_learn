const { useState, useEffect } = React;
const {
    Trophy, Flame, Star, Award, Crown, Sparkles,
    TrendingUp, CheckCircle, Bot, Clock, Users, Globe, Loader2
} = window.Icons;

const TIER_STYLES = {
    diamond:  'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    platinum: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    gold:     'bg-amber-500/15 text-amber-300 border-amber-400/30',
    silver:   'bg-sky-500/15 text-sky-300 border-sky-400/30',
    bronze:   'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
};

function getInitials(name) {
    const clean = (name || '?').trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
}

function RankingView({ showToast }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [scope, setScope] = useState('auto');
    const [showRules, setShowRules] = useState(false);

    const loadRanking = async (targetScope = scope) => {
        setLoading(true);
        try {
            const res = await api.fetchRanking(targetScope);
            setData(res);
        } catch (err) {
            console.error(err);
            if (showToast) showToast('خطا در دریافت اطلاعات رتبه‌بندی', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRanking(scope);
    }, [scope]);

    if (loading && !data) {
        return (
            <div className="flex flex-col items-center justify-center py-28 text-slate-400 gap-3">
                <Loader2 size={28} className="text-primary" />
                <span className="text-sm font-medium">در حال محاسبه امتیازات و رتبه‌بندی...</span>
            </div>
        );
    }

    if (!data) return null;

    const { me, leaderboard, scoring_rules, organization_name, has_organization, total_participants } = data;
    const effectiveScope = data.scope;
    const topThree = leaderboard.slice(0, 3);
    const tierClass = TIER_STYLES[me?.tier?.id] || TIER_STYLES.bronze;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
                            <Trophy size={20} />
                        </div>
                        <div>
                            <h1 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">رتبه‌بندی و لیگ یادگیری</h1>
                            <p className="text-xs text-slate-400 mt-0.5">
                                {effectiveScope === 'organization'
                                    ? `رقابت میان اعضای «${organization_name}» (${total_participants} نفر)`
                                    : `رتبه‌بندی سراسری کاربران بلو لرن (${total_participants} نفر)`}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {has_organization && (
                        <div className="inline-flex bg-dark-lighter border border-white/[0.06] rounded-xl p-1">
                            <button
                                onClick={() => setScope('auto')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${effectiveScope === 'organization' ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                <Users size={13} />
                                <span>{organization_name || 'سازمان من'}</span>
                            </button>
                            <button
                                onClick={() => setScope('global')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${effectiveScope === 'global' ? 'bg-primary/20 text-primary' : 'text-slate-400 hover:text-slate-200'}`}
                            >
                                <Globe size={13} />
                                <span>سراسری</span>
                            </button>
                        </div>
                    )}
                    <button
                        onClick={() => setShowRules(v => !v)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${showRules ? 'bg-primary/15 border-primary/40 text-primary' : 'bg-dark-lighter border-white/[0.06] text-slate-300 hover:border-white/15'}`}
                    >
                        <Sparkles size={14} />
                        <span>نحوه امتیازدهی</span>
                    </button>
                </div>
            </div>

            {/* Personal Rank & Gamification Hero Card */}
            {me && (
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-dark-lighter via-[#161326] to-dark-lighter border border-white/[0.07] p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
                    <div className="absolute -top-16 -left-16 w-56 h-56 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative">
                        {/* Identity + Rank */}
                        <div className="lg:col-span-5 flex items-center gap-4">
                            <div className="relative shrink-0">
                                {me.avatar_url ? (
                                    <img
                                        src={me.avatar_url}
                                        alt={me.full_name}
                                        className="w-16 h-16 rounded-2xl object-cover ring-2 ring-primary/40 shadow-[0_8px_24px_rgba(168,85,247,0.3)]"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white font-extrabold text-xl shadow-[0_8px_24px_rgba(168,85,247,0.35)]">
                                        {getInitials(me.full_name)}
                                    </div>
                                )}
                                {me.rank && (
                                    <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px] shadow-md">
                                        #{me.rank}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h2 className="text-lg font-extrabold text-white truncate">{me.full_name}</h2>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${tierClass}`}>
                                        سطح {me.level} · {me.tier?.label}
                                    </span>
                                </div>
                                <div className="flex items-baseline gap-2 mt-1.5">
                                    <span className="text-2xl font-black text-amber-400">{me.total_xp.toLocaleString('fa-IR')}</span>
                                    <span className="text-xs text-slate-400 font-semibold">امتیاز کل (XP)</span>
                                </div>
                                {/* Level progress bar */}
                                <div className="mt-2.5 w-full max-w-xs">
                                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                                        <span>پیشرفت تا سطح {me.level + 1}</span>
                                        <span className="text-primary font-bold">{me.xp_to_next_level} XP باقی‌مانده</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-l from-primary to-indigo-400 transition-all duration-700"
                                            style={{ width: `${Math.min(100, Math.max(4, me.level_progress_pct || 0))}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Quick KPIs */}
                        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.05] p-3.5">
                                <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                                    <span>جلسات تکمیل‌شده</span>
                                    <CheckCircle size={14} className="text-emerald-400" />
                                </div>
                                <div className="text-lg font-extrabold text-white">{me.metrics.completed_sessions}</div>
                                <div className="text-[10px] text-emerald-400/90 mt-0.5">+{me.breakdown.sessions_xp + me.breakdown.courses_xp} XP</div>
                            </div>
                            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.05] p-3.5">
                                <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                                    <span>میانگین آزمون</span>
                                    <Award size={14} className="text-amber-400" />
                                </div>
                                <div className="text-lg font-extrabold text-white">
                                    {me.metrics.avg_quiz_score !== null ? `${me.metrics.avg_quiz_score}%` : '—'}
                                </div>
                                <div className="text-[10px] text-amber-400/90 mt-0.5">+{me.breakdown.exams_xp} XP</div>
                            </div>
                            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.05] p-3.5">
                                <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                                    <span>استریک مطالعه</span>
                                    <Flame size={14} className="text-orange-400" />
                                </div>
                                <div className="text-lg font-extrabold text-white">{me.metrics.current_streak} روز</div>
                                <div className="text-[10px] text-orange-400/90 mt-0.5">+{me.breakdown.streak_xp} XP</div>
                            </div>
                            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.05] p-3.5">
                                <div className="flex items-center justify-between text-slate-400 text-[11px] mb-1">
                                    <span>گفتگو با بلو</span>
                                    <Bot size={14} className="text-primary" />
                                </div>
                                <div className="text-lg font-extrabold text-white">{me.metrics.coach_messages}</div>
                                <div className="text-[10px] text-primary/90 mt-0.5">+{me.breakdown.coach_xp} XP</div>
                            </div>
                        </div>
                    </div>

                    {/* Badges row */}
                    {me.badges && me.badges.length > 0 && (
                        <div className="mt-5 pt-4 border-t border-white/[0.05] flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-slate-400 ml-1">نشان‌های کسب‌شده:</span>
                            {me.badges.map(b => (
                                <span
                                    key={b.id}
                                    title={b.desc}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-primary/10 border border-primary/20 text-purple-200 text-[11px] font-semibold"
                                >
                                    <Star size={12} className="text-amber-400" />
                                    <span>{b.title}</span>
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Transparent Scoring Breakdown (Gamification Guide) */}
            {showRules && scoring_rules && (
                <div className="rounded-3xl bg-dark-lighter/90 border border-primary/20 p-5 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <Sparkles size={16} className="text-primary" />
                            <span>سیستم امتیازدهی هوشمند بلو لرن (عملکرد شما در هر بخش)</span>
                        </h3>
                        <span className="text-[11px] text-slate-400">هر فعالیت واقعی امتیاز شما را افزایش می‌دهد</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {scoring_rules.map(rule => (
                            <div key={rule.key} className="rounded-2xl bg-white/[0.025] border border-white/[0.05] p-3.5 flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-200">{rule.label}</span>
                                        <span className="text-[11px] font-extrabold text-primary">{rule.value}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{rule.hint}</p>
                                </div>
                                {me?.breakdown && (
                                    <div className="mt-2.5 pt-2 border-t border-white/[0.04] flex items-center justify-between text-[11px]">
                                        <span className="text-slate-400">امتیاز شما:</span>
                                        <span className="font-bold text-emerald-400">+{me.breakdown[rule.key] || 0} XP</span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Top 3 Podium */}
            {topThree.length >= 2 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    {[topThree[1], topThree[0], topThree[2]].filter(Boolean).map((entry) => {
                        const isFirst = entry.rank === 1;
                        const medalColor = entry.rank === 1
                            ? 'from-amber-400/20 to-amber-600/5 border-amber-400/35'
                            : entry.rank === 2
                                ? 'from-slate-300/15 to-slate-500/5 border-slate-300/25'
                                : 'from-orange-400/15 to-orange-600/5 border-orange-400/25';
                        const badgeBg = entry.rank === 1 ? 'bg-amber-400 text-slate-950' : entry.rank === 2 ? 'bg-slate-300 text-slate-950' : 'bg-orange-400 text-slate-950';
                        return (
                            <div
                                key={entry.user_id}
                                className={`rounded-3xl bg-gradient-to-b ${medalColor} border p-5 flex flex-col items-center text-center transition-transform hover:-translate-y-1 ${isFirst ? 'md:-mt-4 md:py-7 shadow-[0_12px_36px_rgba(245,158,11,0.12)]' : ''}`}
                            >
                                <div className="relative mb-3">
                                    {isFirst && <Crown size={20} className="text-amber-400 mx-auto mb-1" />}
                                    {entry.avatar_url ? (
                                        <img
                                            src={entry.avatar_url}
                                            alt={entry.full_name}
                                            className={`w-14 h-14 rounded-2xl object-cover ${isFirst ? 'ring-2 ring-amber-400/70' : 'ring-1 ring-white/15'}`}
                                        />
                                    ) : (
                                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-lg text-white ${isFirst ? 'bg-gradient-to-br from-amber-400 to-orange-500' : 'bg-dark-lightest border border-white/10'}`}>
                                            {getInitials(entry.full_name)}
                                        </div>
                                    )}
                                    <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[10px] font-black ${badgeBg}`}>
                                        رتبه {entry.rank}
                                    </span>
                                </div>
                                <h3 className="text-sm font-bold text-white mt-2 truncate max-w-full">
                                    {entry.full_name} {entry.is_me && <span className="text-primary text-[11px]">(شما)</span>}
                                </h3>
                                <span className="text-[11px] text-slate-400 mt-0.5">{entry.department || `سطح ${entry.level}`}</span>
                                <div className="mt-3 text-lg font-black text-amber-400">{entry.total_xp.toLocaleString('fa-IR')} XP</div>
                                <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-400">
                                    <span>{entry.metrics.completed_sessions} جلسه</span>
                                    <span>•</span>
                                    <span>{entry.metrics.avg_quiz_score !== null ? `آزمون ${entry.metrics.avg_quiz_score}%` : 'بدون آزمون'}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Full Leaderboard Table */}
            <div className="rounded-3xl bg-dark-lighter/80 border border-white/[0.06] overflow-hidden">
                <div className="px-6 py-4 border-b border-white/[0.05] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">جدول کامل رتبه‌بندی</h3>
                    <span className="text-xs text-slate-400">{leaderboard.length} شرکت‌کننده</span>
                </div>

                {leaderboard.length === 0 ? (
                    <div className="py-16 text-center text-slate-400 text-sm">هنوز کاربری برای نمایش در رتبه‌بندی وجود ندارد.</div>
                ) : (
                    <div className="divide-y divide-white/[0.04]">
                        {leaderboard.map(entry => {
                            const tStyle = TIER_STYLES[entry.tier?.id] || TIER_STYLES.bronze;
                            return (
                                <div
                                    key={entry.user_id}
                                    className={`px-5 py-3.5 flex items-center justify-between gap-4 transition-colors ${entry.is_me ? 'bg-primary/[0.09]' : 'hover:bg-white/[0.02]'}`}
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                            entry.rank === 1 ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30' :
                                            entry.rank === 2 ? 'bg-slate-300/15 text-slate-200 border border-slate-300/25' :
                                            entry.rank === 3 ? 'bg-orange-400/15 text-orange-300 border border-orange-400/25' :
                                            'bg-white/[0.04] text-slate-400'
                                        }`}>
                                            {entry.rank}
                                        </div>
                                        {entry.avatar_url ? (
                                            <img
                                                src={entry.avatar_url}
                                                alt={entry.full_name}
                                                className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/10 shrink-0"
                                            />
                                        ) : (
                                            <div className="w-9 h-9 rounded-xl bg-dark-lightest border border-white/[0.06] flex items-center justify-center text-xs font-bold text-slate-200 shrink-0">
                                                {getInitials(entry.full_name)}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-bold text-white truncate">{entry.full_name}</span>
                                                {entry.is_me && (
                                                    <span className="px-2 py-0.5 rounded-md bg-primary/20 text-primary text-[10px] font-bold">شما</span>
                                                )}
                                                <span className={`hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${tStyle}`}>
                                                    سطح {entry.level}
                                                </span>
                                            </div>
                                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                                <span>@{entry.username}</span>
                                                {entry.department && <span>· {entry.department}</span>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                                        <div className="hidden md:flex items-center gap-4 text-xs text-slate-400">
                                            <span className="flex items-center gap-1" title="جلسات تکمیل‌شده">
                                                <CheckCircle size={13} className="text-emerald-400" />
                                                {entry.metrics.completed_sessions}
                                            </span>
                                            <span className="flex items-center gap-1" title="میانگین نمره آزمون">
                                                <Award size={13} className="text-amber-400" />
                                                {entry.metrics.avg_quiz_score !== null ? `${entry.metrics.avg_quiz_score}%` : '—'}
                                            </span>
                                            <span className="flex items-center gap-1" title="استریک روزانه">
                                                <Flame size={13} className="text-orange-400" />
                                                {entry.metrics.current_streak}
                                            </span>
                                            <span className="flex items-center gap-1" title="دقیقه مطالعه">
                                                <Clock size={13} className="text-sky-400" />
                                                {entry.metrics.study_minutes}د
                                            </span>
                                        </div>
                                        <div className="text-left min-w-[76px]">
                                            <div className="text-sm font-black text-amber-400">{entry.total_xp.toLocaleString('fa-IR')}</div>
                                            <div className="text-[10px] text-slate-500">XP</div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Session Media Viewer, Uploader Modal & Draft Editor ───────────────────

// Renders images (with Lightbox zoom), HTML5 uploaded videos, and Aparat/YouTube/Vimeo embeds
function SessionMediaGallery({ media = [], canManage = false, onDelete = null, onTogglePosition = null, compact = false }) {
    const { useState } = React;
    const { X, Trash2, Video, Image: ImageIcon, ChevronUp, ChevronDown, Maximize } = window.Icons;
    const [lightboxUrl, setLightboxUrl] = useState(null);
    const [lightboxTitle, setLightboxTitle] = useState('');

    if (!media || media.length === 0) return null;

    return (
        <div className={compact ? 'space-y-3' : 'space-y-5 my-6'}>
            {media.map((m, idx) => {
                const isVideo = m.media_type === 'video';
                const isEmbed = m.media_type === 'embed';
                const isImage = !isVideo && !isEmbed;
                return (
                    <div
                        key={m.id || `${m.url}-${idx}`}
                        className="rounded-3xl bg-dark-lightest/35 border border-white/[0.07] overflow-hidden shadow-lg"
                    >
                        {/* Optional Header Bar */}
                        {(m.title || canManage) && (
                            <div className="px-4 py-3 border-b border-white/[0.05] bg-black/20 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                        isImage ? 'bg-sky-500/15 text-sky-400' : 'bg-primary/15 text-primary'
                                    }`}>
                                        {isImage ? <ImageIcon size={14} /> : <Video size={14} />}
                                    </span>
                                    <span className="text-xs sm:text-sm font-bold text-slate-100 truncate">
                                        {m.title || (isImage ? 'تصویر آموزشی' : 'ویدیوی آموزشی')}
                                    </span>
                                </div>

                                {canManage && (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {onTogglePosition && (
                                            <button
                                                type="button"
                                                onClick={() => onTogglePosition(m)}
                                                title={m.position === 'top' ? 'انتقال به پایین درس' : 'انتقال به بالای درس'}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 text-[10px] font-bold text-slate-300 transition-colors"
                                            >
                                                {m.position === 'top' ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                                                <span>{m.position === 'top' ? 'انتقال به پایین' : 'انتقال به بالا'}</span>
                                            </button>
                                        )}
                                        {onDelete && (
                                            <button
                                                type="button"
                                                onClick={() => onDelete(m)}
                                                title="حذف رسانه"
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Media Player / Image */}
                        <div className="p-3 sm:p-4">
                            {isImage && (
                                <div
                                    onClick={() => { setLightboxUrl(m.url); setLightboxTitle(m.title || ''); }}
                                    className="relative group cursor-zoom-in rounded-2xl overflow-hidden bg-black/30 flex items-center justify-center"
                                >
                                    <img
                                        src={m.url}
                                        alt={m.title || 'تصویر جلسه'}
                                        className="max-h-[480px] w-auto max-w-full object-contain rounded-2xl transition-transform duration-300 group-hover:scale-[1.01]"
                                        loading="lazy"
                                    />
                                    <div className="absolute bottom-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5">
                                        <Maximize size={12} /> بزرگ‌نمایی
                                    </div>
                                </div>
                            )}

                            {isVideo && (
                                <video
                                    src={m.url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="w-full max-h-[520px] rounded-2xl bg-black border border-white/[0.06]"
                                />
                            )}

                            {isEmbed && (
                                <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/[0.06]">
                                    <iframe
                                        src={m.url}
                                        title={m.title || 'ویدیوی آموزشی'}
                                        className="w-full h-full border-0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                                        allowFullScreen
                                    />
                                </div>
                            )}

                            {m.caption && (
                                <p className="mt-3 text-xs text-slate-300 leading-relaxed bg-black/20 px-3.5 py-2.5 rounded-xl border border-white/[0.04]">
                                    {m.caption}
                                </p>
                            )}
                        </div>
                    </div>
                );
            })}

            {/* Full-screen Image Lightbox */}
            {lightboxUrl && (
                <div
                    onClick={() => setLightboxUrl(null)}
                    className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
                >
                    <button
                        type="button"
                        onClick={() => setLightboxUrl(null)}
                        className="absolute top-5 left-5 w-10 h-10 rounded-full bg-white/10 hover:bg-rose-500/30 text-white flex items-center justify-center transition-colors"
                    >
                        <X size={20} />
                    </button>
                    <img
                        src={lightboxUrl}
                        alt={lightboxTitle || 'پیش‌نمایش تصویر'}
                        onClick={(e) => e.stopPropagation()}
                        className="max-h-[85vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl"
                    />
                    {lightboxTitle && (
                        <p className="mt-3 text-sm font-bold text-slate-200">{lightboxTitle}</p>
                    )}
                </div>
            )}
        </div>
    );
}

// Modal for adding video/image to an existing session inside the lesson view
function SessionMediaModal({ item, isPublished, onClose, onMediaAdded }) {
    const { useState, useRef } = React;
    const { X, Video, Image: ImageIcon, Link: LinkIcon, Loader2, CheckCircle, Globe } = window.Icons;

    const [tab, setTab] = useState('upload'); // upload | link
    const [file, setFile] = useState(null);
    const [url, setUrl] = useState('');
    const [title, setTitle] = useState('');
    const [caption, setCaption] = useState('');
    const [position, setPosition] = useState('top');
    const [uploadPct, setUploadPct] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const fileRef = useRef(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        setUploadPct(0);
        try {
            let added;
            if (tab === 'upload') {
                if (!file) {
                    setError('لطفاً یک فایل تصویر یا ویدیو انتخاب کنید.');
                    setSubmitting(false);
                    return;
                }
                added = await api.uploadItemMedia(item.id, file, title, caption, position, setUploadPct);
            } else {
                if (!url.trim()) {
                    setError('لطفاً لینک ویدیو یا تصویر را وارد کنید.');
                    setSubmitting(false);
                    return;
                }
                added = await api.addItemMediaLink(item.id, { url: url.trim(), title, caption, position });
            }
            if (onMediaAdded) onMediaAdded(added);
            onClose();
        } catch (err) {
            setError(err?.response?.data?.detail || 'خطا در افزودن رسانه. لطفاً دوباره تلاش کنید.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4" dir="rtl" onClick={onClose}>
            <div className="w-full max-w-xl bg-[#151320] border border-purple-500/25 rounded-3xl shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="px-6 py-4 border-b border-white/[0.06] bg-black/20 flex items-center justify-between">
                    <div>
                        <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                            <Video size={18} className="text-primary" /> افزودن ویدیو یا تصویر به جلسه
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-sm">{item?.title}</p>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 flex items-center justify-center">
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {isPublished && (
                        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 flex items-center gap-2">
                            <Globe size={14} className="text-emerald-400 shrink-0" />
                            <span>این دوره به‌صورت عمومی منتشر شده است؛ رسانه جدید به‌طور خودکار برای تمام کاربران نمایش داده می‌شود.</span>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-black/30 border border-white/[0.06]">
                        <button
                            type="button"
                            onClick={() => { setTab('upload'); setError(''); }}
                            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                                tab === 'upload' ? 'bg-primary/20 text-primary border border-primary/30' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <ImageIcon size={14} /> آپلود فایل (ویدیو / عکس)
                        </button>
                        <button
                            type="button"
                            onClick={() => { setTab('link'); setError(''); }}
                            className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                                tab === 'link' ? 'bg-primary/20 text-primary border border-primary/30' : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            <LinkIcon size={14} /> لینک (آپارات / یوتیوب / مستقیم)
                        </button>
                    </div>

                    {error && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs">
                            {error}
                        </div>
                    )}

                    {tab === 'upload' ? (
                        <div>
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/ogg,video/quicktime"
                                onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) {
                                        setFile(f);
                                        if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''));
                                    }
                                }}
                                className="hidden"
                            />
                            <div
                                onClick={() => fileRef.current?.click()}
                                className="border-2 border-dashed border-purple-500/30 hover:border-primary/60 rounded-2xl p-6 text-center cursor-pointer bg-white/[0.02] hover:bg-primary/[0.04] transition-all"
                            >
                                {file ? (
                                    <div className="space-y-1">
                                        <p className="text-sm font-bold text-emerald-300">{file.name}</p>
                                        <p className="text-[11px] text-slate-400">{(file.size / (1024 * 1024)).toFixed(2)} MB — برای تغییر کلیک کنید</p>
                                    </div>
                                ) : (
                                    <div className="space-y-1.5">
                                        <Video size={26} className="mx-auto text-primary opacity-80" />
                                        <p className="text-xs font-bold text-white">برای انتخاب تصویر یا ویدیو کلیک کنید</p>
                                        <p className="text-[10px] text-slate-400">تصویر تا ۱۵ مگابایت (JPG, PNG, WEBP, GIF) · ویدیو تا ۵۰۰ مگابایت (MP4, WEBM)</p>
                                    </div>
                                )}
                            </div>

                            {submitting && uploadPct > 0 && (
                                <div className="mt-3 space-y-1">
                                    <div className="flex justify-between text-[11px] text-slate-300">
                                        <span>در حال آپلود فایل...</span>
                                        <span className="font-mono font-bold text-primary">{uploadPct}%</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div className="h-full bg-primary transition-all duration-200" style={{ width: `${uploadPct}%` }} />
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300 block">آدرس لینک</label>
                            <input
                                type="url"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                placeholder="https://www.aparat.com/v/... یا لینک یوتیوب / MP4 / تصویر"
                                dir="ltr"
                                className="w-full bg-dark-lightest border border-white/10 focus:border-primary rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
                            />
                            <p className="text-[10px] text-slate-400">لینک‌های آپارات، یوتیوب و ویمیو به‌صورت خودکار به پلیر ویدیو تبدیل می‌شوند.</p>
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300 block">عنوان (اختیاری)</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="مثلاً: ویدیوی معرفی فصل"
                                className="w-full bg-dark-lightest border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-300 block">محل نمایش در جلسه</label>
                            <select
                                value={position}
                                onChange={(e) => setPosition(e.target.value)}
                                className="w-full bg-[#1d1a2b] border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                            >
                                <option value="top">بالای متن درس</option>
                                <option value="bottom">پایین متن درس</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-300 block">توضیح کوتاه زیر رسانه (اختیاری)</label>
                        <input
                            type="text"
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="توضیح تکمیلی برای یادگیرندگان..."
                            className="w-full bg-dark-lightest border border-white/10 focus:border-primary rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none"
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
                        <button type="button" onClick={onClose} disabled={submitting} className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:bg-white/5">
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:brightness-110 text-white text-xs font-bold disabled:opacity-50"
                        >
                            {submitting ? <Loader2 size={14} /> : <CheckCircle size={14} />}
                            <span>افزودن به جلسه</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// Inline media editor used directly inside CourseCreateModal, CourseSettingsModal & SourceCourseModal
function DraftSessionMediaEditor({ media = [], onChange }) {
    const { useState, useRef } = React;
    const { Video, Image: ImageIcon, Link: LinkIcon, Trash2, Loader2, Plus, X } = window.Icons;

    const [showLinkForm, setShowLinkForm] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [linkTitle, setLinkTitle] = useState('');
    const [position, setPosition] = useState('top');
    const [uploading, setUploading] = useState(false);
    const [uploadPct, setUploadPct] = useState(0);
    const [error, setError] = useState('');
    const fileInputRef = useRef(null);

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        setError('');
        setUploading(true);
        try {
            const added = [];
            for (const f of files) {
                setUploadPct(0);
                const res = await api.uploadDraftMedia(f, setUploadPct);
                added.push({
                    media_type: res.media_type,
                    url: res.url,
                    original_url: null,
                    title: f.name.replace(/\.[^.]+$/, ''),
                    caption: '',
                    position,
                });
            }
            onChange([...(media || []), ...added]);
        } catch (err) {
            setError(err?.response?.data?.detail || 'خطا در آپلود فایل رسانه.');
        } finally {
            setUploading(false);
            setUploadPct(0);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleAddLink = async () => {
        if (!linkUrl.trim()) return;
        setError('');
        setUploading(true);
        try {
            const res = await api.parseMediaLink({
                url: linkUrl.trim(),
                title: linkTitle.trim() || undefined,
                position,
            });
            onChange([...(media || []), res]);
            setLinkUrl('');
            setLinkTitle('');
            setShowLinkForm(false);
        } catch (err) {
            setError(err?.response?.data?.detail || 'لینک واردشده معتبر نیست.');
        } finally {
            setUploading(false);
        }
    };

    const removeItem = (idx) => {
        onChange((media || []).filter((_, i) => i !== idx));
    };

    const togglePosition = (idx) => {
        onChange((media || []).map((m, i) => i === idx ? { ...m, position: m.position === 'top' ? 'bottom' : 'top' } : m));
    };

    return (
        <div className="space-y-2.5 p-3 rounded-xl bg-white/[0.02] border border-purple-500/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Video size={13} className="text-primary" /> ویدیوها و تصاویر جلسه ({(media || []).length})
                </span>
                <div className="flex items-center gap-1.5">
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/ogg,video/quicktime"
                        onChange={handleFileUpload}
                        className="hidden"
                    />
                    <button
                        type="button"
                        disabled={uploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/15 hover:bg-primary/25 text-primary text-[11px] font-bold transition-colors disabled:opacity-50"
                    >
                        {uploading && !showLinkForm ? <Loader2 size={12} /> : <Plus size={12} />}
                        <span>آپلود ویدیو/عکس</span>
                    </button>
                    <button
                        type="button"
                        disabled={uploading}
                        onClick={() => { setShowLinkForm(s => !s); setError(''); }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-bold transition-colors"
                    >
                        <LinkIcon size={11} />
                        <span>لینک آپارات/یوتیوب</span>
                    </button>
                </div>
            </div>

            {uploading && uploadPct > 0 && (
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all duration-200" style={{ width: `${uploadPct}%` }} />
                </div>
            )}

            {error && (
                <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 px-3 py-1.5 rounded-lg flex items-center justify-between">
                    <span>{error}</span>
                    <button type="button" onClick={() => setError('')}><X size={12} /></button>
                </div>
            )}

            {showLinkForm && (
                <div className="p-2.5 rounded-xl bg-black/30 border border-white/10 space-y-2">
                    <input
                        type="url"
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        placeholder="https://www.aparat.com/v/... یا لینک یوتیوب / MP4 / تصویر"
                        dir="ltr"
                        className="w-full bg-dark-lightest border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="text"
                            value={linkTitle}
                            onChange={(e) => setLinkTitle(e.target.value)}
                            placeholder="عنوان ویدیو/تصویر (اختیاری)"
                            className="flex-1 min-w-[140px] bg-dark-lightest border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
                        />
                        <select
                            value={position}
                            onChange={(e) => setPosition(e.target.value)}
                            className="bg-[#1d1a2b] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white"
                        >
                            <option value="top">بالای درس</option>
                            <option value="bottom">پایین درس</option>
                        </select>
                        <button
                            type="button"
                            disabled={uploading || !linkUrl.trim()}
                            onClick={handleAddLink}
                            className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold hover:brightness-110 disabled:opacity-40"
                        >
                            افزودن
                        </button>
                    </div>
                </div>
            )}

            {media && media.length > 0 && (
                <div className="space-y-1.5">
                    {media.map((m, idx) => (
                        <div key={`${m.url}-${idx}`} className="flex items-center justify-between gap-2 bg-black/25 border border-white/[0.06] rounded-lg px-2.5 py-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                                {m.media_type === 'image' ? (
                                    <img src={m.url} alt="" className="w-8 h-8 rounded object-cover border border-white/10 shrink-0" />
                                ) : (
                                    <span className="w-8 h-8 rounded bg-primary/15 text-primary flex items-center justify-center shrink-0">
                                        <Video size={14} />
                                    </span>
                                )}
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-slate-200 truncate">
                                        {m.title || (m.media_type === 'image' ? 'تصویر' : m.media_type === 'embed' ? 'ویدیوی آنلاین' : 'ویدیوی آپلودی')}
                                    </p>
                                    <p className="text-[10px] text-slate-500">
                                        {m.media_type === 'image' ? 'تصویر' : m.media_type === 'embed' ? 'آپارات / یوتیوب' : 'ویدیو'} · {m.position === 'bottom' ? 'پایین درس' : 'بالای درس'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => togglePosition(idx)}
                                    className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] hover:bg-white/10 text-slate-300"
                                >
                                    {m.position === 'bottom' ? 'ببر بالا' : 'ببر پایین'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => removeItem(idx)}
                                    className="p-1 text-slate-400 hover:text-rose-400"
                                    title="حذف"
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

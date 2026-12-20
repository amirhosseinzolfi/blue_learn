<<<<<<< HEAD
const { useState, useEffect, useRef } = React;

// Groups a course's flat outline_items list into chapter->sessions form for the outline editor
function buildOutlineChaptersFromCourse(course) {
    const chapters = [];
    const chapterMap = {};
    (course.items || []).slice().sort((a, b) => a.order - b.order).forEach(item => {
        const key = item.chapter_id || item.chapter || 'بدون فصل';
        if (!chapterMap[key]) {
            chapterMap[key] = { chapter_id: item.chapter_id || key, title: item.chapter || 'بدون فصل', description: '', sessions: [] };
            chapters.push(chapterMap[key]);
        }
        chapterMap[key].sessions.push({
            id: item.id,
            session_id: item.session_id || '',
            title: item.title,
            description: item.description || '',
            learning_objectives: item.learning_objectives || [],
            key_concepts: item.key_concepts || []
        });
    });
    return chapters;
}

function emptyCourseCreateForm() {
    return {
        title: '', short_title: '', course_description: '', level: '', total_estimated_hours: '',
        course_goal: '', target_user_summary: '', learning_outcomes: [], prerequisites: [],
        color: 'purple', cover_image: null, preview_image: null
    };
}

function emptyCourseOutline() {
    return [{
        chapter_id: `ch_${Date.now()}`, title: '', description: '',
        sessions: [{ id: null, session_id: `s_${Date.now()}`, title: '', description: '', learning_objectives: [], key_concepts: [] }]
    }];
}

function App() {
    // ── State ──────────────────────────────────────────────────────────────
    const [token, setToken] = useState(() => localStorage.getItem('token') || null);
    const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('username') || null);
    const [courses, setCourses] = useState([]);
    const [coursesLoading, setCoursesLoading] = useState(true);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [viewingItem, setViewingItem] = useState(null);
    const [currentView, setCurrentView] = useState('courses');
    const [dailyMicroCourses, setDailyMicroCourses] = useState([]);
    const [stats, setStats] = useState({ total_courses: 0, completed_courses: 0, total_sessions: 0, total_completed_sessions: 0, total_study_time: 0, recent_completed: [], activity_data: [] });
    const [insights, setInsights] = useState([]);
    const [isInsightLoading, setIsInsightLoading] = useState(false);
    const [settings, setSettings] = useState({ google_api_key: '', image_api_key: '', content_model: 'gpt-4o-mini', coach_model: 'gpt-4o-mini', knowledge_model: 'gpt-4o-mini', image_model: 'dall-e-3', auto_generate_covers: false });
    const [settingsMeta, setSettingsMeta] = useState({ has_user_api_key: false, has_env_api_key: false, active_api_key_source: 'none', defaults: null, available_models: null });
    const [settingsSaved, setSettingsSaved] = useState(false);
    const [settingsSaving, setSettingsSaving] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingItemId, setLoadingItemId] = useState(null);
    const [activeMenu, setActiveMenu] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isCoachMode, setIsCoachMode] = useState(false);
    const [isCoachFullScreen, setIsCoachFullScreen] = useState(false);
    const [coachMessages, setCoachMessages] = useState([]);
    const [coachInput, setCoachInput] = useState('');
    const [isCoachLoading, setIsCoachLoading] = useState(false);
    const [openChapters, setOpenChapters] = useState({});
    const [isSessionMenuOpen, setIsSessionMenuOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [toast, setToast] = useState(null);
    const [isChatModalOpen, setIsChatModalOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [pendingCourseData, setPendingCourseData] = useState(null);
    const [isCourseSettingsModalOpen, setIsCourseSettingsModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [courseSettingsForm, setCourseSettingsForm] = useState({
        title: '', short_title: '', course_description: '', level: '', total_estimated_hours: '',
        course_goal: '', target_user_summary: '', learning_outcomes: [], prerequisites: [],
        color: 'purple', cover_image: null, preview_image: null
    });
    const [courseOutlineForm, setCourseOutlineForm] = useState([]);
    const [isCourseCreateModalOpen, setIsCourseCreateModalOpen] = useState(false);
    const [courseCreateForm, setCourseCreateForm] = useState(emptyCourseCreateForm());
    const [courseCreateOutlineForm, setCourseCreateOutlineForm] = useState(emptyCourseOutline());
    const [microSettings, setMicroSettings] = useState(() => { const s = localStorage.getItem('micro_settings'); return s ? JSON.parse(s) : { courseIds: [], countPerCourse: 1 }; });
    const [isMicroSettingsOpen, setIsMicroSettingsOpen] = useState(false);
    const [isDailyLoading, setIsDailyLoading] = useState(false);
    const [visibleSeries, setVisibleSeries] = useState({ study: true, average: false });
    const [chartPopup, setChartPopup] = useState({ visible: false, data: null, x: 0, y: 0 });
    const [popupHovered, setPopupHovered] = useState(false);
    const [autoGenerateSessionCovers, setAutoGenerateSessionCovers] = useState(() => {
        const val = localStorage.getItem('auto_generate_session_covers');
        return val === null ? false : val === 'true';
    });
    const [chatLevel, setChatLevel] = useState('default');
    const [chatDurationSessions, setChatDurationSessions] = useState(0);
    const [chatLearningStyle, setChatLearningStyle] = useState('default');
    const [chatAttachedFiles, setChatAttachedFiles] = useState([]);
    const [chatSummary, setChatSummary] = useState('');
    const [chatProfile, setChatProfile] = useState({});

    // ── Auth Handlers ──────────────────────────────────────────────────────
    const handleLogout = () => {
        syncNow();
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('userId');
        setToken(null);
        setCurrentUser(null);
        setCourses([]);
        setSelectedCourse(null);
        setViewingItem(null);
        setDailyMicroCourses([]);
        setStats({ total_courses: 0, completed_courses: 0, total_sessions: 0, total_completed_sessions: 0, total_study_time: 0, recent_completed: [], activity_data: [] });
        setInsights([]);
        setSettings({ google_api_key: '', image_api_key: '', content_model: 'gpt-4o-mini', coach_model: 'gpt-4o-mini', knowledge_model: 'gpt-4o-mini', image_model: 'dall-e-3', auto_generate_covers: false });
        setSettingsMeta({ has_user_api_key: false, has_env_api_key: false, active_api_key_source: 'none', defaults: null, available_models: null });
        setCurrentView('courses');
    };

    const applySettingsPayload = (d) => {
        if (!d) return;
        const defs = d.defaults || {};
        setSettings({
            google_api_key:        d.google_api_key || '',
            image_api_key:         d.image_api_key || '',
            content_model:         d.content_model || defs.content_model || 'gpt-4o-mini',
            coach_model:           d.coach_model || defs.coach_model || 'gpt-4o-mini',
            knowledge_model:       d.knowledge_model || defs.knowledge_model || 'gpt-4o-mini',
            image_model:           d.image_model || defs.image_model || 'dall-e-3',
            auto_generate_covers:  d.auto_generate_covers !== undefined ? d.auto_generate_covers : false,
            name:                  d.name || '',
            age:                   d.age || '',
            education:             d.education || '',
            background_experience: d.background_experience || '',
            additional_info:       d.additional_info || ''
        });
        setSettingsMeta({
            has_user_api_key:      Boolean(d.has_user_api_key),
            has_env_api_key:       Boolean(d.has_env_api_key),
            active_api_key_source: d.active_api_key_source || (d.google_api_key ? 'user' : (d.has_env_api_key ? 'env' : 'none')),
            defaults:              d.defaults || null,
            available_models:      d.available_models || null,
        });
        const autoGen = d.auto_generate_covers !== undefined ? d.auto_generate_covers : false;
        setAutoGenerateSessionCovers(autoGen);
        localStorage.setItem('auto_generate_session_covers', autoGen ? 'true' : 'false');
    };

    const loadInitialData = () => {
        fetchCourses(); fetchStats(); fetchInsights();
        api.fetchSettings().then(applySettingsPayload).catch(console.error);
        const todayKey = new Date().toISOString().split('T')[0];
        const stored = localStorage.getItem(`daily_courses_${todayKey}`);
        stored ? setDailyMicroCourses(JSON.parse(stored)) : fetchDailyMicro(false, microSettings);
    };

    // ── Refs ───────────────────────────────────────────────────────────────
    const menuRef = useRef(null);
    const sessionMenuRef = useRef(null);
    const coachScrollRef = useRef(null);
    const chatScrollRef = useRef(null);
    const contentRef = useRef(null);
    const mainScrollRef = useRef(null);
    const coverImageInputRef = useRef(null);
    const createCoverImageInputRef = useRef(null);

    // ── Custom hooks ───────────────────────────────────────────────────────
    const { sidebarRatio, isDragging, startDrag } = useSidebarDrag(contentRef);

    const handleStudyTimeSync = (itemId, newTotal) => {
        // Update selectedCourse items
        setSelectedCourse(prev => {
            if (!prev) return prev;
            const updatedItems = prev.items.map(i => i.id === itemId ? { ...i, study_time: newTotal } : i);
            return { ...prev, items: updatedItems };
        });
        // Update viewingItem if it matches
        if (viewingItem?.id === itemId) {
            setViewingItem(prev => ({ ...prev, study_time: newTotal }));
        }
        // Refresh stats to update daily activity/total time
        fetchStats();
    };

    const { studyTimer, syncNow, isPaused, setIsPaused, setManualTime } = useStudyTimer(viewingItem, currentView, isCoachMode, handleStudyTimeSync);

    // Wrapped state setters that automatically sync study time before transitions
    const changeViewingItem = (item) => {
        syncNow();
        setViewingItem(item);
    };

    const changeSelectedCourse = (course) => {
        syncNow();
        setSelectedCourse(course);
    };

    const handleSidebarNavigate = async (view) => {
        await syncNow();
        setCurrentView(view);
        setSelectedCourse(null);
        setViewingItem(null);
    };

    // ── Helpers ────────────────────────────────────────────────────────────
    const showToast = (message, type = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
    const scrollCoachBottom = () => setTimeout(() => { if (coachScrollRef.current) coachScrollRef.current.scrollTop = coachScrollRef.current.scrollHeight; }, 50);

    // ── Data fetching ──────────────────────────────────────────────────────
    const fetchCourses = () => { setCoursesLoading(true); return api.fetchCourses().then(setCourses).catch(console.error).finally(() => setCoursesLoading(false)); };
    const fetchStats = () => api.fetchStats().then(setStats).catch(console.error);
    const fetchInsights = () => api.fetchInsights().then(setInsights).catch(console.error);

    const loadChatHistory = async (courseId) => {
        try {
            const hist = await api.fetchChatHistory(courseId);
            setCoachMessages(hist?.length > 0 ? hist : [{ role: 'assistant', content: 'سلام! من دستیار هوشمند شما برای این دوره هستم. اگر سوالی دارید بپرسید.' }]);
        } catch { setCoachMessages([{ role: 'assistant', content: 'سلام! من دستیار هوشمند شما برای این دوره هستم.' }]); }
    };

    const selectCourse = async (courseId, keepItem = false) => {
        await syncNow();
        setLoading(true);
        try {
            const course = await api.fetchCourse(courseId);
            setSelectedCourse(course);
            await loadChatHistory(courseId);
            if (!keepItem) { setViewingItem(null); if (mainScrollRef.current) mainScrollRef.current.scrollTo(0, 0); }
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const fetchDailyMicro = async (loadMore = false, settingsOverride = null) => {
        const s = settingsOverride || microSettings;
        setIsDailyLoading(true);
        try {
            const data = await api.fetchDailyMicro(s.countPerCourse, s.courseIds, loadMore ? dailyMicroCourses.map(i => i.item_id) : []);
            const todayKey = new Date().toISOString().split('T')[0];
            const storageKey = `daily_courses_${todayKey}`;
            if (loadMore) {
                setDailyMicroCourses(prev => {
                    const merged = Array.from(new Map([...prev, ...data].map(i => [i.item_id, i])).values());
                    localStorage.setItem(storageKey, JSON.stringify(merged));
                    return merged;
                });
            } else {
                setDailyMicroCourses(data);
                localStorage.setItem(storageKey, JSON.stringify(data));
            }
        } catch (e) { console.error(e); } finally { setIsDailyLoading(false); }
    };

    // ── Effects ────────────────────────────────────────────────────────────
    useEffect(() => {
        const onClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setActiveMenu(null);
            if (sessionMenuRef.current && !sessionMenuRef.current.contains(e.target)) setIsSessionMenuOpen(false);
            const popup = document.getElementById('chart-day-popup');
            if (popup && !popup.contains(e.target)) setChartPopup(p => ({ ...p, visible: false }));
        };
        document.addEventListener('mousedown', onClickOutside);

        const interceptor = axios.interceptors.response.use(
            response => response,
            error => {
                if (error.response && error.response.status === 401) {
                    handleLogout();
                }
                return Promise.reject(error);
            }
        );

        return () => {
            document.removeEventListener('mousedown', onClickOutside);
            axios.interceptors.response.eject(interceptor);
        };
    }, []);

    useEffect(() => {
        if (token) {
            loadInitialData();
        }
    }, [token]);

    useEffect(() => {
        if (viewingItem && contentRef.current) window.scrollTo({ top: contentRef.current.offsetTop - 20, behavior: 'smooth' });
        if (viewingItem) {
            setIsCoachMode(false);
            if (viewingItem.chapter) setOpenChapters(p => ({ ...p, [viewingItem.chapter]: true }));
            if (selectedCourse) localStorage.setItem(`last_session_${selectedCourse.id}`, viewingItem.id);
        }
    }, [viewingItem?.id]);

    useEffect(() => { if (isCoachMode) scrollCoachBottom(); }, [isCoachMode]);

    // Sync daily micro completion status with courses
    useEffect(() => {
        if (!courses.length || !dailyMicroCourses.length) return;
        let changed = false;
        const updated = dailyMicroCourses.map(daily => {
            const item = courses.find(c => c.id === daily.course_id)?.items?.find(i => i.id === daily.item_id);
            if (item && item.is_completed !== daily.is_completed) { changed = true; return { ...daily, is_completed: item.is_completed }; }
            return daily;
        });
        if (changed) {
            setDailyMicroCourses(updated);
            localStorage.setItem(`daily_courses_${new Date().toISOString().split('T')[0]}`, JSON.stringify(updated));
        }
    }, [courses]);

    // ── Action handlers ────────────────────────────────────────────────────
    const generateInsight = async () => {
        setIsInsightLoading(true);
        try { const d = await api.generateInsight(); setInsights(p => [d, ...p]); showToast('بینش جدید با موفقیت ایجاد شد!'); }
        catch { showToast('خطا در ایجاد بینش', 'error'); }
        finally { setIsInsightLoading(false); }
    };

    const generateItem = async (itemId) => {
        const target = selectedCourse.items.find(i => i.id === itemId);
        if (target) setViewingItem({ ...target, content: null });
        setLoadingItemId(itemId); setLoading(true);
        try {
            const res = await api.generateItem(itemId, autoGenerateSessionCovers);
            setViewingItem(prev => (prev && prev.id === itemId) ? res : prev); setLoadingItemId(null);
            const course = await api.fetchCourse(selectedCourse.id);
            setSelectedCourse(course);
            const fresh = course.items.find(i => i.id === itemId);
            if (fresh) setViewingItem(prev => (prev && prev.id === itemId) ? fresh : prev);
        } catch (e) { console.error(e); } finally { setLoadingItemId(null); setLoading(false); }
    };

    const completeItem = async (itemId) => {
        await syncNow(itemId);
        try {
            await api.completeItem(itemId);
            if (viewingItem?.id === itemId) { 
                setViewingItem(v => ({ ...v, is_completed: true })); 
                showToast('تبریک! این درس با موفقیت به پایان رسید.'); 
            }
            // Update selectedCourse items locally for immediate feedback
            setSelectedCourse(prev => {
                if (!prev) return prev;
                return { ...prev, items: prev.items.map(i => i.id === itemId ? { ...i, is_completed: true } : i) };
            });
            fetchStats();
            setDailyMicroCourses(prev => {
                const updated = prev.map(i => i.item_id === itemId ? { ...i, is_completed: true } : i);
                localStorage.setItem(`daily_courses_${new Date().toISOString().split('T')[0]}`, JSON.stringify(updated));
                return updated;
            });
        } catch (e) { console.error(e); }
    };

    const handleMicroCardClick = async (item) => {
        await syncNow();
        setCurrentView('courses'); setLoading(true);
        try {
            const course = await api.fetchCourse(item.course_id);
            setSelectedCourse(course); await loadChatHistory(item.course_id);
            const target = course.items.find(i => i.id === item.item_id);
            if (!target) return;
            if (target.content) { setViewingItem(target); return; }
            setViewingItem({ ...target, content: null }); setLoadingItemId(target.id);
            const gen = await api.generateItem(target.id, autoGenerateSessionCovers);
            setViewingItem(gen);
            const updated = await api.fetchCourse(item.course_id);
            setSelectedCourse(updated);
            const fresh = updated.items.find(i => i.id === target.id);
            if (fresh) setViewingItem(fresh);
            fetchStats();
        } catch (e) { console.error(e); } finally { setLoading(false); setLoadingItemId(null); }
    };

    const deleteCourse = async (id, e) => {
        e.stopPropagation();
        if (!confirm('آیا از حذف این دوره اطمینان دارید؟')) return;
        try { await api.deleteCourse(id); fetchCourses(); setActiveMenu(null); } catch (e) { console.error(e); }
    };

    const togglePublishCourse = async (course) => {
        // Cloned (enrolled) courses cannot be re-published
        if (course.source_course_id) {
            showToast('دوره‌های کپی‌شده از دوره‌های عمومی قابل انتشار مجدد نیستند.', 'error');
            setActiveMenu(null);
            return;
        }
        try {
            const updated = course.is_published
                ? await api.unpublishCourse(course.id)
                : await api.publishCourse(course.id);
            // Reflect publish state across local course list + selected course
            setCourses(prev => prev.map(c => c.id === course.id ? { ...c, is_published: updated.is_published, published_at: updated.published_at } : c));
            setSelectedCourse(prev => prev && prev.id === course.id ? { ...prev, is_published: updated.is_published, published_at: updated.published_at } : prev);
            setActiveMenu(null);
            showToast(course.is_published ? 'دوره از لیست عمومی خارج شد.' : 'دوره با موفقیت برای همه کاربران منتشر شد!');
        } catch (e) {
            console.error(e);
            showToast('خطا در تغییر وضعیت انتشار دوره.', 'error');
        }
    };

    const openGlobalCourses = async () => {
        await syncNow();
        setCurrentView('global');
        setSelectedCourse(null);
        setViewingItem(null);
    };

    const handleEnrolledFromGlobal = () => {
        // Refresh the user's own course list so the new cloned course appears
        fetchCourses();
    };

    const openEnrolledGlobalCourse = async (course) => {
        // Find the user's cloned copy of this global course, then open it
        try {
            const enrollments = await api.fetchEnrolledIds();
            const match = enrollments.find(e => e.source_course_id === course.id);
            if (match) {
                await selectCourse(match.cloned_course_id);
                setCurrentView('courses');
            } else {
                showToast('ابتدا در این دوره ثبت‌نام کنید.', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('خطا در باز کردن دوره', 'error');
        }
    };

    const openEditCourse = async (course) => {
        setActiveMenu(null);
        // Fetch full course detail (course card/list data may lack items) so the outline editor has everything
        let full = course;
        try { full = await api.fetchCourse(course.id); } catch (e) { console.error(e); }
        setEditingCourse(full);
        setCourseSettingsForm({
            title: full.title || '',
            short_title: full.short_title || '',
            course_description: full.course_description || full.description || '',
            level: full.level || '',
            total_estimated_hours: full.total_estimated_hours ?? full.hours ?? '',
            course_goal: full.course_goal || '',
            target_user_summary: full.target_user_summary || '',
            learning_outcomes: full.learning_outcomes || [],
            prerequisites: full.prerequisites || [],
            color: full.color || 'purple',
            cover_image: null,
            preview_image: full.cover_image
        });
        setCourseOutlineForm(buildOutlineChaptersFromCourse(full));
        setIsCourseSettingsModalOpen(true);
    };

    const saveCourseSettings = async (e) => {
        e.preventDefault(); if (!editingCourse) return; setLoading(true);
        try {
            await api.patchCourse(editingCourse.id, {
                title: courseSettingsForm.title,
                short_title: courseSettingsForm.short_title,
                course_description: courseSettingsForm.course_description,
                level: courseSettingsForm.level,
                total_estimated_hours: courseSettingsForm.total_estimated_hours === '' ? 0 : courseSettingsForm.total_estimated_hours,
                course_goal: courseSettingsForm.course_goal,
                target_user_summary: courseSettingsForm.target_user_summary,
                learning_outcomes: courseSettingsForm.learning_outcomes,
                prerequisites: courseSettingsForm.prerequisites,
                color: courseSettingsForm.color
            });
            await api.updateCourseOutline(editingCourse.id, { chapters: courseOutlineForm });
            if (courseSettingsForm.cover_image) await api.uploadCover(editingCourse.id, courseSettingsForm.cover_image);
            fetchCourses();
            if (selectedCourse?.id === editingCourse.id) { const c = await api.fetchCourse(editingCourse.id); setSelectedCourse(c); }
            setIsCourseSettingsModalOpen(false); setEditingCourse(null);
            showToast('تغییرات دوره با موفقیت ذخیره شد.');
        } catch (e) { console.error(e); showToast('خطا در ذخیره تغییرات دوره.', 'error'); } finally { setLoading(false); }
    };

    const openCourseCreateModal = () => {
        setCourseCreateForm(emptyCourseCreateForm());
        setCourseCreateOutlineForm(emptyCourseOutline());
        setIsCourseCreateModalOpen(true);
    };

    const saveCourseCreate = async (e) => {
        e.preventDefault(); setLoading(true);
        try {
            const payload = {
                title: courseCreateForm.title,
                short_title: courseCreateForm.short_title || courseCreateForm.title,
                level: courseCreateForm.level || '',
                total_estimated_hours: courseCreateForm.total_estimated_hours === '' ? 0 : courseCreateForm.total_estimated_hours,
                target_user_summary: courseCreateForm.target_user_summary || '',
                course_goal: courseCreateForm.course_goal || '',
                course_description: courseCreateForm.course_description || '',
                learning_outcomes: courseCreateForm.learning_outcomes || [],
                prerequisites: courseCreateForm.prerequisites || [],
                color: courseCreateForm.color,
                chapters: courseCreateOutlineForm.map(ch => ({
                    chapter_id: ch.chapter_id,
                    title: ch.title,
                    description: ch.description || '',
                    sessions: ch.sessions.map(s => ({
                        session_id: s.session_id || `s_${Date.now()}_${Math.round(Math.random() * 1000)}`,
                        title: s.title,
                        description: s.description || '',
                        learning_objectives: s.learning_objectives || [],
                        key_concepts: s.key_concepts || []
                    }))
                })),
                generate_cover: false
            };
            const res = await api.post('/courses/', payload);
            if (courseCreateForm.cover_image && res?.id) await api.uploadCover(res.id, courseCreateForm.cover_image);
            await fetchCourses();
            setIsCourseCreateModalOpen(false);
            showToast('دوره جدید با موفقیت ایجاد شد.');
            if (res?.id) await selectCourse(res.id);
        } catch (e) { console.error(e); showToast('خطا در ایجاد دوره جدید.', 'error'); } finally { setLoading(false); }
    };

    const sendChatMessage = async () => {
        if ((!chatInput.trim() && chatAttachedFiles.length === 0) || isChatLoading) return;
        
        const images = chatAttachedFiles.filter(f => f.type === 'image').map(f => f.data);
        const audio = chatAttachedFiles.filter(f => f.type === 'audio').map(f => f.data);
        
        const msgs = [...chatMessages, { role: 'user', content: chatInput, images, audio }];
        setChatMessages(msgs); 
        setChatInput(''); 
        setChatAttachedFiles([]);
        setIsChatLoading(true); 
        setPendingCourseData(null);
        
        try {
            const res = await api.chatCourseGen(
                msgs,
                chatLevel,
                chatDurationSessions > 0 ? chatDurationSessions : null,
                chatLearningStyle,
                chatSummary,
                chatProfile
            );
            setChatMessages(p => [...p, { role: 'assistant', content: res.chat_response }]);
            if (res.conversation_summary) setChatSummary(res.conversation_summary);
            if (res.profile) setChatProfile(res.profile);
            if (res.is_complete && res.course_data) setPendingCourseData(res.course_data);
        } catch { 
            setChatMessages(p => [...p, { role: 'assistant', content: 'خطایی رخ داد. لطفا دوباره تلاش کنید.' }]); 
        } finally { 
            setIsChatLoading(false); 
        }
    };

    const acceptCourse = async (generateCover = false) => {
        if (!pendingCourseData) return;
        setChatMessages(p => [...p, { role: 'assistant', content: 'در حال ایجاد دوره...' }]);
        setLoading(true);
        try {
            const courseData = { 
                title: pendingCourseData.title,
                short_title: pendingCourseData.short_title,
                level: pendingCourseData.level,
                total_estimated_hours: pendingCourseData.total_estimated_hours,
                target_user_summary: pendingCourseData.target_user_summary,
                course_goal: pendingCourseData.course_goal,
                course_description: pendingCourseData.course_description,
                learning_outcomes: pendingCourseData.learning_outcomes,
                prerequisites: pendingCourseData.prerequisites,
                chapters: pendingCourseData.chapters,
                generate_cover: generateCover 
            };
            const res = await api.post('/courses/', courseData);
            setIsChatModalOpen(false); setPendingCourseData(null);
            if (res?.id) await selectCourse(res.id);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const sendCoachMessage = async () => {
        if (!coachInput.trim() || isCoachLoading || !selectedCourse || !viewingItem) return;
        const msg = coachInput;
        setCoachMessages(p => [...p, { role: 'user', content: msg }]);
        setCoachInput(''); setIsCoachLoading(true);
        try {
            let first = true;
            await api.coachStream(selectedCourse.id, viewingItem.id, msg, (full) => {
                setIsCoachLoading(false);
                if (first) { 
                    setCoachMessages(p => [...p, { role: 'assistant', content: full }]); 
                    first = false; 
                }
                else {
                    setCoachMessages(p => { const n = [...p]; n[n.length - 1].content = full; return n; });
                }
            });
        } catch { setCoachMessages(p => [...p, { role: 'assistant', content: 'خطایی رخ داد. لطفا دوباره تلاش کنید.' }]); }
        finally { setIsCoachLoading(false); }
    };

    const openChatModal = () => {
        setIsChatModalOpen(true);
        setChatMessages([{ role: 'assistant', content: 'سلام! من بلو هستم، دستیار هوشمند شما برای طراحی دوره‌های آموزشی شخصی‌سازی شده. چه موضوعی را دوست دارید یاد بگیرید؟' }]);
        setChatInput(''); 
        setPendingCourseData(null);
        setChatLevel('default');
        setChatDurationSessions(0);
        setChatLearningStyle('default');
        setChatAttachedFiles([]);
        setChatSummary('');
        setChatProfile({});
    };

    const clipboardWrite = (text) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }
        // Fallback for non-HTTPS / older browsers
        const el = document.createElement('textarea');
        el.value = text; el.style.position = 'fixed'; el.style.opacity = '0';
        document.body.appendChild(el); el.focus(); el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        return Promise.resolve();
    };

    const copyContent = () => {
        if (!viewingItem?.content) return;
        const md = `## ${viewingItem.title}\n\n${viewingItem.content}`;
        clipboardWrite(md).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(console.error);
    };

    const copyCourseContent = (course) => {
        if (!course) return;
        const lines = [];
        lines.push(`# ${course.title}`);
        if (course.course_description || course.description) lines.push(`\n${course.course_description || course.description}`);
        if (course.level) lines.push(`\n**سطح:** ${course.level}`);
        if (course.total_estimated_hours || course.hours) lines.push(`**زمان تخمینی:** ${course.total_estimated_hours || course.hours} ساعت`);
        if (course.course_goal) lines.push(`\n**هدف دوره:** ${course.course_goal}`);
        if (course.target_user_summary) lines.push(`**مخاطب:** ${course.target_user_summary}`);
        const outcomes = course.learning_outcomes || [];
        if (outcomes.length) { lines.push('\n**دستاوردهای یادگیری:**'); outcomes.forEach(o => lines.push(`- ${o}`)); }
        const prereqs = course.prerequisites || [];
        if (prereqs.length) { lines.push('\n**پیشنیازها:**'); prereqs.forEach(p => lines.push(`- ${p}`)); }

        // Group items by chapter
        const items = course.items || [];
        const chapters = [];
        const chapterMap = {};
        items.forEach(item => {
            const ch = item.chapter || 'بدون فصل';
            if (!chapterMap[ch]) { chapterMap[ch] = []; chapters.push(ch); }
            chapterMap[ch].push(item);
        });
        chapters.forEach((ch, idx) => {
            lines.push(`\n# ${idx + 1}. ${ch}`);
            chapterMap[ch].forEach(item => {
                lines.push(`\n## ${item.title}`);
                if (item.content) lines.push(`\n${item.content}`);
                else lines.push('\n*محتوا هنوز تولید نشده است.*');
            });
        });

        clipboardWrite(lines.join('\n')).then(() => showToast('محتوای دوره کپی شد!')).catch(console.error);
    };

    const vColor = selectedCourse ? getCourseColor(selectedCourse.color) : getCourseColor('purple');

    // Today's reading minutes from activity_data
    const todayIso = new Date().toISOString().split('T')[0];
    const todayActivity = stats.activity_data.find(d => d.date === todayIso);
    const dailyReadingMinutes = todayActivity ? todayActivity.minutes : 0;

    // ── Render ─────────────────────────────────────────────────────────────
    if (!token) {
        return <AuthView onAuthSuccess={(t, u) => { setToken(t); setCurrentUser(u); }} />;
    }

    return (
        <div className="min-h-screen bg-dark text-slate-200 relative overflow-clip flex flex-col md:flex-row">
            {/* Toast */}
            {toast && (
                <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="bg-dark-lightest/80 backdrop-blur-xl border border-green-500/30 px-6 py-4 rounded-2xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)] flex items-center gap-4">
                        <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center text-green-400">
                            <window.Icons.CheckCircle size={24} />
                        </div>
                        <p className="text-white font-bold text-sm">{toast.message}</p>
                    </div>
                </div>
            )}

            {/* Background glows */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
                <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-primary/20 blur-[100px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[30rem] h-[30rem] bg-indigo-500/10 blur-[120px] rounded-full" />
            </div>

            <Sidebar currentView={currentView} onNavigate={handleSidebarNavigate} onOpenChatModal={openChatModal} onOpenCourseCreateModal={openCourseCreateModal} onLogout={handleLogout} />

            <main ref={mainScrollRef} className="flex-1 h-screen overflow-y-auto p-4 md:p-8 relative">
                <div className="max-w-6xl mx-auto pb-12">
                    {currentView === 'courses' && (
                        <CoursesView
                            courses={courses} selectedCourse={selectedCourse} viewingItem={viewingItem} setViewingItem={changeViewingItem}
                            onOpenChatModal={openChatModal}
                            onSelectCourse={selectCourse} onBack={() => changeSelectedCourse(null)} onEditCourse={openEditCourse}
                            onTogglePublish={togglePublishCourse} onOpenGlobalCourses={openGlobalCourses}
                            onDeleteCourse={deleteCourse} onGenerateItem={generateItem} onCompleteItem={completeItem}
                            onQuizSubmitted={(res) => {
                                showToast(`آزمون ثبت شد! نمره شما: ${Math.round(res.score_percent)}%`);
                                fetchStats();
                                setTimeout(() => fetchStats(), 5000);
                            }}
                            autoGenerateSessionCovers={autoGenerateSessionCovers} setAutoGenerateSessionCovers={setAutoGenerateSessionCovers}
                            onCopyContent={copyContent} onCopyCourseContent={copyCourseContent} onSendCoach={sendCoachMessage}
                            activeMenu={activeMenu} setActiveMenu={setActiveMenu} menuRef={menuRef}
                            sessionMenuRef={sessionMenuRef} isSessionMenuOpen={isSessionMenuOpen} setIsSessionMenuOpen={setIsSessionMenuOpen}
                            copied={copied} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen}
                            isCoachMode={isCoachMode} setIsCoachMode={setIsCoachMode}
                            isCoachFullScreen={isCoachFullScreen} setIsCoachFullScreen={setIsCoachFullScreen}
                            coachMessages={coachMessages} coachInput={coachInput} setCoachInput={setCoachInput}
                            isCoachLoading={isCoachLoading} coachScrollRef={coachScrollRef}
                            openChapters={openChapters} setOpenChapters={setOpenChapters}
                            studyTimer={studyTimer} loadingItemId={loadingItemId}
                            sidebarRatio={sidebarRatio} isDragging={isDragging} startDrag={startDrag} contentRef={contentRef}
                            isTimerPaused={isPaused} setIsTimerPaused={setIsPaused} onManualTimeUpdate={setManualTime}
                            coursesLoading={coursesLoading}
                        />
                    )}
                    {currentView === 'global' && (
                        <GlobalCoursesView
                            onBack={() => setCurrentView('courses')}
                            onEnrolled={handleEnrolledFromGlobal}
                            onOpenCourse={openEnrolledGlobalCourse}
                            showToast={showToast}
                        />
                    )}
                    {currentView === 'micro' && (
                        <MicroView
                            dailyMicroCourses={dailyMicroCourses} courses={courses}
                            microSettings={microSettings} setMicroSettings={setMicroSettings}
                            onLoadMore={() => fetchDailyMicro(true)} onCardClick={handleMicroCardClick}
                            isDailyLoading={isDailyLoading}
                            onApplySettings={async () => { localStorage.setItem('micro_settings', JSON.stringify(microSettings)); setIsMicroSettingsOpen(false); await fetchDailyMicro(false, microSettings); }}
                            isMicroSettingsOpen={isMicroSettingsOpen} setIsMicroSettingsOpen={setIsMicroSettingsOpen}
                            dailyReadingMinutes={dailyReadingMinutes}
                        />
                    )}
                    {currentView === 'progress' && (
                        <ProgressView
                            stats={stats} insights={insights} isInsightLoading={isInsightLoading}
                            onGenerateInsight={generateInsight} onSessionClick={handleMicroCardClick}
                            visibleSeries={visibleSeries} setVisibleSeries={setVisibleSeries}
                            chartPopup={chartPopup} setChartPopup={setChartPopup}
                            popupHovered={popupHovered} setPopupHovered={setPopupHovered}
                            fetchStats={fetchStats}
                            showToast={showToast}
                        />
                    )}
                    {currentView === 'settings' && (
                        <SettingsView
                            settings={settings}
                            setSettings={setSettings}
                            settingsMeta={settingsMeta}
                            saved={settingsSaved}
                            saving={settingsSaving}
                            onSave={async (e) => {
                                e.preventDefault();
                                setSettingsSaving(true);
                                try {
                                    const res = await api.saveSettings(settings);
                                    if (res && res.settings) {
                                        applySettingsPayload(res.settings);
                                    }
                                    setSettingsSaved(true);
                                    showToast('تنظیمات با موفقیت ذخیره شد.');
                                    setTimeout(() => setSettingsSaved(false), 3000);
                                } catch (err) {
                                    console.error(err);
                                    showToast('خطا در ذخیره تنظیمات. لطفاً دوباره تلاش کنید.', 'error');
                                } finally {
                                    setSettingsSaving(false);
                                }
                            }}
                            currentUser={currentUser}
                            onLogout={handleLogout}
                        />
                    )}
                </div>
            </main>

            {/* Modals */}
            {isChatModalOpen && (
                <ChatModal messages={chatMessages} input={chatInput} setInput={setChatInput} isLoading={isChatLoading}
                    onSend={sendChatMessage} onClose={() => setIsChatModalOpen(false)}
                    pendingCourseData={pendingCourseData} onAcceptCourse={acceptCourse}
                    autoGenerateSessionCovers={autoGenerateSessionCovers}
                    level={chatLevel} setLevel={setChatLevel}
                    durationSessions={chatDurationSessions} setDurationSessions={setChatDurationSessions}
                    learningStyle={chatLearningStyle} setLearningStyle={setChatLearningStyle}
                    attachedFiles={chatAttachedFiles} setAttachedFiles={setChatAttachedFiles} />
            )}
            {isCoachFullScreen && isCoachMode && (
                <CoachFullScreenModal messages={coachMessages} input={coachInput} setInput={setCoachInput}
                    isLoading={isCoachLoading} onSend={sendCoachMessage}
                    onMinimize={() => setIsCoachFullScreen(false)}
                    onClose={() => { setIsCoachFullScreen(false); setIsCoachMode(false); }}
                    viewingItem={viewingItem} courseColor={vColor} />
            )}
            {isCourseSettingsModalOpen && editingCourse && (
                <CourseSettingsModal course={editingCourse} form={courseSettingsForm} setForm={setCourseSettingsForm}
                    outlineChapters={courseOutlineForm} setOutlineChapters={setCourseOutlineForm}
                    onSave={saveCourseSettings} onClose={() => setIsCourseSettingsModalOpen(false)}
                    loading={loading} coverInputRef={coverImageInputRef} />
            )}
            {isCourseCreateModalOpen && (
                <CourseCreateModal form={courseCreateForm} setForm={setCourseCreateForm}
                    outlineChapters={courseCreateOutlineForm} setOutlineChapters={setCourseCreateOutlineForm}
                    onSave={saveCourseCreate} onClose={() => setIsCourseCreateModalOpen(false)}
                    loading={loading} coverInputRef={createCoverImageInputRef} />
            )}
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
=======
const { useState, useEffect, useRef } = React;

// Groups a course's flat outline_items list into chapter->sessions form for the outline editor
function buildOutlineChaptersFromCourse(course) {
    const chapters = [];
    const chapterMap = {};
    (course.items || []).slice().sort((a, b) => a.order - b.order).forEach(item => {
        const key = item.chapter_id || item.chapter || 'بدون فصل';
        if (!chapterMap[key]) {
            chapterMap[key] = { chapter_id: item.chapter_id || key, title: item.chapter || 'بدون فصل', description: '', sessions: [] };
            chapters.push(chapterMap[key]);
        }
        chapterMap[key].sessions.push({
            id: item.id,
            session_id: item.session_id || '',
            title: item.title,
            description: item.description || '',
            learning_objectives: item.learning_objectives || [],
            key_concepts: item.key_concepts || []
        });
    });
    return chapters;
}

function emptyCourseCreateForm() {
    return {
        title: '', short_title: '', course_description: '', level: '', total_estimated_hours: '',
        course_goal: '', target_user_summary: '', learning_outcomes: [], prerequisites: [],
        color: 'purple', cover_image: null, preview_image: null
    };
}

function emptyCourseOutline() {
    return [{
        chapter_id: `ch_${Date.now()}`, title: '', description: '',
        sessions: [{ id: null, session_id: `s_${Date.now()}`, title: '', description: '', learning_objectives: [], key_concepts: [] }]
    }];
}

function App() {
    // ── State ──────────────────────────────────────────────────────────────
    const [token, setToken] = useState(() => localStorage.getItem('token') || null);
    const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('username') || null);
    const [courses, setCourses] = useState([]);
    const [coursesLoading, setCoursesLoading] = useState(true);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [viewingItem, setViewingItem] = useState(null);
    const [currentView, setCurrentView] = useState('courses');
    const [dailyMicroCourses, setDailyMicroCourses] = useState([]);
    const [stats, setStats] = useState({ total_courses: 0, completed_courses: 0, total_sessions: 0, total_completed_sessions: 0, total_study_time: 0, recent_completed: [], activity_data: [] });
    const [insights, setInsights] = useState([]);
    const [isInsightLoading, setIsInsightLoading] = useState(false);
    const [settings, setSettings] = useState({ google_api_key: '', content_model: '', coach_model: '', knowledge_model: '', image_model: '' });
    const [settingsSaved, setSettingsSaved] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loadingItemId, setLoadingItemId] = useState(null);
    const [activeMenu, setActiveMenu] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isCoachMode, setIsCoachMode] = useState(false);
    const [isCoachFullScreen, setIsCoachFullScreen] = useState(false);
    const [coachMessages, setCoachMessages] = useState([]);
    const [coachInput, setCoachInput] = useState('');
    const [selectedCoachAction, setSelectedCoachAction] = useState(null);
    const [coachAttachedMedia, setCoachAttachedMedia] = useState([]);
    const [isCoachLoading, setIsCoachLoading] = useState(false);
    const [openChapters, setOpenChapters] = useState({});
    const [isSessionMenuOpen, setIsSessionMenuOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [toast, setToast] = useState(null);
    const [isChatModalOpen, setIsChatModalOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);
    const [pendingCourseData, setPendingCourseData] = useState(null);
    const [isCourseSettingsModalOpen, setIsCourseSettingsModalOpen] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [courseSettingsForm, setCourseSettingsForm] = useState({
        title: '', short_title: '', course_description: '', level: '', total_estimated_hours: '',
        course_goal: '', target_user_summary: '', learning_outcomes: [], prerequisites: [],
        color: 'purple', cover_image: null, preview_image: null
    });
    const [courseOutlineForm, setCourseOutlineForm] = useState([]);
    const [isCourseCreateModalOpen, setIsCourseCreateModalOpen] = useState(false);
    const [courseCreateForm, setCourseCreateForm] = useState(emptyCourseCreateForm());
    const [courseCreateOutlineForm, setCourseCreateOutlineForm] = useState(emptyCourseOutline());
    const [microSettings, setMicroSettings] = useState(() => { const s = localStorage.getItem('micro_settings'); return s ? JSON.parse(s) : { courseIds: [], countPerCourse: 1 }; });
    const [isMicroSettingsOpen, setIsMicroSettingsOpen] = useState(false);
    const [isDailyLoading, setIsDailyLoading] = useState(false);
    const [visibleSeries, setVisibleSeries] = useState({ study: true, average: false });
    const [chartPopup, setChartPopup] = useState({ visible: false, data: null, x: 0, y: 0 });
    const [popupHovered, setPopupHovered] = useState(false);
    const [autoGenerateSessionCovers, setAutoGenerateSessionCovers] = useState(() => {
        const val = localStorage.getItem('auto_generate_session_covers');
        return val === null ? false : val === 'true';
    });
    const [chatLevel, setChatLevel] = useState('default');
    const [chatDurationSessions, setChatDurationSessions] = useState(0);
    const [chatLearningStyle, setChatLearningStyle] = useState('default');
    const [chatAttachedFiles, setChatAttachedFiles] = useState([]);
    const [chatSummary, setChatSummary] = useState('');
    const [chatProfile, setChatProfile] = useState({});

    // ── Auth Handlers ──────────────────────────────────────────────────────
    const handleLogout = () => {
        syncNow();
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('userId');
        setToken(null);
        setCurrentUser(null);
        setCourses([]);
        setSelectedCourse(null);
        setViewingItem(null);
        setDailyMicroCourses([]);
        setStats({ total_courses: 0, completed_courses: 0, total_sessions: 0, total_completed_sessions: 0, total_study_time: 0, recent_completed: [], activity_data: [] });
        setInsights([]);
        setCurrentView('courses');
    };

    const loadInitialData = () => {
        fetchCourses(); fetchStats(); fetchInsights();
        api.fetchSettings().then(d => {
            setSettings({
                google_api_key:        d.google_api_key || '',
                image_api_key:         d.image_api_key || '',
                content_model:         d.content_model || 'gemini-flash-latest',
                coach_model:           d.coach_model || 'gemini-flash-latest',
                knowledge_model:       d.knowledge_model || 'gemini-flash-lite-latest',
                image_model:           d.image_model || 'gemini-2.5-flash-image',
                auto_generate_covers:  d.auto_generate_covers !== undefined ? d.auto_generate_covers : false,
                name:                  d.name || '',
                age:                   d.age || '',
                education:             d.education || '',
                background_experience: d.background_experience || '',
                additional_info:       d.additional_info || ''
            });
            const autoGen = d.auto_generate_covers !== undefined ? d.auto_generate_covers : false;
            setAutoGenerateSessionCovers(autoGen);
            localStorage.setItem('auto_generate_session_covers', autoGen ? 'true' : 'false');
        }).catch(console.error);
        const todayKey = new Date().toISOString().split('T')[0];
        const stored = localStorage.getItem(`daily_courses_${todayKey}`);
        stored ? setDailyMicroCourses(JSON.parse(stored)) : fetchDailyMicro(false, microSettings);
    };

    // ── Refs ───────────────────────────────────────────────────────────────
    const menuRef = useRef(null);
    const sessionMenuRef = useRef(null);
    const coachScrollRef = useRef(null);
    const chatScrollRef = useRef(null);
    const contentRef = useRef(null);
    const mainScrollRef = useRef(null);
    const coverImageInputRef = useRef(null);
    const createCoverImageInputRef = useRef(null);

    // ── Custom hooks ───────────────────────────────────────────────────────
    const { sidebarRatio, isDragging, startDrag } = useSidebarDrag(contentRef);

    const handleStudyTimeSync = (itemId, newTotal) => {
        // Update selectedCourse items
        setSelectedCourse(prev => {
            if (!prev) return prev;
            const updatedItems = prev.items.map(i => i.id === itemId ? { ...i, study_time: newTotal } : i);
            return { ...prev, items: updatedItems };
        });
        // Update viewingItem if it matches
        if (viewingItem?.id === itemId) {
            setViewingItem(prev => ({ ...prev, study_time: newTotal }));
        }
        // Refresh stats to update daily activity/total time
        fetchStats();
    };

    const { studyTimer, syncNow, isPaused, setIsPaused, setManualTime } = useStudyTimer(viewingItem, currentView, isCoachMode, handleStudyTimeSync);

    // Wrapped state setters that automatically sync study time before transitions
    const changeViewingItem = (item) => {
        syncNow();
        setViewingItem(item);
    };

    const changeSelectedCourse = (course) => {
        syncNow();
        setSelectedCourse(course);
    };

    const handleSidebarNavigate = async (view) => {
        await syncNow();
        setCurrentView(view);
        setSelectedCourse(null);
        setViewingItem(null);
    };

    // ── Helpers ────────────────────────────────────────────────────────────
    const showToast = (message, type = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
    const scrollCoachBottom = () => setTimeout(() => { if (coachScrollRef.current) coachScrollRef.current.scrollTop = coachScrollRef.current.scrollHeight; }, 50);

    // ── Data fetching ──────────────────────────────────────────────────────
    const fetchCourses = () => { setCoursesLoading(true); return api.fetchCourses().then(setCourses).catch(console.error).finally(() => setCoursesLoading(false)); };
    const fetchStats = () => api.fetchStats().then(setStats).catch(console.error);
    const fetchInsights = () => api.fetchInsights().then(setInsights).catch(console.error);

    const loadChatHistory = async (courseId) => {
        try {
            const hist = await api.fetchChatHistory(courseId);
            setCoachMessages(hist?.length > 0 ? hist : [{ role: 'assistant', content: 'سلام! من دستیار هوشمند شما برای این دوره هستم. اگر سوالی دارید بپرسید.' }]);
        } catch { setCoachMessages([{ role: 'assistant', content: 'سلام! من دستیار هوشمند شما برای این دوره هستم.' }]); }
    };

    const selectCourse = async (courseId, keepItem = false) => {
        await syncNow();
        setLoading(true);
        try {
            const course = await api.fetchCourse(courseId);
            setSelectedCourse(course);
            await loadChatHistory(courseId);
            if (!keepItem) { setViewingItem(null); if (mainScrollRef.current) mainScrollRef.current.scrollTo(0, 0); }
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const fetchDailyMicro = async (loadMore = false, settingsOverride = null) => {
        const s = settingsOverride || microSettings;
        setIsDailyLoading(true);
        try {
            const data = await api.fetchDailyMicro(s.countPerCourse, s.courseIds, loadMore ? dailyMicroCourses.map(i => i.item_id) : []);
            const todayKey = new Date().toISOString().split('T')[0];
            const storageKey = `daily_courses_${todayKey}`;
            if (loadMore) {
                setDailyMicroCourses(prev => {
                    const merged = Array.from(new Map([...prev, ...data].map(i => [i.item_id, i])).values());
                    localStorage.setItem(storageKey, JSON.stringify(merged));
                    return merged;
                });
            } else {
                setDailyMicroCourses(data);
                localStorage.setItem(storageKey, JSON.stringify(data));
            }
        } catch (e) { console.error(e); } finally { setIsDailyLoading(false); }
    };

    // ── Effects ────────────────────────────────────────────────────────────
    useEffect(() => {
        const onClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setActiveMenu(null);
            if (sessionMenuRef.current && !sessionMenuRef.current.contains(e.target)) setIsSessionMenuOpen(false);
            const popup = document.getElementById('chart-day-popup');
            if (popup && !popup.contains(e.target)) setChartPopup(p => ({ ...p, visible: false }));
        };
        document.addEventListener('mousedown', onClickOutside);

        const interceptor = axios.interceptors.response.use(
            response => response,
            error => {
                if (error.response && error.response.status === 401) {
                    handleLogout();
                }
                return Promise.reject(error);
            }
        );

        return () => {
            document.removeEventListener('mousedown', onClickOutside);
            axios.interceptors.response.eject(interceptor);
        };
    }, []);

    useEffect(() => {
        if (token) {
            loadInitialData();
        }
    }, [token]);

    useEffect(() => {
        if (viewingItem && contentRef.current) window.scrollTo({ top: contentRef.current.offsetTop - 20, behavior: 'smooth' });
        if (viewingItem) {
            setIsCoachMode(false);
            if (viewingItem.chapter) setOpenChapters(p => ({ ...p, [viewingItem.chapter]: true }));
            if (selectedCourse) localStorage.setItem(`last_session_${selectedCourse.id}`, viewingItem.id);
        }
    }, [viewingItem?.id]);

    useEffect(() => { if (isCoachMode) scrollCoachBottom(); }, [isCoachMode]);

    // Sync daily micro completion status with courses
    useEffect(() => {
        if (!courses.length || !dailyMicroCourses.length) return;
        let changed = false;
        const updated = dailyMicroCourses.map(daily => {
            const item = courses.find(c => c.id === daily.course_id)?.items?.find(i => i.id === daily.item_id);
            if (item && item.is_completed !== daily.is_completed) { changed = true; return { ...daily, is_completed: item.is_completed }; }
            return daily;
        });
        if (changed) {
            setDailyMicroCourses(updated);
            localStorage.setItem(`daily_courses_${new Date().toISOString().split('T')[0]}`, JSON.stringify(updated));
        }
    }, [courses]);

    // ── Action handlers ────────────────────────────────────────────────────
    const generateInsight = async () => {
        setIsInsightLoading(true);
        try { const d = await api.generateInsight(); setInsights(p => [d, ...p]); showToast('بینش جدید با موفقیت ایجاد شد!'); }
        catch { showToast('خطا در ایجاد بینش', 'error'); }
        finally { setIsInsightLoading(false); }
    };

    const generateItem = async (itemId) => {
        const target = selectedCourse.items.find(i => i.id === itemId);
        if (target) setViewingItem({ ...target, content: null });
        setLoadingItemId(itemId); setLoading(true);
        try {
            const res = await api.generateItem(itemId, autoGenerateSessionCovers);
            setViewingItem(prev => (prev && prev.id === itemId) ? res : prev); setLoadingItemId(null);
            const course = await api.fetchCourse(selectedCourse.id);
            setSelectedCourse(course);
            const fresh = course.items.find(i => i.id === itemId);
            if (fresh) setViewingItem(prev => (prev && prev.id === itemId) ? fresh : prev);
        } catch (e) { console.error(e); } finally { setLoadingItemId(null); setLoading(false); }
    };

    const completeItem = async (itemId) => {
        await syncNow(itemId);
        try {
            await api.completeItem(itemId);
            if (viewingItem?.id === itemId) { 
                setViewingItem(v => ({ ...v, is_completed: true })); 
                showToast('تبریک! این درس با موفقیت به پایان رسید.'); 
            }
            // Update selectedCourse items locally for immediate feedback
            setSelectedCourse(prev => {
                if (!prev) return prev;
                return { ...prev, items: prev.items.map(i => i.id === itemId ? { ...i, is_completed: true } : i) };
            });
            fetchStats();
            setDailyMicroCourses(prev => {
                const updated = prev.map(i => i.item_id === itemId ? { ...i, is_completed: true } : i);
                localStorage.setItem(`daily_courses_${new Date().toISOString().split('T')[0]}`, JSON.stringify(updated));
                return updated;
            });
        } catch (e) { console.error(e); }
    };

    const handleMicroCardClick = async (item) => {
        await syncNow();
        setCurrentView('courses'); setLoading(true);
        try {
            const course = await api.fetchCourse(item.course_id);
            setSelectedCourse(course); await loadChatHistory(item.course_id);
            const target = course.items.find(i => i.id === item.item_id);
            if (!target) return;
            if (target.content) { setViewingItem(target); return; }
            setViewingItem({ ...target, content: null }); setLoadingItemId(target.id);
            const gen = await api.generateItem(target.id, autoGenerateSessionCovers);
            setViewingItem(gen);
            const updated = await api.fetchCourse(item.course_id);
            setSelectedCourse(updated);
            const fresh = updated.items.find(i => i.id === target.id);
            if (fresh) setViewingItem(fresh);
            fetchStats();
        } catch (e) { console.error(e); } finally { setLoading(false); setLoadingItemId(null); }
    };

    const deleteCourse = async (id, e) => {
        e.stopPropagation();
        if (!confirm('آیا از حذف این دوره اطمینان دارید؟')) return;
        try { await api.deleteCourse(id); fetchCourses(); setActiveMenu(null); } catch (e) { console.error(e); }
    };

    const togglePublishCourse = async (course) => {
        // Cloned (enrolled) courses cannot be re-published
        if (course.source_course_id) {
            showToast('دوره‌های کپی‌شده از دوره‌های عمومی قابل انتشار مجدد نیستند.', 'error');
            setActiveMenu(null);
            return;
        }
        try {
            const updated = course.is_published
                ? await api.unpublishCourse(course.id)
                : await api.publishCourse(course.id);
            // Reflect publish state across local course list + selected course
            setCourses(prev => prev.map(c => c.id === course.id ? { ...c, is_published: updated.is_published, published_at: updated.published_at } : c));
            setSelectedCourse(prev => prev && prev.id === course.id ? { ...prev, is_published: updated.is_published, published_at: updated.published_at } : prev);
            setActiveMenu(null);
            showToast(course.is_published ? 'دوره از لیست عمومی خارج شد.' : 'دوره با موفقیت برای همه کاربران منتشر شد!');
        } catch (e) {
            console.error(e);
            showToast('خطا در تغییر وضعیت انتشار دوره.', 'error');
        }
    };

    const openGlobalCourses = async () => {
        await syncNow();
        setCurrentView('global');
        setSelectedCourse(null);
        setViewingItem(null);
    };

    const handleEnrolledFromGlobal = () => {
        // Refresh the user's own course list so the new cloned course appears
        fetchCourses();
    };

    const openEnrolledGlobalCourse = async (course) => {
        // Find the user's cloned copy of this global course, then open it
        try {
            const enrollments = await api.fetchEnrolledIds();
            const match = enrollments.find(e => e.source_course_id === course.id);
            if (match) {
                await selectCourse(match.cloned_course_id);
                setCurrentView('courses');
            } else {
                showToast('ابتدا در این دوره ثبت‌نام کنید.', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('خطا در باز کردن دوره', 'error');
        }
    };

    const openEditCourse = async (course) => {
        setActiveMenu(null);
        // Fetch full course detail (course card/list data may lack items) so the outline editor has everything
        let full = course;
        try { full = await api.fetchCourse(course.id); } catch (e) { console.error(e); }
        setEditingCourse(full);
        setCourseSettingsForm({
            title: full.title || '',
            short_title: full.short_title || '',
            course_description: full.course_description || full.description || '',
            level: full.level || '',
            total_estimated_hours: full.total_estimated_hours ?? full.hours ?? '',
            course_goal: full.course_goal || '',
            target_user_summary: full.target_user_summary || '',
            learning_outcomes: full.learning_outcomes || [],
            prerequisites: full.prerequisites || [],
            color: full.color || 'purple',
            cover_image: null,
            preview_image: full.cover_image
        });
        setCourseOutlineForm(buildOutlineChaptersFromCourse(full));
        setIsCourseSettingsModalOpen(true);
    };

    const saveCourseSettings = async (e) => {
        e.preventDefault(); if (!editingCourse) return; setLoading(true);
        try {
            await api.patchCourse(editingCourse.id, {
                title: courseSettingsForm.title,
                short_title: courseSettingsForm.short_title,
                course_description: courseSettingsForm.course_description,
                level: courseSettingsForm.level,
                total_estimated_hours: courseSettingsForm.total_estimated_hours === '' ? 0 : courseSettingsForm.total_estimated_hours,
                course_goal: courseSettingsForm.course_goal,
                target_user_summary: courseSettingsForm.target_user_summary,
                learning_outcomes: courseSettingsForm.learning_outcomes,
                prerequisites: courseSettingsForm.prerequisites,
                color: courseSettingsForm.color
            });
            await api.updateCourseOutline(editingCourse.id, { chapters: courseOutlineForm });
            if (courseSettingsForm.cover_image) await api.uploadCover(editingCourse.id, courseSettingsForm.cover_image);
            fetchCourses();
            if (selectedCourse?.id === editingCourse.id) { const c = await api.fetchCourse(editingCourse.id); setSelectedCourse(c); }
            setIsCourseSettingsModalOpen(false); setEditingCourse(null);
            showToast('تغییرات دوره با موفقیت ذخیره شد.');
        } catch (e) { console.error(e); showToast('خطا در ذخیره تغییرات دوره.', 'error'); } finally { setLoading(false); }
    };

    const openCourseCreateModal = () => {
        setCourseCreateForm(emptyCourseCreateForm());
        setCourseCreateOutlineForm(emptyCourseOutline());
        setIsCourseCreateModalOpen(true);
    };

    const saveCourseCreate = async (e) => {
        e.preventDefault(); setLoading(true);
        try {
            const payload = {
                title: courseCreateForm.title,
                short_title: courseCreateForm.short_title || courseCreateForm.title,
                level: courseCreateForm.level || '',
                total_estimated_hours: courseCreateForm.total_estimated_hours === '' ? 0 : courseCreateForm.total_estimated_hours,
                target_user_summary: courseCreateForm.target_user_summary || '',
                course_goal: courseCreateForm.course_goal || '',
                course_description: courseCreateForm.course_description || '',
                learning_outcomes: courseCreateForm.learning_outcomes || [],
                prerequisites: courseCreateForm.prerequisites || [],
                color: courseCreateForm.color,
                chapters: courseCreateOutlineForm.map(ch => ({
                    chapter_id: ch.chapter_id,
                    title: ch.title,
                    description: ch.description || '',
                    sessions: ch.sessions.map(s => ({
                        session_id: s.session_id || `s_${Date.now()}_${Math.round(Math.random() * 1000)}`,
                        title: s.title,
                        description: s.description || '',
                        learning_objectives: s.learning_objectives || [],
                        key_concepts: s.key_concepts || []
                    }))
                })),
                generate_cover: false
            };
            const res = await api.post('/courses/', payload);
            if (courseCreateForm.cover_image && res?.id) await api.uploadCover(res.id, courseCreateForm.cover_image);
            await fetchCourses();
            setIsCourseCreateModalOpen(false);
            showToast('دوره جدید با موفقیت ایجاد شد.');
            if (res?.id) await selectCourse(res.id);
        } catch (e) { console.error(e); showToast('خطا در ایجاد دوره جدید.', 'error'); } finally { setLoading(false); }
    };

    const sendChatMessage = async () => {
        if ((!chatInput.trim() && chatAttachedFiles.length === 0) || isChatLoading) return;
        
        const images = chatAttachedFiles.filter(f => f.type === 'image').map(f => f.data);
        const audio = chatAttachedFiles.filter(f => f.type === 'audio').map(f => f.data);
        
        const msgs = [...chatMessages, { role: 'user', content: chatInput, images, audio }];
        setChatMessages(msgs); 
        setChatInput(''); 
        setChatAttachedFiles([]);
        setIsChatLoading(true); 
        setPendingCourseData(null);
        
        try {
            const res = await api.chatCourseGen(
                msgs,
                chatLevel,
                chatDurationSessions > 0 ? chatDurationSessions : null,
                chatLearningStyle,
                chatSummary,
                chatProfile
            );
            setChatMessages(p => [...p, { role: 'assistant', content: res.chat_response }]);
            if (res.conversation_summary) setChatSummary(res.conversation_summary);
            if (res.profile) setChatProfile(res.profile);
            if (res.is_complete && res.course_data) setPendingCourseData(res.course_data);
        } catch { 
            setChatMessages(p => [...p, { role: 'assistant', content: 'خطایی رخ داد. لطفا دوباره تلاش کنید.' }]); 
        } finally { 
            setIsChatLoading(false); 
        }
    };

    const acceptCourse = async (generateCover = false) => {
        if (!pendingCourseData) return;
        setChatMessages(p => [...p, { role: 'assistant', content: 'در حال ایجاد دوره...' }]);
        setLoading(true);
        try {
            const courseData = { 
                title: pendingCourseData.title,
                short_title: pendingCourseData.short_title,
                level: pendingCourseData.level,
                total_estimated_hours: pendingCourseData.total_estimated_hours,
                target_user_summary: pendingCourseData.target_user_summary,
                course_goal: pendingCourseData.course_goal,
                course_description: pendingCourseData.course_description,
                learning_outcomes: pendingCourseData.learning_outcomes,
                prerequisites: pendingCourseData.prerequisites,
                chapters: pendingCourseData.chapters,
                generate_cover: generateCover 
            };
            const res = await api.post('/courses/', courseData);
            setIsChatModalOpen(false); setPendingCourseData(null);
            if (res?.id) await selectCourse(res.id);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const sendCoachMessage = async () => {
        if ((!coachInput.trim() && !selectedCoachAction && coachAttachedMedia.length === 0) || isCoachLoading || !selectedCourse || !viewingItem) return;
        const rawText = coachInput.trim();
        const actionId = selectedCoachAction ? selectedCoachAction.id : null;
        const imagesPayload = coachAttachedMedia.filter(m => m.type === 'image').map(m => m.data);
        const audioPayload = coachAttachedMedia.filter(m => m.type === 'audio').map(m => m.data);
        const mediaFallback = (imagesPayload.length || audioPayload.length)
            ? `[${[imagesPayload.length ? 'تصویر' : '', audioPayload.length ? 'پیام صوتی' : ''].filter(Boolean).join(' و ')} ارسال شد]`
            : '';
        const msg = selectedCoachAction
            ? (rawText ? `${selectedCoachAction.command}\n${rawText}` : `${selectedCoachAction.command} · ${selectedCoachAction.label}`)
            : (rawText || mediaFallback);
        setCoachMessages(p => [...p, { role: 'user', content: msg, images: imagesPayload, audio: audioPayload }]);
        setCoachInput('');
        setSelectedCoachAction(null);
        setCoachAttachedMedia([]);
        setIsCoachLoading(true);
        try {
            let first = true;
            await api.coachStream(selectedCourse.id, viewingItem.id, msg, (full) => {
                setIsCoachLoading(false);
                if (first) { 
                    setCoachMessages(p => [...p, { role: 'assistant', content: full }]); 
                    first = false; 
                }
                else {
                    setCoachMessages(p => { const n = [...p]; n[n.length - 1].content = full; return n; });
                }
            }, actionId, imagesPayload, audioPayload);
        } catch { setCoachMessages(p => [...p, { role: 'assistant', content: 'خطایی رخ داد. لطفا دوباره تلاش کنید.' }]); }
        finally { setIsCoachLoading(false); }
    };

    const openChatModal = () => {
        setIsChatModalOpen(true);
        setChatMessages([{ role: 'assistant', content: 'سلام! من بلو هستم، دستیار هوشمند شما برای طراحی دوره‌های آموزشی شخصی‌سازی شده. چه موضوعی را دوست دارید یاد بگیرید؟' }]);
        setChatInput(''); 
        setPendingCourseData(null);
        setChatLevel('default');
        setChatDurationSessions(0);
        setChatLearningStyle('default');
        setChatAttachedFiles([]);
        setChatSummary('');
        setChatProfile({});
    };

    const clipboardWrite = (text) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }
        // Fallback for non-HTTPS / older browsers
        const el = document.createElement('textarea');
        el.value = text; el.style.position = 'fixed'; el.style.opacity = '0';
        document.body.appendChild(el); el.focus(); el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        return Promise.resolve();
    };

    const copyContent = () => {
        if (!viewingItem?.content) return;
        const md = `## ${viewingItem.title}\n\n${viewingItem.content}`;
        clipboardWrite(md).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(console.error);
    };

    const copyCourseContent = (course) => {
        if (!course) return;
        const lines = [];
        lines.push(`# ${course.title}`);
        if (course.course_description || course.description) lines.push(`\n${course.course_description || course.description}`);
        if (course.level) lines.push(`\n**سطح:** ${course.level}`);
        if (course.total_estimated_hours || course.hours) lines.push(`**زمان تخمینی:** ${course.total_estimated_hours || course.hours} ساعت`);
        if (course.course_goal) lines.push(`\n**هدف دوره:** ${course.course_goal}`);
        if (course.target_user_summary) lines.push(`**مخاطب:** ${course.target_user_summary}`);
        const outcomes = course.learning_outcomes || [];
        if (outcomes.length) { lines.push('\n**دستاوردهای یادگیری:**'); outcomes.forEach(o => lines.push(`- ${o}`)); }
        const prereqs = course.prerequisites || [];
        if (prereqs.length) { lines.push('\n**پیشنیازها:**'); prereqs.forEach(p => lines.push(`- ${p}`)); }

        // Group items by chapter
        const items = course.items || [];
        const chapters = [];
        const chapterMap = {};
        items.forEach(item => {
            const ch = item.chapter || 'بدون فصل';
            if (!chapterMap[ch]) { chapterMap[ch] = []; chapters.push(ch); }
            chapterMap[ch].push(item);
        });
        chapters.forEach((ch, idx) => {
            lines.push(`\n# ${idx + 1}. ${ch}`);
            chapterMap[ch].forEach(item => {
                lines.push(`\n## ${item.title}`);
                if (item.content) lines.push(`\n${item.content}`);
                else lines.push('\n*محتوا هنوز تولید نشده است.*');
            });
        });

        clipboardWrite(lines.join('\n')).then(() => showToast('محتوای دوره کپی شد!')).catch(console.error);
    };

    const vColor = selectedCourse ? getCourseColor(selectedCourse.color) : getCourseColor('purple');

    // Today's reading minutes from activity_data
    const todayIso = new Date().toISOString().split('T')[0];
    const todayActivity = stats.activity_data.find(d => d.date === todayIso);
    const dailyReadingMinutes = todayActivity ? todayActivity.minutes : 0;

    // ── Render ─────────────────────────────────────────────────────────────
    if (!token) {
        return <AuthView onAuthSuccess={(t, u) => { setToken(t); setCurrentUser(u); }} />;
    }

    return (
        <div className="min-h-screen bg-dark text-slate-200 relative overflow-clip flex flex-col md:flex-row">
            {/* Toast */}
            {toast && (
                <div className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="bg-dark-lightest/80 backdrop-blur-xl border border-green-500/30 px-6 py-4 rounded-2xl shadow-[0_20px_40px_-10px_rgba(0,0,0,0.5)] flex items-center gap-4">
                        <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center text-green-400">
                            <window.Icons.CheckCircle size={24} />
                        </div>
                        <p className="text-white font-bold text-sm">{toast.message}</p>
                    </div>
                </div>
            )}

            {/* Background glows */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
                <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-primary/20 blur-[100px] rounded-full" />
                <div className="absolute bottom-[-10%] left-[-10%] w-[30rem] h-[30rem] bg-indigo-500/10 blur-[120px] rounded-full" />
            </div>

            <Sidebar currentView={currentView} onNavigate={handleSidebarNavigate} onOpenChatModal={openChatModal} onOpenCourseCreateModal={openCourseCreateModal} onLogout={handleLogout} />

            <main ref={mainScrollRef} className="flex-1 h-screen overflow-y-auto p-4 md:p-8 relative">
                <div className="max-w-6xl mx-auto pb-12">
                    {currentView === 'courses' && (
                        <CoursesView
                            courses={courses} selectedCourse={selectedCourse} viewingItem={viewingItem} setViewingItem={changeViewingItem}
                            onOpenChatModal={openChatModal}
                            onSelectCourse={selectCourse} onBack={() => changeSelectedCourse(null)} onEditCourse={openEditCourse}
                            onTogglePublish={togglePublishCourse} onOpenGlobalCourses={openGlobalCourses}
                            onDeleteCourse={deleteCourse} onGenerateItem={generateItem} onCompleteItem={completeItem}
                            autoGenerateSessionCovers={autoGenerateSessionCovers} setAutoGenerateSessionCovers={setAutoGenerateSessionCovers}
                            onCopyContent={copyContent} onCopyCourseContent={copyCourseContent} onSendCoach={sendCoachMessage}
                            activeMenu={activeMenu} setActiveMenu={setActiveMenu} menuRef={menuRef}
                            sessionMenuRef={sessionMenuRef} isSessionMenuOpen={isSessionMenuOpen} setIsSessionMenuOpen={setIsSessionMenuOpen}
                            copied={copied} isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen}
                            isCoachMode={isCoachMode} setIsCoachMode={setIsCoachMode}
                            isCoachFullScreen={isCoachFullScreen} setIsCoachFullScreen={setIsCoachFullScreen}
                            coachMessages={coachMessages} coachInput={coachInput} setCoachInput={setCoachInput}
                            selectedCoachAction={selectedCoachAction} setSelectedCoachAction={setSelectedCoachAction}
                            coachAttachedMedia={coachAttachedMedia} setCoachAttachedMedia={setCoachAttachedMedia}
                            isCoachLoading={isCoachLoading} coachScrollRef={coachScrollRef}
                            openChapters={openChapters} setOpenChapters={setOpenChapters}
                            studyTimer={studyTimer} loadingItemId={loadingItemId}
                            sidebarRatio={sidebarRatio} isDragging={isDragging} startDrag={startDrag} contentRef={contentRef}
                            isTimerPaused={isPaused} setIsTimerPaused={setIsPaused} onManualTimeUpdate={setManualTime}
                            coursesLoading={coursesLoading}
                        />
                    )}
                    {currentView === 'global' && (
                        <GlobalCoursesView
                            onBack={() => setCurrentView('courses')}
                            onEnrolled={handleEnrolledFromGlobal}
                            onOpenCourse={openEnrolledGlobalCourse}
                            showToast={showToast}
                        />
                    )}
                    {currentView === 'micro' && (
                        <MicroView
                            dailyMicroCourses={dailyMicroCourses} courses={courses}
                            microSettings={microSettings} setMicroSettings={setMicroSettings}
                            onLoadMore={() => fetchDailyMicro(true)} onCardClick={handleMicroCardClick}
                            isDailyLoading={isDailyLoading}
                            onApplySettings={async () => { localStorage.setItem('micro_settings', JSON.stringify(microSettings)); setIsMicroSettingsOpen(false); await fetchDailyMicro(false, microSettings); }}
                            isMicroSettingsOpen={isMicroSettingsOpen} setIsMicroSettingsOpen={setIsMicroSettingsOpen}
                            dailyReadingMinutes={dailyReadingMinutes}
                        />
                    )}
                    {currentView === 'progress' && (
                        <ProgressView
                            stats={stats} insights={insights} isInsightLoading={isInsightLoading}
                            onGenerateInsight={generateInsight} onSessionClick={handleMicroCardClick}
                            visibleSeries={visibleSeries} setVisibleSeries={setVisibleSeries}
                            chartPopup={chartPopup} setChartPopup={setChartPopup}
                            popupHovered={popupHovered} setPopupHovered={setPopupHovered}
                            fetchStats={fetchStats}
                            showToast={showToast}
                        />
                    )}
                    {currentView === 'settings' && (
                        <SettingsView settings={settings} setSettings={setSettings} saved={settingsSaved}
                            onSave={async (e) => {
                                e.preventDefault();
                                try {
                                    await api.saveSettings(settings);
                                    setSettingsSaved(true);
                                    if (settings.auto_generate_covers !== undefined) {
                                        setAutoGenerateSessionCovers(settings.auto_generate_covers);
                                        localStorage.setItem('auto_generate_session_covers', settings.auto_generate_covers ? 'true' : 'false');
                                    }
                                    setTimeout(() => setSettingsSaved(false), 3000);
                                } catch (err) {
                                    console.error(err);
                                }
                            }}
                            currentUser={currentUser} onLogout={handleLogout}
                        />
                    )}
                </div>
            </main>

            {/* Modals */}
            {isChatModalOpen && (
                <ChatModal messages={chatMessages} input={chatInput} setInput={setChatInput} isLoading={isChatLoading}
                    onSend={sendChatMessage} onClose={() => setIsChatModalOpen(false)}
                    pendingCourseData={pendingCourseData} onAcceptCourse={acceptCourse}
                    autoGenerateSessionCovers={autoGenerateSessionCovers}
                    level={chatLevel} setLevel={setChatLevel}
                    durationSessions={chatDurationSessions} setDurationSessions={setChatDurationSessions}
                    learningStyle={chatLearningStyle} setLearningStyle={setChatLearningStyle}
                    attachedFiles={chatAttachedFiles} setAttachedFiles={setChatAttachedFiles} />
            )}
            {isCoachFullScreen && isCoachMode && (
                <CoachFullScreenModal messages={coachMessages} input={coachInput} setInput={setCoachInput}
                    selectedAction={selectedCoachAction} setSelectedAction={setSelectedCoachAction}
                    attachedMedia={coachAttachedMedia} setAttachedMedia={setCoachAttachedMedia}
                    isLoading={isCoachLoading} onSend={sendCoachMessage}
                    onMinimize={() => setIsCoachFullScreen(false)}
                    onClose={() => { setIsCoachFullScreen(false); setIsCoachMode(false); }}
                    viewingItem={viewingItem} courseColor={vColor} />
            )}
            {isCourseSettingsModalOpen && editingCourse && (
                <CourseSettingsModal course={editingCourse} form={courseSettingsForm} setForm={setCourseSettingsForm}
                    outlineChapters={courseOutlineForm} setOutlineChapters={setCourseOutlineForm}
                    onSave={saveCourseSettings} onClose={() => setIsCourseSettingsModalOpen(false)}
                    loading={loading} coverInputRef={coverImageInputRef} />
            )}
            {isCourseCreateModalOpen && (
                <CourseCreateModal form={courseCreateForm} setForm={setCourseCreateForm}
                    outlineChapters={courseCreateOutlineForm} setOutlineChapters={setCourseCreateOutlineForm}
                    onSave={saveCourseCreate} onClose={() => setIsCourseCreateModalOpen(false)}
                    loading={loading} coverInputRef={createCoverImageInputRef} />
            )}
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
>>>>>>> 3b8093f3fdc3b733b0cde56689d16a9e9cf6f8f5
root.render(<App />);
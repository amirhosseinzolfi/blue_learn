// Configure request interceptor to automatically add authorization header if token exists
axios.interceptors.request.use(
    config => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    error => {
        return Promise.reject(error);
    }
);

// All API calls — returns data or throws
const api = {
    get: (path) => axios.get(`${API_BASE}${path}`).then(r => r.data),
    post: (path, body, opts) => axios.post(`${API_BASE}${path}`, body, opts).then(r => r.data),
    patch: (path, body) => axios.patch(`${API_BASE}${path}`, body).then(r => r.data),
    put: (path, body) => axios.put(`${API_BASE}${path}`, body).then(r => r.data),
    delete: (path) => axios.delete(`${API_BASE}${path}`).then(r => r.data),

    login:    (username, password) => api.post('/login', { username, password }),
    register: (username, password, full_name, age, job_education, department = '', role = 'user', organization_name = '', admin_username = '') =>
        api.post('/register', { username, password, full_name, age, job_education, department, role, organization_name, admin_username }),
    fetchMe:  () => api.get('/me'),

    // ── Ranking & Gamification ──
    fetchRanking: (scope = 'auto') => api.get(`/ranking?scope=${scope}`),

    // ── Admin Panel ──
    fetchAdminOverview:     () => api.get('/admin/overview'),
    updateAdminOrg:         (organization_name) => api.patch('/admin/organization', { organization_name }),
    fetchAdminUsers:        () => api.get('/admin/users'),
    addAdminUser:           (payload) => api.post('/admin/users', payload),
    updateAdminUser:        (userId, payload) => api.patch(`/admin/users/${userId}`, payload),
    removeAdminUser:        (userId, permanent = false) => api.delete(`/admin/users/${userId}?permanent=${permanent}`),
    fetchAdminUserDetail:   (userId) => api.get(`/admin/users/${userId}/detail`),
    fetchAdminLeaderboard:  () => api.get('/admin/leaderboard'),
    fetchAdminCourses:      () => api.get('/admin/courses'),
    importGlobalCourseForAdmin: (courseId) => api.post(`/admin/courses/import-global/${courseId}`),
    assignAdminCourse:      (payload) => api.post('/admin/courses/assign', payload),

    fetchCourses:  () => api.get('/courses/'),
    fetchStats:    () => api.get('/stats'),
    fetchInsights: () => api.get('/insights'),
    fetchSettings: () => api.get('/settings'),

    fetchCourse:      (id) => api.get(`/courses/${id}`),
    fetchChatHistory: (id) => api.get(`/courses/${id}/chat-history`),
    generateMicro:    (id, generateCover = false) => api.post(`/courses/${id}/generate-micro?generate_cover=${generateCover}`),
    generateItem:     (id, generateCover = false) => api.post(`/items/${id}/generate?generate_cover=${generateCover}`),
    syncStudyTime:    (id, seconds) => api.post(`/items/${id}/study-time`, { seconds }),
    deleteCourse:     (id) => api.delete(`/courses/${id}`),
    patchCourse:      (id, body) => api.patch(`/courses/${id}`, body),
    updateCourseOutline: (id, body) => api.put(`/courses/${id}/outline`, body),
    uploadCover:      (id, file) => {
        const fd = new FormData();
        fd.append('file', file);
        return api.post(`/courses/${id}/cover`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    },

    // ── Global Courses catalog (publish / browse / enroll / rate) ──
    fetchGlobalCourses:  (search = null, sort = 'recent') => {
        const params = new URLSearchParams();
        if (search && search.trim()) params.set('search', search.trim());
        if (sort) params.set('sort', sort);
        const q = params.toString();
        return api.get(`/global-courses/${q ? '?' + q : ''}`);
    },
    fetchGlobalCourse:   (id)    => api.get(`/global-courses/${id}`),  // includes items (outline)
    fetchEnrolledIds:    ()      => api.get('/global-courses/enrolled-ids'),
    publishCourse:       (id)    => api.post(`/courses/${id}/publish`),
    unpublishCourse:     (id)    => api.post(`/courses/${id}/unpublish`),
    enrollGlobalCourse:  (id)    => api.post(`/global-courses/${id}/enroll`),
    rateGlobalCourse:    (id, rating) => api.post(`/global-courses/${id}/rate`, { rating }),

    fetchDailyMicro: (count, courseIds, excludeIds) => {
        let url = `/daily-micro-courses?count=${count}`;
        if (courseIds && courseIds.length) url += `&course_ids=${courseIds.join(',')}`;
        if (excludeIds && excludeIds.length) url += `&exclude_ids=${excludeIds.join(',')}`;
        return api.get(url);
    },

    saveSettings:    (data) => api.post('/settings', data),
    uploadAvatar:    (file) => {
        const fd = new FormData();
        fd.append('file', file);
        return api.post('/profile/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
    deleteAvatar:    ()     => api.delete('/profile/avatar'),
    generateInsight: ()     => api.post('/generate-insight'),
    rebuildProfile:  ()     => api.post('/profile/rebuild'),
    fetchRecommendations:   () => api.get('/recommendations'),
    refreshRecommendations: () => api.post('/recommendations/refresh'),

    // ── Session Quiz (5-question MCQ assessment) ──
    generateQuiz:     (itemId, regenerate = false, numQuestions = 5) =>
        api.post(`/items/${itemId}/quiz/generate?regenerate=${regenerate}&num_questions=${numQuestions}`),
    submitQuiz:       (itemId, quizId, answers) =>
        api.post(`/items/${itemId}/quiz/submit`, { quiz_id: quizId, answers }),
    fetchQuizHistory: (itemId) => api.get(`/items/${itemId}/quiz/history`),

    chatCourseGen: (messages, level = null, duration_sessions = null, learning_style = null, conversation_summary = null, profile = null) => 
        api.post('/chat/course-generator', { messages, level, duration_sessions, learning_style, conversation_summary, profile }),

    // ── Session Media (Images, Uploaded Videos, Aparat/YouTube/Vimeo Embeds) ──
    uploadDraftMedia: (file, onProgress = null) => {
        const fd = new FormData();
        fd.append('file', file);
        return axios.post(`${API_BASE}/media/upload-draft`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (evt) => {
                if (onProgress && evt.total) {
                    onProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
                }
            }
        }).then(r => r.data);
    },
    parseMediaLink: (payload) => api.post('/media/parse-link', payload),
    fetchItemMedia: (itemId) => api.get(`/items/${itemId}/media`),
    uploadItemMedia: (itemId, file, title = '', caption = '', position = 'top', onProgress = null) => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', title || '');
        fd.append('caption', caption || '');
        fd.append('position', position || 'top');
        return axios.post(`${API_BASE}/items/${itemId}/media/upload`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
            onUploadProgress: (evt) => {
                if (onProgress && evt.total) {
                    onProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
                }
            }
        }).then(r => r.data);
    },
    addItemMediaLink: (itemId, payload) => api.post(`/items/${itemId}/media/link`, payload),
    updateItemMedia: (itemId, mediaId, payload) => api.patch(`/items/${itemId}/media/${mediaId}`, payload),
    deleteItemMedia: (itemId, mediaId) => api.delete(`/items/${itemId}/media/${mediaId}`),

    // ── Source-Grounded Course Generation (PDF / Word / TXT / MD / Raw Text) ──
    extractSourcePreview: (formData) =>
        api.post('/courses/from-source/extract', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    analyzeSourceCourse: (formData) =>
        api.post('/courses/from-source/analyze', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
    confirmSourceCourse: (payload) =>
        api.post('/courses/from-source/confirm', payload),

    generateAllSessionsStream: async (courseId, generateCover = false, onEvent = null, signal = null) => {
        const headers = {};
        const token = localStorage.getItem('token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await fetch(`${API_BASE}/courses/${courseId}/generate-all?generate_cover=${generateCover ? 'true' : 'false'}`, {
            method: 'POST',
            headers,
            signal
        });
        if (!res.ok) {
            let detail = 'خطا در تولید یکجای جلسات';
            try {
                const errJson = await res.json();
                if (errJson?.detail) detail = errJson.detail;
            } catch {}
            throw new Error(detail);
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder('utf-8');
        let buffer = '';
        while (true) {
            const { value, done } = await reader.read();
            if (value) {
                buffer += dec.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed) continue;
                    try {
                        const evt = JSON.parse(trimmed);
                        if (onEvent) onEvent(evt);
                    } catch (parseErr) {
                        console.warn('NDJSON parse warning:', parseErr);
                    }
                }
            }
            if (done) break;
        }
        if (buffer.trim()) {
            try {
                const evt = JSON.parse(buffer.trim());
                if (onEvent) onEvent(evt);
            } catch {}
        }
    },

    coachStream: async (courseId, itemId, message, onChunk, action = null, images = null, audio = null) => {
        const headers = { 'Content-Type': 'application/json' };
        const token = localStorage.getItem('token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const payload = { message, course_id: courseId, item_id: itemId, action };
        if (images && images.length) payload.images = images;
        if (audio && audio.length) payload.audio = audio;
        const res = await fetch(`${API_BASE}/chat/coach`, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Network error');
        const reader = res.body.getReader();
        const dec = new TextDecoder('utf-8');
        let done = false;
        let full = '';
        while (!done) {
            const { value, done: d } = await reader.read();
            done = d;
            if (value) { full += dec.decode(value, { stream: true }); onChunk(full); }
        }
    },

    // ── Enterprise AI Course Department Exercises ──
    fetchCourseExercises: (courseId, departmentOverride = null) =>
        api.get(`/courses/${courseId}/exercises`, {
            params: departmentOverride ? { department_override: departmentOverride } : undefined
        }),
    fetchCourseExerciseDetail: (courseId, exerciseId) =>
        api.get(`/courses/${courseId}/exercises/${exerciseId}/detail`),
    downloadCourseExerciseFile: async (courseId, exerciseId, fileIdx, fallbackName = 'document') => {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/courses/${courseId}/exercises/${exerciseId}/files/${fileIdx}`, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (!res.ok) throw new Error('خطا در دانلود فایل');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fallbackName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
    downloadCourseExerciseZip: async (courseId, exerciseId, includeLate = false) => {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE}/courses/${courseId}/exercises/${exerciseId}/files.zip?include_late=${includeLate ? 'true' : 'false'}`, {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (!res.ok) throw new Error('خطا در دانلود آرشیو مدارک');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${exerciseId}-files.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
    },
    submitCourseExercise: (courseId, exerciseId, payload) =>
        api.post(`/courses/${courseId}/exercises/${exerciseId}/submit`, payload),
    saveExerciseStepDrafts: (courseId, exerciseId, stepPrompts) =>
        api.put(`/courses/${courseId}/exercises/${exerciseId}/drafts`, { step_prompts: stepPrompts }),
    checkExerciseStepPrompt: (courseId, exerciseId, stepNumber, promptText) =>
        api.post(`/courses/${courseId}/exercises/${exerciseId}/steps/${stepNumber}/check`, { prompt_text: promptText }),
    parseExerciseAnswerFile: (courseId, file) => {
        const fd = new FormData();
        fd.append('file', file);
        return api.post(`/courses/${courseId}/exercises/parse-answer-file`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    regradeExerciseSubmission: (courseId, submissionId) =>
        api.post(`/courses/${courseId}/exercises/submissions/${submissionId}/regrade`)
};
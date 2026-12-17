document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();

    const SESSION_KEY = 'vnuf2_admin_key';
    const SESSION_MODE = 'vnuf2_admin_mode';
    const DEMO_DOCS_KEY = 'vnuf2_demo_docs';
    const DEMO_WISHES_KEY = 'vnuf2_demo_wishes';

    // DOM chính
    const loginView = document.getElementById('loginView');
    const dashboardView = document.getElementById('dashboardView');
    const loginForm = document.getElementById('loginForm');
    const adminKeyInput = document.getElementById('adminKeyInput');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const enterDemoBtn = document.getElementById('enterDemoBtn');
    const loginStatus = document.getElementById('loginStatus');

    const demoBanner = document.getElementById('demoBanner');
    const resetDemoBtn = document.getElementById('resetDemoBtn');
    const reloadAllBtn = document.getElementById('reloadAllBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const adminStatus = document.getElementById('adminStatus');

    // Thống kê
    const statTotalDocs = document.getElementById('statTotalDocs');
    const statPublicDocs = document.getElementById('statPublicDocs');
    const statTotalWishes = document.getElementById('statTotalWishes');
    const statVisibleWishes = document.getElementById('statVisibleWishes');

    // Tabs
    const tabBtnDocs = document.getElementById('tabBtnDocs');
    const tabBtnWishes = document.getElementById('tabBtnWishes');
    const panelDocs = document.getElementById('panelDocs');
    const panelWishes = document.getElementById('panelWishes');

    // Bộ lọc Tài liệu & Lời chúc
    const adminDocSearch = document.getElementById('adminDocSearch');
    const adminDocSubjectFilter = document.getElementById('adminDocSubjectFilter');
    const adminDocTypeFilter = document.getElementById('adminDocTypeFilter');
    const adminDocPublicFilter = document.getElementById('adminDocPublicFilter');
    const openCreateDocBtn = document.getElementById('openCreateDocBtn');
    const adminDocsList = document.getElementById('adminDocsList');

    const adminWishSearch = document.getElementById('adminWishSearch');
    const adminWishVisibleFilter = document.getElementById('adminWishVisibleFilter');
    const adminWishesList = document.getElementById('adminWishesList');

    // Modals
    const docFormModal = document.getElementById('docFormModal');
    const docForm = document.getElementById('docForm');
    const docFormTitle = document.getElementById('docFormTitle');
    const docCodeGroup = document.getElementById('docCodeGroup');
    const docFormStatus = document.getElementById('docFormStatus');
    const saveDocBtn = document.getElementById('saveDocBtn');

    const wishFormModal = document.getElementById('wishFormModal');
    const wishEditForm = document.getElementById('wishEditForm');
    const wishFormStatus = document.getElementById('wishFormStatus');
    const saveWishBtn = document.getElementById('saveWishBtn');

    const confirmDeleteModal = document.getElementById('confirmDeleteModal');
    const confirmDeleteText = document.getElementById('confirmDeleteText');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    let isDemoMode = false;
    let adminKey = '';
    let docsData = [];
    let wishesData = [];
    let editingDocCode = '';
    let pendingDeleteAction = null;

    const setStatus = (el, msg, type = '') => {
        if (!el) return;
        el.textContent = msg;
        el.className = `form-status ${type}`;
    };

    // =========================================================
    // HÀM GỌI API GAS & CHẾ ĐỘ DEMO CỤC BỘ
    // =========================================================
    const postGas = async (payload) => {
        const res = await fetch(GAS_WEBAPP_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ ...payload, admin_key: adminKey }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Lỗi từ máy chủ GAS');
        return data;
    };

    const initDemoStorageIfEmpty = () => {
        if (!localStorage.getItem(DEMO_DOCS_KEY)) {
            localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(SAMPLE_DOCS));
        }
        if (!localStorage.getItem(DEMO_WISHES_KEY)) {
            localStorage.setItem(DEMO_WISHES_KEY, JSON.stringify(SAMPLE_WISHES));
        }
    };

    const readDemoData = () => {
        initDemoStorageIfEmpty();
        docsData = JSON.parse(localStorage.getItem(DEMO_DOCS_KEY) || '[]');
        wishesData = JSON.parse(localStorage.getItem(DEMO_WISHES_KEY) || '[]');
    };

    const saveDemoDocs = () => localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(docsData));
    const saveDemoWishes = () => localStorage.setItem(DEMO_WISHES_KEY, JSON.stringify(wishesData));

    const nextDemoDocCode = () => {
        let maxNum = 0;
        docsData.forEach((d) => {
            const m = String(d.ma || '').match(/^TL(\d+)$/i);
            if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
        });
        const next = maxNum + 1;
        return `TL${next < 10 ? '0' + next : next}`;
    };

    // =========================================================
    // TẢI DỮ LIỆU & RENDER THỐNG KÊ / BỘ LỌC
    // =========================================================
    const updateStats = () => {
        statTotalDocs.textContent = String(docsData.length);
        statPublicDocs.textContent = String(docsData.filter((d) => d.cong_khai).length);
        statTotalWishes.textContent = String(wishesData.length);
        statVisibleWishes.textContent = String(wishesData.filter((w) => w.hien_thi).length);
    };

    const populateDocFilters = () => {
        const prevSubj = adminDocSubjectFilter.value;
        const prevType = adminDocTypeFilter.value;
        const subjects = [...new Set(docsData.map((d) => d.mon_hoc).filter(Boolean))].sort();
        const types = [...new Set(docsData.map((d) => d.loai_file).filter(Boolean))].sort();

        adminDocSubjectFilter.innerHTML = '<option value="">Tất cả môn học</option>';
        subjects.forEach((s) => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s;
            adminDocSubjectFilter.appendChild(opt);
        });
        adminDocSubjectFilter.value = subjects.includes(prevSubj) ? prevSubj : '';

        adminDocTypeFilter.innerHTML = '<option value="">Tất cả loại file</option>';
        types.forEach((t) => {
            const opt = document.createElement('option');
            opt.value = t;
            opt.textContent = t;
            adminDocTypeFilter.appendChild(opt);
        });
        adminDocTypeFilter.value = types.includes(prevType) ? prevType : '';
    };

    const renderAdminDocs = () => {
        const kw = adminDocSearch.value.trim().toLowerCase();
        const subj = adminDocSubjectFilter.value;
        const type = adminDocTypeFilter.value;
        const pub = adminDocPublicFilter.value;

        const filtered = docsData.filter((d) => {
            const matchKw =
                !kw ||
                String(d.ma || '').toLowerCase().includes(kw) ||
                String(d.tieu_de || '').toLowerCase().includes(kw);
            const matchSubj = !subj || d.mon_hoc === subj;
            const matchType = !type || d.loai_file === type;
            const matchPub = pub === '' || String(Boolean(d.cong_khai)) === pub;
            return matchKw && matchSubj && matchType && matchPub;
        });

        adminDocsList.innerHTML = '';
        if (filtered.length === 0) {
            const p = document.createElement('p');
            p.className = 'wish-empty';
            p.textContent = 'Không có tài liệu nào khớp bộ lọc.';
            adminDocsList.appendChild(p);
            return;
        }

        filtered.forEach((doc) => {
            const row = document.createElement('article');
            row.className = 'card admin-item';

            const info = document.createElement('div');
            info.className = 'admin-item-info';

            const title = document.createElement('div');
            title.className = 'admin-item-title';
            title.textContent = `[${doc.ma}] ${doc.tieu_de}`;

            const sub = document.createElement('div');
            sub.className = 'admin-item-sub';
            sub.textContent = `${doc.mon_hoc} • ${doc.loai_file}${doc.mo_ta ? ' — ' + doc.mo_ta : ''}`;

            const statusLine = document.createElement('div');
            statusLine.className = 'admin-item-actions';

            const pill = document.createElement('span');
            pill.className = `status-pill ${doc.cong_khai ? 'is-on' : 'is-off'}`;
            pill.textContent = doc.cong_khai ? 'Công khai' : 'Nháp';
            statusLine.appendChild(pill);

            const safeHref = getSafeUrl(doc.link);
            if (safeHref) {
                const linkEl = document.createElement('a');
                linkEl.href = safeHref;
                linkEl.target = '_blank';
                linkEl.rel = 'noopener noreferrer';
                linkEl.className = 'footer-admin-link';
                linkEl.textContent = 'Mở link ↗';
                statusLine.appendChild(linkEl);
            }

            info.appendChild(title);
            info.appendChild(sub);
            info.appendChild(statusLine);

            const actions = document.createElement('div');
            actions.className = 'admin-item-actions';

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn btn-outline btn-sm';
            toggleBtn.textContent = doc.cong_khai ? 'Chuyển Nháp' : 'Công khai';
            toggleBtn.addEventListener('click', () => handleToggleDocPublic(doc));

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-outline btn-sm';
            editBtn.textContent = 'Sửa';
            editBtn.addEventListener('click', () => openDocFormModal(doc));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-danger btn-sm';
            delBtn.textContent = 'Xóa';
            delBtn.addEventListener('click', () => {
                openConfirmDelete(
                    `Xóa vĩnh viễn tài liệu "${doc.ma} - ${doc.tieu_de}"?`,
                    () => handleDeleteDoc(doc.ma)
                );
            });

            actions.appendChild(toggleBtn);
            actions.appendChild(editBtn);
            actions.appendChild(delBtn);

            row.appendChild(info);
            row.appendChild(actions);
            adminDocsList.appendChild(row);
        });
    };

    const renderAdminWishes = () => {
        const kw = adminWishSearch.value.trim().toLowerCase();
        const vis = adminWishVisibleFilter.value;

        const filtered = wishesData.filter((w) => {
            const matchKw =
                !kw ||
                String(w.mssv || '').toLowerCase().includes(kw) ||
                String(w.ho_ten || '').toLowerCase().includes(kw) ||
                String(w.email || '').toLowerCase().includes(kw) ||
                String(w.noi_dung || '').toLowerCase().includes(kw);
            const matchVis = vis === '' || String(Boolean(w.hien_thi)) === vis;
            return matchKw && matchVis;
        });

        adminWishesList.innerHTML = '';
        if (filtered.length === 0) {
            const p = document.createElement('p');
            p.className = 'wish-empty';
            p.textContent = 'Không có lời chúc nào khớp bộ lọc.';
            adminWishesList.appendChild(p);
            return;
        }

        filtered.forEach((wish) => {
            const row = document.createElement('article');
            row.className = 'card admin-item';

            const info = document.createElement('div');
            info.className = 'admin-item-info';

            const title = document.createElement('div');
            title.className = 'admin-item-title';
            title.textContent = `[${wish.id}] ${wish.ho_ten} (${wish.mssv})`;

            const sub = document.createElement('div');
            sub.className = 'admin-item-sub';
            sub.textContent = `Email: ${wish.email || 'Không có'} • Gửi: ${wish.nguoi_nhan} • ${wish.thoi_gian}`;

            const content = document.createElement('p');
            content.className = 'wish-content';
            content.textContent = wish.noi_dung || '';

            const pill = document.createElement('span');
            pill.className = `status-pill ${wish.hien_thi ? 'is-on' : 'is-off'}`;
            pill.textContent = wish.hien_thi ? 'Đang hiện' : 'Đang ẩn';

            info.appendChild(title);
            info.appendChild(sub);
            info.appendChild(content);
            info.appendChild(pill);

            const actions = document.createElement('div');
            actions.className = 'admin-item-actions';

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn btn-outline btn-sm';
            toggleBtn.textContent = wish.hien_thi ? 'Ẩn' : 'Hiện';
            toggleBtn.addEventListener('click', () => handleToggleWishVisible(wish));

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-outline btn-sm';
            editBtn.textContent = 'Sửa';
            editBtn.addEventListener('click', () => openWishFormModal(wish));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-danger btn-sm';
            delBtn.textContent = 'Xóa';
            delBtn.addEventListener('click', () => {
                openConfirmDelete(
                    `Xóa vĩnh viễn lời chúc [${wish.id}] của ${wish.ho_ten}?`,
                    () => handleDeleteWish(wish.id)
                );
            });

            actions.appendChild(toggleBtn);
            actions.appendChild(editBtn);
            actions.appendChild(delBtn);

            row.appendChild(info);
            row.appendChild(actions);
            adminWishesList.appendChild(row);
        });
    };

    const refreshAllViews = () => {
        updateStats();
        populateDocFilters();
        renderAdminDocs();
        renderAdminWishes();
    };

    const loadAllData = async () => {
        if (isDemoMode) {
            readDemoData();
            refreshAllViews();
            setStatus(adminStatus, 'Đã tải dữ liệu Demo cục bộ.', 'is-success');
            return;
        }

        setStatus(adminStatus, 'Đang tải dữ liệu từ Google Sheet...', '');
        try {
            const res = await postGas({ action: 'admin_list_all' });
            docsData = Array.isArray(res.docs) ? res.docs : [];
            wishesData = Array.isArray(res.wishes) ? res.wishes : [];
            refreshAllViews();
            setStatus(adminStatus, 'Đã đồng bộ dữ liệu mới nhất.', 'is-success');
        } catch (err) {
            setStatus(adminStatus, `Lỗi tải dữ liệu: ${err.message}`, 'is-error');
        }
    };

    // =========================================================
    // CRUD HANDLERS: TÀI LIỆU
    // =========================================================
    const openDocFormModal = (doc = null) => {
        setStatus(docFormStatus, '', '');
        if (doc) {
            editingDocCode = doc.ma;
            docFormTitle.textContent = `Sửa tài liệu (${doc.ma})`;
            docCodeGroup.hidden = false;
            docForm.ma.value = doc.ma;
            docForm.tieu_de.value = doc.tieu_de || '';
            docForm.mon_hoc.value = doc.mon_hoc || '';
            docForm.loai_file.value = doc.loai_file || 'Slide';
            docForm.link.value = doc.link || '';
            docForm.mo_ta.value = doc.mo_ta || '';
            docForm.cong_khai.checked = Boolean(doc.cong_khai);
        } else {
            editingDocCode = '';
            docFormTitle.textContent = 'Thêm tài liệu mới';
            docCodeGroup.hidden = true;
            docForm.reset();
            docForm.cong_khai.checked = true;
        }
        docFormModal.showModal();
    };

    docForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const tieu_de = docForm.tieu_de.value.trim();
        const mon_hoc = docForm.mon_hoc.value.trim();
        const loai_file = docForm.loai_file.value.trim();
        const link = docForm.link.value.trim();
        const mo_ta = docForm.mo_ta.value.trim();
        const cong_khai = docForm.cong_khai.checked;

        if (!tieu_de || !mon_hoc) {
            setStatus(docFormStatus, 'Vui lòng nhập Tiêu đề và Môn học.', 'is-error');
            return;
        }
        if (link && !getSafeUrl(link)) {
            setStatus(docFormStatus, 'Link phải bắt đầu bằng http:// hoặc https://.', 'is-error');
            return;
        }

        saveDocBtn.disabled = true;
        try {
            if (isDemoMode) {
                if (editingDocCode) {
                    const idx = docsData.findIndex((d) => d.ma === editingDocCode);
                    if (idx !== -1) {
                        docsData[idx] = { ...docsData[idx], tieu_de, mon_hoc, loai_file, link, mo_ta, cong_khai };
                    }
                } else {
                    docsData.push({ ma: nextDemoDocCode(), tieu_de, mon_hoc, loai_file, link, mo_ta, cong_khai });
                }
                saveDemoDocs();
                refreshAllViews();
                docFormModal.close();
                setStatus(adminStatus, 'Đã lưu tài liệu (Demo).', 'is-success');
                return;
            }

            if (editingDocCode) {
                await postGas({ action: 'update_doc', ma: editingDocCode, tieu_de, mon_hoc, loai_file, link, mo_ta, cong_khai });
            } else {
                await postGas({ action: 'create_doc', tieu_de, mon_hoc, loai_file, link, mo_ta, cong_khai });
            }
            docFormModal.close();
            await loadAllData();
        } catch (err) {
            setStatus(docFormStatus, err.message, 'is-error');
        } finally {
            saveDocBtn.disabled = false;
        }
    });

    const handleToggleDocPublic = async (doc) => {
        const nextState = !doc.cong_khai;
        if (isDemoMode) {
            doc.cong_khai = nextState;
            saveDemoDocs();
            refreshAllViews();
            return;
        }
        try {
            await postGas({ action: 'toggle_doc_public', ma: doc.ma, cong_khai: nextState });
            await loadAllData();
        } catch (err) {
            setStatus(adminStatus, err.message, 'is-error');
        }
    };

    const handleDeleteDoc = async (ma) => {
        if (isDemoMode) {
            docsData = docsData.filter((d) => d.ma !== ma);
            saveDemoDocs();
            refreshAllViews();
            setStatus(adminStatus, `Đã xóa tài liệu ${ma} (Demo).`, 'is-success');
            return;
        }
        await postGas({ action: 'delete_doc', ma });
        await loadAllData();
    };

    // =========================================================
    // CRUD HANDLERS: LỜI CHÚC
    // =========================================================
    const openWishFormModal = (wish) => {
        setStatus(wishFormStatus, '', '');
        wishEditForm.id.value = wish.id;
        wishEditForm.mssv.value = wish.mssv || '';
        wishEditForm.ho_ten.value = wish.ho_ten || '';
        wishEditForm.email.value = wish.email || '';
        wishEditForm.nguoi_nhan.value = wish.nguoi_nhan || 'CaLop';
        wishEditForm.noi_dung.value = wish.noi_dung || '';
        wishEditForm.hien_thi.checked = Boolean(wish.hien_thi);
        wishFormModal.showModal();
    };

    wishEditForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = wishEditForm.id.value.trim();
        const mssv = wishEditForm.mssv.value.trim();
        const ho_ten = wishEditForm.ho_ten.value.trim();
        const email = wishEditForm.email.value.trim();
        const nguoi_nhan = wishEditForm.nguoi_nhan.value.trim() || 'CaLop';
        const noi_dung = wishEditForm.noi_dung.value.trim();
        const hien_thi = wishEditForm.hien_thi.checked;

        if (!mssv || !ho_ten || !noi_dung) {
            setStatus(wishFormStatus, 'MSSV, Họ tên và Nội dung không được để trống.', 'is-error');
            return;
        }

        saveWishBtn.disabled = true;
        try {
            if (isDemoMode) {
                const idx = wishesData.findIndex((w) => w.id === id);
                if (idx !== -1) {
                    wishesData[idx] = { ...wishesData[idx], mssv, ho_ten, email, nguoi_nhan, noi_dung, hien_thi };
                    saveDemoWishes();
                    refreshAllViews();
                }
                wishFormModal.close();
                setStatus(adminStatus, `Đã cập nhật lời chúc ${id} (Demo).`, 'is-success');
                return;
            }

            await postGas({ action: 'update_wish', id, mssv, ho_ten, email, nguoi_nhan, noi_dung, hien_thi });
            wishFormModal.close();
            await loadAllData();
        } catch (err) {
            setStatus(wishFormStatus, err.message, 'is-error');
        } finally {
            saveWishBtn.disabled = false;
        }
    });

    const handleToggleWishVisible = async (wish) => {
        const nextState = !wish.hien_thi;
        if (isDemoMode) {
            wish.hien_thi = nextState;
            saveDemoWishes();
            refreshAllViews();
            return;
        }
        try {
            await postGas({ action: 'toggle_wish_visible', id: wish.id, hien_thi: nextState });
            await loadAllData();
        } catch (err) {
            setStatus(adminStatus, err.message, 'is-error');
        }
    };

    const handleDeleteWish = async (id) => {
        if (isDemoMode) {
            wishesData = wishesData.filter((w) => w.id !== id);
            saveDemoWishes();
            refreshAllViews();
            setStatus(adminStatus, `Đã xóa lời chúc ${id} (Demo).`, 'is-success');
            return;
        }
        await postGas({ action: 'delete_wish', id });
        await loadAllData();
    };

    // =========================================================
    // MODAL XÁC NHẬN XÓA & ĐÓNG MODAL
    // =========================================================
    const openConfirmDelete = (message, onConfirm) => {
        confirmDeleteText.textContent = message;
        pendingDeleteAction = onConfirm;
        confirmDeleteModal.showModal();
    };

    confirmDeleteBtn.addEventListener('click', async () => {
        if (!pendingDeleteAction) return;
        confirmDeleteBtn.disabled = true;
        try {
            await pendingDeleteAction();
            confirmDeleteModal.close();
        } catch (err) {
            setStatus(adminStatus, err.message, 'is-error');
        } finally {
            confirmDeleteBtn.disabled = false;
            pendingDeleteAction = null;
        }
    });

    document.getElementById('closeDocFormModal').addEventListener('click', () => docFormModal.close());
    document.getElementById('cancelDocFormBtn').addEventListener('click', () => docFormModal.close());
    document.getElementById('closeWishFormModal').addEventListener('click', () => wishFormModal.close());
    document.getElementById('cancelWishFormBtn').addEventListener('click', () => wishFormModal.close());
    document.getElementById('closeConfirmModal').addEventListener('click', () => confirmDeleteModal.close());
    document.getElementById('cancelDeleteBtn').addEventListener('click', () => confirmDeleteModal.close());

    // =========================================================
    // TABS & ĐĂNG NHẬP / ĐĂNG XUẤT
    // =========================================================
    const switchTab = (tabName) => {
        const isDocs = tabName === 'docs';
        tabBtnDocs.setAttribute('aria-selected', String(isDocs));
        tabBtnWishes.setAttribute('aria-selected', String(!isDocs));
        panelDocs.hidden = !isDocs;
        panelWishes.hidden = isDocs;
    };

    tabBtnDocs.addEventListener('click', () => switchTab('docs'));
    tabBtnWishes.addEventListener('click', () => switchTab('wishes'));

    const enterDashboard = async (demo) => {
        isDemoMode = demo;
        loginView.hidden = true;
        dashboardView.hidden = false;
        demoBanner.hidden = !demo;
        await loadAllData();
    };

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!isGasConfigured()) {
            setStatus(loginStatus, 'Chưa dán link /exec vào config.js — tự chuyển sang chế độ Demo.', '');
            sessionStorage.setItem(SESSION_MODE, 'demo');
            await enterDashboard(true);
            return;
        }

        const key = adminKeyInput.value.trim();
        if (!key) {
            setStatus(loginStatus, 'Vui lòng nhập Admin Key.', 'is-error');
            return;
        }

        loginSubmitBtn.disabled = true;
        setStatus(loginStatus, 'Đang xác thực Admin Key...', '');
        adminKey = key;

        try {
            await postGas({ action: 'admin_verify' });
            sessionStorage.setItem(SESSION_KEY, key);
            sessionStorage.setItem(SESSION_MODE, 'live');
            await enterDashboard(false);
        } catch (err) {
            adminKey = '';
            setStatus(loginStatus, err.message, 'is-error');
        } finally {
            loginSubmitBtn.disabled = false;
        }
    });

    enterDemoBtn.addEventListener('click', async () => {
        sessionStorage.setItem(SESSION_MODE, 'demo');
        await enterDashboard(true);
    });

    resetDemoBtn.addEventListener('click', () => {
        localStorage.setItem(DEMO_DOCS_KEY, JSON.stringify(SAMPLE_DOCS));
        localStorage.setItem(DEMO_WISHES_KEY, JSON.stringify(SAMPLE_WISHES));
        readDemoData();
        refreshAllViews();
        setStatus(adminStatus, 'Đã khôi phục dữ liệu mẫu ban đầu.', 'is-success');
    });

    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_MODE);
        adminKey = '';
        isDemoMode = false;
        adminKeyInput.value = '';
        dashboardView.hidden = true;
        loginView.hidden = false;
        setStatus(loginStatus, '', '');
    });

    reloadAllBtn.addEventListener('click', loadAllData);
    openCreateDocBtn.addEventListener('click', () => openDocFormModal(null));
    adminDocSearch.addEventListener('input', renderAdminDocs);
    adminDocSubjectFilter.addEventListener('change', renderAdminDocs);
    adminDocTypeFilter.addEventListener('change', renderAdminDocs);
    adminDocPublicFilter.addEventListener('change', renderAdminDocs);
    adminWishSearch.addEventListener('input', renderAdminWishes);
    adminWishVisibleFilter.addEventListener('change', renderAdminWishes);

    // Tự động khôi phục phiên hoặc bật Demo nếu chưa dán GAS_WEBAPP_URL
    const savedMode = sessionStorage.getItem(SESSION_MODE);
    const savedKey = sessionStorage.getItem(SESSION_KEY);
    if (!isGasConfigured() || savedMode === 'demo') {
        enterDashboard(true);
    } else if (savedMode === 'live' && savedKey) {
        adminKey = savedKey;
        enterDashboard(false);
    }
});

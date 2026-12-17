// Đợi DOM tải xong mới gắn các sự kiện tương tác
document.addEventListener('DOMContentLoaded', () => {
    // Quản lý chế độ Dark / Light dùng chung từ config.js
    const canvas = document.getElementById('proceduralCanvas');
    initThemeToggle(() => {
        if (canvas && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            canvas.dispatchEvent(new Event('click'));
        }
    });

    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('header nav a');

    // Đánh dấu mục menu đang xem khi người dùng cuộn trang
    const updateActiveNav = () => {
        const scrollY = window.scrollY + 140;

        sections.forEach((section) => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            const id = section.getAttribute('id');

            if (scrollY >= top && scrollY < top + height) {
                navLinks.forEach((link) => {
                    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                });
            }
        });
    };

    window.addEventListener('scroll', updateActiveNav, { passive: true });
    updateActiveNav();

    // Đồ họa thủ tục (Procedural Ink Field) trong thẻ Hero
    const reseedBtn = document.getElementById('reseedSketchBtn');

    if (canvas) {
        const ctx = canvas.getContext('2d');
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const nodes = [];
        const nodeCount = 26;
        const pointer = { x: -999, y: -999, active: false };
        let width = 0;
        let height = 0;
        let animId = null;

        // Khởi tạo tập nút ngẫu nhiên theo kích thước khung vẽ
        const seedNodes = () => {
            nodes.length = 0;
            for (let i = 0; i < nodeCount; i += 1) {
                nodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.35,
                    vy: (Math.random() - 0.5) * 0.35,
                    accent: i % 7 === 0,
                });
            }
        };

        // Đồng bộ độ phân giải canvas theo màn hình Retina / HiDPI
        const resizeCanvas = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = rect.width;
            height = rect.height;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            if (nodes.length === 0) {
                seedNodes();
            }
        };

        // Vẽ một khung hình đồ họa mực trên giấy (tự thích ứng Dark/Light)
        const drawFrame = () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const contourColor = isDark ? 'rgba(239, 233, 222, 0.06)' : 'rgba(31, 27, 22, 0.06)';
            const inkRgb = isDark ? '239, 233, 222' : '31, 27, 22';
            const accentRgb = isDark ? '224, 108, 58' : '184, 74, 28';
            const nodeInk = isDark ? '#efe9de' : '#1f1b16';
            const nodeAccent = isDark ? '#e06c3a' : '#b84a1c';

            ctx.clearRect(0, 0, width, height);

            // Vẽ các đường đồng mức mảnh làm nền kỹ thuật
            ctx.strokeStyle = contourColor;
            ctx.lineWidth = 1;
            for (let y = 24; y < height; y += 28) {
                ctx.beginPath();
                for (let x = 0; x <= width; x += 12) {
                    const wave = Math.sin(x * 0.025 + y * 0.04) * 4;
                    if (x === 0) {
                        ctx.moveTo(x, y + wave);
                    } else {
                        ctx.lineTo(x, y + wave);
                    }
                }
                ctx.stroke();
            }

            // Cập nhật vị trí và vẽ liên kết giữa các nút gần nhau
            for (let i = 0; i < nodes.length; i += 1) {
                const a = nodes[i];
                if (!prefersReducedMotion) {
                    a.x += a.vx;
                    a.y += a.vy;
                    if (a.x < 8 || a.x > width - 8) a.vx *= -1;
                    if (a.y < 8 || a.y > height - 8) a.vy *= -1;

                    // Hút nhẹ các nút lân cận về phía con trỏ
                    if (pointer.active) {
                        const dx = pointer.x - a.x;
                        const dy = pointer.y - a.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist > 8 && dist < 110) {
                            a.x += (dx / dist) * 0.45;
                            a.y += (dy / dist) * 0.45;
                        }
                    }
                }

                for (let j = i + 1; j < nodes.length; j += 1) {
                    const b = nodes[j];
                    const dist = Math.hypot(a.x - b.x, a.y - b.y);
                    if (dist < 88) {
                        const alpha = (1 - dist / 88) * 0.24;
                        ctx.strokeStyle = a.accent || b.accent
                            ? `rgba(${accentRgb}, ${alpha + 0.08})`
                            : `rgba(${inkRgb}, ${alpha})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }
            }

            // Vẽ các điểm nút
            nodes.forEach((node) => {
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.accent ? 3 : 2, 0, Math.PI * 2);
                ctx.fillStyle = node.accent ? nodeAccent : nodeInk;
                ctx.fill();
            });
        };

        const loop = () => {
            drawFrame();
            animId = requestAnimationFrame(loop);
        };

        resizeCanvas();
        if (prefersReducedMotion) {
            drawFrame();
        } else {
            loop();
        }

        window.addEventListener('resize', () => {
            resizeCanvas();
            if (prefersReducedMotion) drawFrame();
        });

        canvas.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.active = true;
        });

        canvas.addEventListener('pointerleave', () => {
            pointer.active = false;
        });

        canvas.addEventListener('click', () => {
            seedNodes();
            if (prefersReducedMotion) drawFrame();
        });

        if (reseedBtn) {
            reseedBtn.addEventListener('click', () => {
                seedNodes();
                if (prefersReducedMotion) drawFrame();
            });
        }

        window.addEventListener('beforeunload', () => {
            if (animId) cancelAnimationFrame(animId);
        });
    }

    // =========================================================
    // 1. GÓC CHIA SẺ TÀI LIỆU (CHỈ ĐỌC)
    // =========================================================
    const docsGrid = document.getElementById('docsGrid');
    const docSearchInput = document.getElementById('docSearchInput');
    const docSubjectFilter = document.getElementById('docSubjectFilter');
    const docTypeFilter = document.getElementById('docTypeFilter');
    const docResultCount = document.getElementById('docResultCount');

    const docModal = document.getElementById('docModal');
    const docModalCode = document.getElementById('docModalCode');
    const docModalTitle = document.getElementById('docModalTitle');
    const docModalSubject = document.getElementById('docModalSubject');
    const docModalType = document.getElementById('docModalType');
    const docModalDesc = document.getElementById('docModalDesc');
    const docModalLink = document.getElementById('docModalLink');
    const closeDocModalBtn = document.getElementById('closeDocModalBtn');
    const closeDocModalFootBtn = document.getElementById('closeDocModalFootBtn');

    let allPublicDocs = [];

    const populateDocFilters = (items) => {
        if (!docSubjectFilter || !docTypeFilter) return;
        const subjects = [...new Set(items.map((d) => d.mon_hoc).filter(Boolean))].sort();
        const types = [...new Set(items.map((d) => d.loai_file).filter(Boolean))].sort();

        docSubjectFilter.innerHTML = '<option value="">Tất cả môn học</option>';
        subjects.forEach((s) => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s;
            docSubjectFilter.appendChild(opt);
        });

        docTypeFilter.innerHTML = '<option value="">Tất cả loại file</option>';
        types.forEach((t) => {
            const opt = document.createElement('option');
            opt.value = t;
            opt.textContent = t;
            docTypeFilter.appendChild(opt);
        });
    };

    const openDocModal = (doc) => {
        if (!docModal) return;
        docModalCode.textContent = doc.ma || '';
        docModalTitle.textContent = doc.tieu_de || '';
        docModalSubject.textContent = doc.mon_hoc || '';
        docModalType.textContent = doc.loai_file || '';
        docModalDesc.textContent = doc.mo_ta || 'Không có mô tả chi tiết.';

        const safeHref = getSafeUrl(doc.link);
        if (safeHref) {
            docModalLink.href = safeHref;
            docModalLink.style.display = 'inline-flex';
        } else {
            docModalLink.removeAttribute('href');
            docModalLink.style.display = 'none';
        }

        if (typeof docModal.showModal === 'function') {
            docModal.showModal();
        }
    };

    const closeDocModal = () => {
        if (docModal && docModal.open) {
            docModal.close();
        }
    };

    if (closeDocModalBtn) closeDocModalBtn.addEventListener('click', closeDocModal);
    if (closeDocModalFootBtn) closeDocModalFootBtn.addEventListener('click', closeDocModal);
    if (docModal) {
        docModal.addEventListener('click', (e) => {
            if (e.target === docModal) closeDocModal();
        });
    }

    const renderDocs = () => {
        if (!docsGrid) return;
        const keyword = (docSearchInput?.value || '').trim().toLowerCase();
        const subject = docSubjectFilter?.value || '';
        const type = docTypeFilter?.value || '';

        const filtered = allPublicDocs.filter((doc) => {
            const matchTitle = !keyword || String(doc.tieu_de || '').toLowerCase().includes(keyword);
            const matchSubject = !subject || doc.mon_hoc === subject;
            const matchType = !type || doc.loai_file === type;
            return matchTitle && matchSubject && matchType;
        });

        if (docResultCount) {
            docResultCount.textContent = `${filtered.length} tài liệu`;
        }

        docsGrid.innerHTML = '';
        if (filtered.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'wish-empty';
            empty.textContent = 'Không tìm thấy tài liệu phù hợp.';
            docsGrid.appendChild(empty);
            return;
        }

        filtered.forEach((doc) => {
            const card = document.createElement('article');
            card.className = 'card doc-card';
            card.tabIndex = 0;

            const top = document.createElement('div');
            const badges = document.createElement('div');
            badges.className = 'doc-badges';

            const code = document.createElement('span');
            code.className = 'doc-code mono';
            code.textContent = doc.ma || '';

            const badge = document.createElement('span');
            badge.className = 'doc-type-badge';
            badge.textContent = doc.loai_file || 'Tài liệu';

            badges.appendChild(code);
            badges.appendChild(badge);

            const title = document.createElement('h3');
            title.className = 'doc-title';
            title.textContent = doc.tieu_de || '';

            const desc = document.createElement('p');
            desc.className = 'doc-desc';
            desc.textContent = doc.mo_ta || '';

            top.appendChild(badges);
            top.appendChild(title);
            top.appendChild(desc);

            const foot = document.createElement('div');
            foot.className = 'doc-meta-foot';
            const subj = document.createElement('span');
            subj.textContent = doc.mon_hoc || '';
            const hint = document.createElement('span');
            hint.textContent = 'Xem chi tiết →';
            foot.appendChild(subj);
            foot.appendChild(hint);

            card.appendChild(top);
            card.appendChild(foot);

            card.addEventListener('click', () => openDocModal(doc));
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDocModal(doc);
                }
            });

            docsGrid.appendChild(card);
        });
    };

    const loadDocs = async () => {
        if (!docsGrid) return;

        if (!isGasConfigured()) {
            allPublicDocs = SAMPLE_DOCS.filter((d) => d.cong_khai);
            populateDocFilters(allPublicDocs);
            renderDocs();
            return;
        }

        try {
            const res = await fetch(`${GAS_WEBAPP_URL}?action=docs`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const result = await res.json();
            const items = Array.isArray(result.items) ? result.items : [];
            allPublicDocs = items.filter((d) => d.cong_khai !== false);
            populateDocFilters(allPublicDocs);
            renderDocs();
        } catch (err) {
            allPublicDocs = SAMPLE_DOCS.filter((d) => d.cong_khai);
            populateDocFilters(allPublicDocs);
            renderDocs();
        }
    };

    if (docSearchInput) docSearchInput.addEventListener('input', renderDocs);
    if (docSubjectFilter) docSubjectFilter.addEventListener('change', renderDocs);
    if (docTypeFilter) docTypeFilter.addEventListener('change', renderDocs);
    loadDocs();

    // =========================================================
    // 2. FORM & BẢNG LỜI CHÚC CÔNG KHAI
    // =========================================================
    const wishForm = document.getElementById('wishForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('wishSubmitBtn');

    if (wishForm && formStatus && submitBtn) {
        const showStatus = (message, type) => {
            formStatus.textContent = message;
            formStatus.className = `form-status ${type}`;
        };

        wishForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const mssv = wishForm.mssv.value.trim();
            const ho_ten = wishForm.ho_ten.value.trim();
            const email = wishForm.email.value.trim();
            const nguoi_nhan = wishForm.nguoi_nhan.value.trim() || 'CaLop';
            const noi_dung = wishForm.noi_dung.value.trim();

            if (!mssv) {
                showStatus('Vui lòng nhập MSSV của bạn.', 'is-error');
                wishForm.mssv.focus();
                return;
            }

            if (!ho_ten) {
                showStatus('Vui lòng nhập họ và tên của bạn.', 'is-error');
                wishForm.ho_ten.focus();
                return;
            }

            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showStatus('Email chưa đúng định dạng.', 'is-error');
                wishForm.email.focus();
                return;
            }

            if (!noi_dung) {
                showStatus('Vui lòng nhập nội dung lời chúc.', 'is-error');
                wishForm.noi_dung.focus();
                return;
            }

            submitBtn.disabled = true;
            showStatus('Đang gửi lời chúc...', '');

            const payload = {
                action: 'create_wish',
                mssv,
                ho_ten,
                email,
                nguoi_nhan,
                noi_dung,
            };

            try {
                if (!isGasConfigured()) {
                    showStatus('Chế độ xem trước: Chưa dán link /exec vào config.js nên chưa lưu lên Google Sheet.', 'is-error');
                    return;
                }

                // Dùng text/plain;charset=utf-8 để tránh lỗi CORS preflight với Google Apps Script
                const response = await fetch(GAS_WEBAPP_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'text/plain;charset=utf-8',
                    },
                    body: JSON.stringify(payload),
                });

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const resJson = await response.json();
                if (!resJson.ok) {
                    throw new Error(resJson.error || 'Lỗi từ máy chủ');
                }

                showStatus(`Cảm ơn ${ho_ten}! Lời chúc đã được gửi thành công.`, 'is-success');
                wishForm.reset();
                wishForm.nguoi_nhan.value = 'CaLop';
                loadWishes();
            } catch (error) {
                showStatus('Có lỗi kết nối khi gửi. Bạn vui lòng thử lại sau nhé.', 'is-error');
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    // Tải và hiển thị danh sách lời chúc công khai (ẩn mssv, email; chỉ hiện hien_thi = TRUE)
    const wishListEl = document.getElementById('wishList');
    const refreshWishesBtn = document.getElementById('refreshWishesBtn');

    const renderWishEmpty = (text) => {
        if (!wishListEl) return;
        wishListEl.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'wish-empty';
        p.textContent = text;
        wishListEl.appendChild(p);
    };

    const renderWishItems = (list) => {
        if (!wishListEl) return;
        const visibleList = list.filter((item) => item.hien_thi !== false);
        if (visibleList.length === 0) {
            renderWishEmpty('Chưa có lời chúc nào. Hãy là người đầu tiên gửi nhé!');
            return;
        }

        wishListEl.innerHTML = '';
        visibleList.forEach((item) => {
            const card = document.createElement('article');
            card.className = 'wish-item';

            const meta = document.createElement('div');
            meta.className = 'wish-item-meta';

            const author = document.createElement('span');
            author.className = 'wish-author';
            author.textContent = item.ho_ten || 'Ẩn danh';

            const target = document.createElement('span');
            target.className = 'wish-target mono';
            target.textContent = `Gửi: ${item.nguoi_nhan || 'CaLop'}`;

            const content = document.createElement('p');
            content.className = 'wish-content';
            content.textContent = item.noi_dung || '';

            const time = document.createElement('small');
            time.className = 'wish-time mono';
            time.textContent = item.thoi_gian || '';

            meta.appendChild(author);
            meta.appendChild(target);
            card.appendChild(meta);
            card.appendChild(content);
            if (item.thoi_gian) {
                card.appendChild(time);
            }
            wishListEl.appendChild(card);
        });
    };

    const loadWishes = async () => {
        if (!wishListEl) return;

        if (!isGasConfigured()) {
            renderWishItems(SAMPLE_WISHES);
            return;
        }

        renderWishEmpty('Đang tải danh sách lời chúc...');

        try {
            const response = await fetch(GAS_WEBAPP_URL);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();
            if (!result.ok || !Array.isArray(result.data)) {
                renderWishEmpty('Chưa có lời chúc nào. Hãy là người đầu tiên gửi nhé!');
                return;
            }

            renderWishItems(result.data);
        } catch (error) {
            renderWishEmpty('Không thể tải danh sách lời chúc lúc này.');
        }
    };

    if (refreshWishesBtn) {
        refreshWishesBtn.addEventListener('click', loadWishes);
    }

    loadWishes();
});

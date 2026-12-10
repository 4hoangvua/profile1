// Đợi DOM tải xong mới gắn các sự kiện tương tác
document.addEventListener('DOMContentLoaded', () => {
    // Quản lý chế độ Dark / Light và lưu tùy chọn vào localStorage
    const themeToggle = document.getElementById('themeToggle');
    const rootEl = document.documentElement;
    const savedTheme = localStorage.getItem('theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    const applyTheme = (theme) => {
        if (theme === 'dark') {
            rootEl.setAttribute('data-theme', 'dark');
        } else {
            rootEl.removeAttribute('data-theme');
        }
        if (themeToggle) {
            themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
        }
    };

    applyTheme(savedTheme || (systemDark ? 'dark' : 'light'));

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
    const canvas = document.getElementById('proceduralCanvas');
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
            const isDark = rootEl.getAttribute('data-theme') === 'dark';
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

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const nextTheme = rootEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(nextTheme);
            localStorage.setItem('theme', nextTheme);
            if (canvas && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                canvas.dispatchEvent(new Event('click'));
            }
        });
    }

    // Xử lý Form gửi lời chúc
    const wishForm = document.getElementById('wishForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('wishSubmitBtn');

    // Dán URL Web App dùng chung của CLB vào đây
    const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzCwkM7UbQWm6ENnhFUMXIpIbXqGOr-3JSsI6a-pPNTDMsec57sXYWTnA3CCYCzjr2Q/exec';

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

            // Kiểm tra dữ liệu đầu vào trước khi gửi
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

            // Khóa nút gửi trong lúc đang xử lý
            submitBtn.disabled = true;
            showStatus('Đang gửi lời chúc...', '');

            const payload = {
                mssv,
                ho_ten,
                email,
                nguoi_nhan,
                noi_dung,
            };

            try {
                if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL === '[DÁN_LINK_WEB_APP_CLB]') {
                    showStatus('Bạn chưa dán Link Web App của CLB vào biến GAS_WEBAPP_URL trong app.js.', 'is-error');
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

    // Tải và hiển thị danh sách lời chúc từ Google Sheet (doGet)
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

    const loadWishes = async () => {
        if (!wishListEl) return;

        if (!GAS_WEBAPP_URL || GAS_WEBAPP_URL === '[DÁN_LINK_WEB_APP_CLB]') {
            renderWishEmpty('Chưa cấu hình Link Web App của CLB trong app.js.');
            return;
        }

        renderWishEmpty('Đang tải danh sách lời chúc...');

        try {
            const response = await fetch(GAS_WEBAPP_URL);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();
            if (!result.ok || !Array.isArray(result.data) || result.data.length === 0) {
                renderWishEmpty('Chưa có lời chúc nào. Hãy là người đầu tiên gửi nhé!');
                return;
            }

            wishListEl.innerHTML = '';
            result.data.forEach((item) => {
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
        } catch (error) {
            renderWishEmpty('Không thể tải danh sách lời chúc lúc này.');
        }
    };

    if (refreshWishesBtn) {
        refreshWishesBtn.addEventListener('click', loadWishes);
    }

    loadWishes();
});

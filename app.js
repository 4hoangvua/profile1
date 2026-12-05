// Đợi DOM tải xong mới gắn các sự kiện tương tác
document.addEventListener('DOMContentLoaded', () => {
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

    // Xử lý Form gửi lời chúc
    const wishForm = document.getElementById('wishForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('wishSubmitBtn');

    // Dán URL Web App của Google Apps Script vào đây khi triển khai thật
    const GAS_WEBAPP_URL = '';

    if (wishForm && formStatus && submitBtn) {
        const showStatus = (message, type) => {
            formStatus.textContent = message;
            formStatus.className = `form-status ${type}`;
        };

        wishForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const senderName = wishForm.senderName.value.trim();
            const senderEmail = wishForm.senderEmail.value.trim();
            const wishMessage = wishForm.wishMessage.value.trim();

            // Kiểm tra dữ liệu đầu vào trước khi gửi
            if (!senderName) {
                showStatus('Vui lòng nhập tên của bạn.', 'is-error');
                wishForm.senderName.focus();
                return;
            }

            if (senderEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
                showStatus('Email chưa đúng định dạng.', 'is-error');
                wishForm.senderEmail.focus();
                return;
            }

            if (!wishMessage) {
                showStatus('Vui lòng nhập lời chúc trước khi gửi.', 'is-error');
                wishForm.wishMessage.focus();
                return;
            }

            submitBtn.disabled = true;
            showStatus('Đang gửi lời chúc...', '');

            try {
                // Gửi dữ liệu bằng FormData để tương thích với Google Apps Script Web App
                if (GAS_WEBAPP_URL) {
                    const formData = new FormData(wishForm);
                    await fetch(GAS_WEBAPP_URL, {
                        method: 'POST',
                        body: formData,
                        mode: 'no-cors',
                    });
                }

                showStatus(`Cảm ơn ${senderName}! Lời chúc của bạn đã được gửi thành công.`, 'is-success');
                wishForm.reset();
            } catch (error) {
                showStatus('Có lỗi kết nối khi gửi. Bạn vui lòng thử lại sau nhé.', 'is-error');
            } finally {
                submitBtn.disabled = false;
            }
        });
    }
});

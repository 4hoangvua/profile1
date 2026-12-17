const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbzjBZ3-URsPYZZNLp6IC6JFKg2W7ijCv27mzTmKvQA59VfjwbEq-6fZ3Mj4mVTz0b27/exec"; // Dán link Web App (/exec) từ Google Apps Script vào đây

/**
 * Chống XSS khi chèn chuỗi vào HTML
 */
function escapeHTML(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Kiểm tra người dùng đã dán link /exec thật của GAS chưa
 */
function isGasConfigured() {
    return (
        typeof GAS_WEBAPP_URL === "string" &&
        GAS_WEBAPP_URL.startsWith("https://script.google.com/") &&
        GAS_WEBAPP_URL.includes("/exec")
    );
}

/**
 * Chỉ cho phép URL hợp lệ (http: hoặc https:) để tránh javascript: XSS
 */
function getSafeUrl(rawUrl) {
    const trimmed = String(rawUrl ?? "").trim();
    if (!trimmed) return "";
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return parsed.href;
        }
        return "";
    } catch (e) {
        return "";
    }
}

/**
 * Khởi tạo nút chuyển Dark/Light mode dùng chung cho cả index.html và admin.html
 * @param {Function} [onThemeChange] - Callback chạy mỗi khi theme thay đổi
 */
function initThemeToggle(onThemeChange) {
    const themeToggle = document.getElementById("themeToggle");
    const rootEl = document.documentElement;
    const savedTheme = localStorage.getItem("theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    const applyTheme = (theme) => {
        if (theme === "dark") {
            rootEl.setAttribute("data-theme", "dark");
        } else {
            rootEl.removeAttribute("data-theme");
        }
        if (themeToggle) {
            themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
        }
        if (typeof onThemeChange === "function") {
            onThemeChange(theme);
        }
    };

    applyTheme(savedTheme || (systemDark ? "dark" : "light"));

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const isDark = rootEl.getAttribute("data-theme") === "dark";
            const nextTheme = isDark ? "light" : "dark";
            localStorage.setItem("theme", nextTheme);
            applyTheme(nextTheme);
        });
    }
}

/**
 * Dữ liệu mẫu dùng khi chưa cấu hình GAS_WEBAPP_URL hoặc chạy chế độ Demo
 */
const SAMPLE_DOCS = [
    {
        ma: "TL01",
        tieu_de: "Slide Thực hành HTML5, CSS3 & Flexbox/Grid",
        mon_hoc: "Lập trình Web",
        loai_file: "Slide",
        mo_ta: "Tài liệu tổng hợp bố cục trang web hiện đại, biến CSS và responsive chuẩn mobile 375px.",
        link: "https://developer.mozilla.org/vi/docs/Web/CSS",
        cong_khai: true
    },
    {
        ma: "TL02",
        tieu_de: "Bài tập SQL Server: Truy vấn & Tối ưu Index",
        mon_hoc: "Cơ sở dữ liệu",
        loai_file: "PDF",
        mo_ta: "Bộ 25 bài tập thực hành JOIN, Subquery, View và Stored Procedure cho sinh viên HTTT.",
        link: "https://learn.microsoft.com/en-us/sql/",
        cong_khai: true
    },
    {
        ma: "TL03",
        tieu_de: "Mẫu Google Apps Script kết nối Google Sheets",
        mon_hoc: "Serverless & API",
        loai_file: "Code",
        mo_ta: "Code mẫu doGet/doPost xử lý JSON, tránh lỗi CORS và khóa đồng bộ LockService.",
        link: "https://developers.google.com/apps-script",
        cong_khai: true
    },
    {
        ma: "TL04",
        tieu_de: "Đề cương ôn tập Mạng máy tính (Bản nháp)",
        mon_hoc: "Mạng máy tính",
        loai_file: "Doc",
        mo_ta: "Tài liệu đang biên soạn cho buổi ôn thi cuối kỳ CLB Tin học VNUF2.",
        link: "https://github.com/4hoangvua",
        cong_khai: false
    }
];

const SAMPLE_WISHES = [
    {
        id: "LC001",
        thoi_gian: "2026-12-10 19:30:00",
        mssv: "2454010001",
        ho_ten: "Nguyễn Minh Anh",
        email: "minhanh@example.com",
        nguoi_nhan: "CaLop",
        noi_dung: "Chúc CLB Tin học VNUF2 ngày càng phát triển, có thêm nhiều buổi workshop bổ ích!",
        hien_thi: true
    },
    {
        id: "LC002",
        thoi_gian: "2026-12-10 20:05:12",
        mssv: "2454010018",
        ho_ten: "Lê Quốc Bảo",
        email: "",
        nguoi_nhan: "Trần Đình Hoàng",
        noi_dung: "Cảm ơn anh Hoàng đã hướng dẫn tận tình phần kết nối Google Sheets qua Apps Script.",
        hien_thi: true
    },
    {
        id: "LC003",
        thoi_gian: "2026-12-11 08:15:40",
        mssv: "2454010042",
        ho_ten: "Phạm Thảo Vy",
        email: "vypham@example.com",
        nguoi_nhan: "CaLop",
        noi_dung: "Chúc cả lớp K70 Hệ thống thông tin ôn thi thật tốt và đạt điểm cao nhé!",
        hien_thi: true
    }
];

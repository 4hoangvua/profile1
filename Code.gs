const SHEET_WISHES = 'LoiChuc';
const SHEET_DOCS = 'TaiLieu_HocTap';
const ADMIN_PROP_KEY = 'ADMIN_KEY';

const WISH_HEADERS = [
  'thoi_gian',
  'mssv',
  'ho_ten',
  'email',
  'nguoi_nhan',
  'noi_dung',
  'id',
  'hien_thi'
];

const DOC_HEADERS = [
  'Mã',
  'Tiêu đề',
  'Môn học',
  'Loại file',
  'Mô tả',
  'Link',
  'Công khai'
];

/**
 * Tạo menu tiện ích trên Google Sheet (không bấm Run trực tiếp hàm này trong Apps Script)
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('VNUF2 Profile')
    .addItem('Khởi tạo dữ liệu Buổi 7', 'khoiTaoDuLieuBuoi7')
    .addSeparator()
    .addItem('Đặt mã Admin Key', 'datAdminKey')
    .addItem('Kiểm tra trạng thái Admin Key', 'kiemTraAdminKey')
    .addToUi();
}

/**
 * Đặt hoặc đổi ADMIN_KEY lưu trong Script Properties
 */
function datAdminKey() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Đặt mã Admin Key',
    'Nhập mật khẩu quản trị (ít nhất 6 ký tự):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;

  const key = String(res.getResponseText() || '').trim();
  if (key.length < 6) {
    ui.alert('Admin Key phải có ít nhất 6 ký tự.');
    return;
  }

  PropertiesService.getScriptProperties().setProperty(ADMIN_PROP_KEY, key);
  ui.alert('Đã lưu ADMIN_KEY thành công vào Script Properties.');
}

/**
 * Kiểm tra xem ADMIN_KEY đã được cấu hình chưa
 */
function kiemTraAdminKey() {
  const ui = SpreadsheetApp.getUi();
  const key = PropertiesService.getScriptProperties().getProperty(ADMIN_PROP_KEY);
  if (key && String(key).trim().length > 0) {
    ui.alert('ADMIN_KEY đã được thiết lập (độ dài ' + String(key).trim().length + ' ký tự).');
  } else {
    ui.alert('Chưa có ADMIN_KEY! Vui lòng đặt qua menu hoặc Project Settings > Script Properties.');
  }
}

/**
 * Khởi tạo / nâng cấp 2 tab LoiChuc và TaiLieu_HocTap kèm dữ liệu mẫu
 */
function khoiTaoDuLieuBuoi7() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureWishesSheet_(ss);
  ensureDocsSheet_(ss);

  try {
    SpreadsheetApp.getUi().alert('Đã khởi tạo và kiểm tra xong 2 sheet: LoiChuc & TaiLieu_HocTap.');
  } catch (e) {
    // Bỏ qua nếu chạy trực tiếp từ trình soạn thảo Apps Script không có UI Sheet
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseBool_(val, defaultVal) {
  if (val === true || val === false) return val;
  const s = String(val === undefined || val === null ? '' : val).trim().toLowerCase();
  if (s === '') return defaultVal;
  if (s === 'true' || s === '1' || s === 'yes' || s === 'co') return true;
  if (s === 'false' || s === '0' || s === 'no' || s === 'khong') return false;
  return defaultVal;
}

function formatNow_() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');
}

function verifyAdminKey_(inputKey) {
  const stored = PropertiesService.getScriptProperties().getProperty(ADMIN_PROP_KEY);
  if (!stored || !String(stored).trim()) {
    return { ok: false, error: 'Server chưa cấu hình ADMIN_KEY trong Script Properties.' };
  }
  if (String(inputKey || '').trim() !== String(stored).trim()) {
    return { ok: false, error: 'Admin Key không chính xác.' };
  }
  return { ok: true };
}

/**
 * Đảm bảo tab LoiChuc tồn tại đủ 8 cột và tự nâng cấp từ 6 cột cũ
 */
function ensureWishesSheet_(ss) {
  let sheet = ss.getSheetByName(SHEET_WISHES);
  if (!sheet) {
    const firstSheet = ss.getSheets()[0];
    if (firstSheet && firstSheet.getLastRow() === 0) {
      sheet = firstSheet;
      sheet.setName(SHEET_WISHES);
    } else if (firstSheet && firstSheet.getLastRow() > 0 && !ss.getSheetByName(SHEET_DOCS)) {
      // Nếu sheet đầu tiên đang là bảng 6 cột lời chúc cũ, đổi tên thành LoiChuc
      const headerRow = firstSheet.getRange(1, 1, 1, Math.min(6, firstSheet.getLastColumn())).getValues()[0];
      const joined = headerRow.join('|').toLowerCase();
      if (joined.indexOf('mssv') !== -1 || joined.indexOf('ho_ten') !== -1 || firstSheet.getName() === 'Sheet1' || firstSheet.getName() === 'Trang tính1') {
        sheet = firstSheet;
        sheet.setName(SHEET_WISHES);
      }
    }
  }

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_WISHES);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(WISH_HEADERS);
    const now = formatNow_();
    sheet.appendRow([now, '2454010001', 'Nguyễn Minh Anh', 'minhanh@example.com', 'CaLop', 'Chúc CLB Tin học VNUF2 ngày càng phát triển và có thêm nhiều buổi workshop thực chiến!', 'LC001', true]);
    sheet.appendRow([now, '2454010018', 'Lê Quốc Bảo', '', 'Trần Đình Hoàng', 'Cảm ơn anh Hoàng đã chia sẻ tài liệu rất dễ hiểu cho sinh viên K70.', 'LC002', true]);
    return sheet;
  }

  // Nâng cấp header nếu đang thiếu cột id / hien_thi
  const lastCol = sheet.getLastColumn();
  if (lastCol < WISH_HEADERS.length) {
    sheet.getRange(1, 1, 1, WISH_HEADERS.length).setValues([WISH_HEADERS]);
  }

  // Tự cấp id và hien_thi mặc định cho các dòng cũ chưa có
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const range = sheet.getRange(2, 1, lastRow - 1, WISH_HEADERS.length);
    const values = range.getValues();
    let maxNum = 0;

    for (let i = 0; i < values.length; i++) {
      const m = String(values[i][6] || '').match(/^LC(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }

    let changed = false;
    for (let i = 0; i < values.length; i++) {
      if (!String(values[i][6] || '').trim()) {
        maxNum++;
        values[i][6] = 'LC' + ('000' + maxNum).slice(-3);
        changed = true;
      }
      if (values[i][7] === '' || values[i][7] === null || values[i][7] === undefined) {
        values[i][7] = true;
        changed = true;
      }
    }
    if (changed) {
      range.setValues(values);
    }
  }

  return sheet;
}

/**
 * Đảm bảo tab TaiLieu_HocTap tồn tại kèm dữ liệu mẫu
 */
function ensureDocsSheet_(ss) {
  let sheet = ss.getSheetByName(SHEET_DOCS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_DOCS);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(DOC_HEADERS);
    sheet.appendRow(['TL01', 'Slide Thực hành HTML5, CSS3 & Flexbox/Grid', 'Lập trình Web', 'Slide', 'Tổng hợp bố cục Flexbox/Grid, biến CSS và responsive 375px.', 'https://developer.mozilla.org/vi/docs/Web/CSS', true]);
    sheet.appendRow(['TL02', 'Bài tập SQL Server: Truy vấn & Index', 'Cơ sở dữ liệu', 'PDF', 'Bộ 25 bài tập JOIN, Subquery, View và Stored Procedure.', 'https://learn.microsoft.com/en-us/sql/', true]);
    sheet.appendRow(['TL03', 'Mẫu Google Apps Script kết nối Sheets', 'Serverless & API', 'Code', 'Code mẫu doGet/doPost xử lý JSON, tránh CORS và dùng LockService.', 'https://developers.google.com/apps-script', true]);
    sheet.appendRow(['TL04', 'Đề cương ôn tập Mạng máy tính (Nháp)', 'Mạng máy tính', 'Doc', 'Tài liệu đang biên soạn nội bộ cho buổi ôn thi cuối kỳ.', 'https://github.com/4hoangvua', false]);
  }
  return sheet;
}

function nextWishId_(sheet) {
  const lastRow = sheet.getLastRow();
  let maxNum = 0;
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 7, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      const m = String(ids[i][0] || '').match(/^LC(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  }
  return 'LC' + ('000' + (maxNum + 1)).slice(-3);
}

function nextDocCode_(sheet) {
  const lastRow = sheet.getLastRow();
  let maxNum = 0;
  if (lastRow > 1) {
    const codes = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < codes.length; i++) {
      const m = String(codes[i][0] || '').match(/^TL(\d+)$/i);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
  }
  const next = maxNum + 1;
  return 'TL' + (next < 10 ? '0' + next : String(next));
}

function readAllWishes_(sheet, includeSensitive) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, WISH_HEADERS.length).getValues();
  const list = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[1] && !r[2] && !r[5]) continue;
    const visible = parseBool_(r[7], true);
    if (!includeSensitive && !visible) continue;

    const item = {
      id: String(r[6] || ''),
      thoi_gian: String(r[0] || ''),
      ho_ten: String(r[2] || ''),
      nguoi_nhan: String(r[4] || 'CaLop'),
      noi_dung: String(r[5] || ''),
      hien_thi: visible
    };

    if (includeSensitive) {
      item.mssv = String(r[1] || '');
      item.email = String(r[3] || '');
    }
    list.push(item);
  }

  return list.reverse();
}

function readAllDocs_(sheet, includeDrafts) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, DOC_HEADERS.length).getValues();
  const list = [];

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] && !r[1]) continue;
    const isPublic = parseBool_(r[6], true);
    if (!includeDrafts && !isPublic) continue;

    list.push({
      ma: String(r[0] || ''),
      tieu_de: String(r[1] || ''),
      mon_hoc: String(r[2] || ''),
      loai_file: String(r[3] || ''),
      mo_ta: String(r[4] || ''),
      link: String(r[5] || ''),
      cong_khai: isPublic
    });
  }

  return list;
}

function findRowByValue_(sheet, colIndex, targetValue) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const values = sheet.getRange(2, colIndex, lastRow - 1, 1).getValues();
  const target = String(targetValue || '').trim();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === target) {
      return i + 2;
    }
  }
  return -1;
}

/**
 * GET API công khai:
 * - ?action=docs -> trả items tài liệu công khai
 * - mặc định -> trả data lời chúc đang hiển thị (ẩn mssv, email)
 */
function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const action = e && e.parameter && e.parameter.action ? String(e.parameter.action) : '';

    if (action === 'docs') {
      const docSheet = ensureDocsSheet_(ss);
      const items = readAllDocs_(docSheet, false);
      return jsonOut_({ ok: true, items: items });
    }

    const wishSheet = ensureWishesSheet_(ss);
    const data = readAllWishes_(wishSheet, false);
    return jsonOut_({ ok: true, data: data });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message });
  }
}

/**
 * POST API:
 * - Mặc định / create_wish: công khai, ghi lời chúc mới
 * - Các action quản trị: bắt buộc xác thực admin_key
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const action = String(data.action || 'create_wish').trim();
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // 1. Tạo lời chúc công khai
    if (action === 'create_wish') {
      const mssv = String(data.mssv || '').trim();
      const ho_ten = String(data.ho_ten || '').trim();
      const email = String(data.email || '').trim();
      const nguoi_nhan = String(data.nguoi_nhan || 'CaLop').trim() || 'CaLop';
      const noi_dung = String(data.noi_dung || '').trim();

      if (!mssv || !ho_ten || !noi_dung) {
        return jsonOut_({ ok: false, error: 'Thiếu mssv, ho_ten hoặc noi_dung.' });
      }

      const wishSheet = ensureWishesSheet_(ss);
      const id = nextWishId_(wishSheet);
      const thoi_gian = formatNow_();

      wishSheet.appendRow([thoi_gian, mssv, ho_ten, email, nguoi_nhan, noi_dung, id, true]);
      return jsonOut_({ ok: true, id: id, thoi_gian: thoi_gian });
    }

    // 2. Xác thực Admin Key cho mọi action quản trị bên dưới
    const auth = verifyAdminKey_(data.admin_key);
    if (!auth.ok) {
      return jsonOut_({ ok: false, error: auth.error });
    }

    if (action === 'admin_verify') {
      return jsonOut_({ ok: true });
    }

    if (action === 'admin_list_all') {
      const docSheet = ensureDocsSheet_(ss);
      const wishSheet = ensureWishesSheet_(ss);
      return jsonOut_({
        ok: true,
        docs: readAllDocs_(docSheet, true),
        wishes: readAllWishes_(wishSheet, true)
      });
    }

    // --- CRUD TÀI LIỆU ---
    if (action === 'create_doc') {
      const docSheet = ensureDocsSheet_(ss);
      const tieu_de = String(data.tieu_de || '').trim();
      const mon_hoc = String(data.mon_hoc || '').trim();
      const loai_file = String(data.loai_file || '').trim();
      const mo_ta = String(data.mo_ta || '').trim();
      const link = String(data.link || '').trim();
      const cong_khai = parseBool_(data.cong_khai, true);

      if (!tieu_de || !mon_hoc || !loai_file) {
        return jsonOut_({ ok: false, error: 'Thiếu tiêu đề, môn học hoặc loại file.' });
      }

      const ma = nextDocCode_(docSheet);
      docSheet.appendRow([ma, tieu_de, mon_hoc, loai_file, mo_ta, link, cong_khai]);
      return jsonOut_({ ok: true, ma: ma });
    }

    if (action === 'update_doc') {
      const docSheet = ensureDocsSheet_(ss);
      const rowNum = findRowByValue_(docSheet, 1, data.ma);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy mã tài liệu.' });

      const tieu_de = String(data.tieu_de || '').trim();
      const mon_hoc = String(data.mon_hoc || '').trim();
      const loai_file = String(data.loai_file || '').trim();
      const mo_ta = String(data.mo_ta || '').trim();
      const link = String(data.link || '').trim();
      const cong_khai = parseBool_(data.cong_khai, true);

      docSheet.getRange(rowNum, 2, 1, 6).setValues([[tieu_de, mon_hoc, loai_file, mo_ta, link, cong_khai]]);
      return jsonOut_({ ok: true });
    }

    if (action === 'toggle_doc_public') {
      const docSheet = ensureDocsSheet_(ss);
      const rowNum = findRowByValue_(docSheet, 1, data.ma);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy mã tài liệu.' });

      const current = parseBool_(docSheet.getRange(rowNum, 7).getValue(), true);
      const nextVal = data.cong_khai !== undefined ? parseBool_(data.cong_khai, !current) : !current;
      docSheet.getRange(rowNum, 7).setValue(nextVal);
      return jsonOut_({ ok: true, cong_khai: nextVal });
    }

    if (action === 'delete_doc') {
      const docSheet = ensureDocsSheet_(ss);
      const rowNum = findRowByValue_(docSheet, 1, data.ma);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy mã tài liệu.' });

      docSheet.deleteRow(rowNum);
      return jsonOut_({ ok: true });
    }

    // --- CRUD LỜI CHÚC ---
    if (action === 'update_wish') {
      const wishSheet = ensureWishesSheet_(ss);
      const rowNum = findRowByValue_(wishSheet, 7, data.id);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy ID lời chúc.' });

      const mssv = String(data.mssv || '').trim();
      const ho_ten = String(data.ho_ten || '').trim();
      const email = String(data.email || '').trim();
      const nguoi_nhan = String(data.nguoi_nhan || 'CaLop').trim() || 'CaLop';
      const noi_dung = String(data.noi_dung || '').trim();
      const hien_thi = parseBool_(data.hien_thi, true);

      wishSheet.getRange(rowNum, 2, 1, 5).setValues([[mssv, ho_ten, email, nguoi_nhan, noi_dung]]);
      wishSheet.getRange(rowNum, 8).setValue(hien_thi);
      return jsonOut_({ ok: true });
    }

    if (action === 'toggle_wish_visible') {
      const wishSheet = ensureWishesSheet_(ss);
      const rowNum = findRowByValue_(wishSheet, 7, data.id);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy ID lời chúc.' });

      const current = parseBool_(wishSheet.getRange(rowNum, 8).getValue(), true);
      const nextVal = data.hien_thi !== undefined ? parseBool_(data.hien_thi, !current) : !current;
      wishSheet.getRange(rowNum, 8).setValue(nextVal);
      return jsonOut_({ ok: true, hien_thi: nextVal });
    }

    if (action === 'delete_wish') {
      const wishSheet = ensureWishesSheet_(ss);
      const rowNum = findRowByValue_(wishSheet, 7, data.id);
      if (rowNum === -1) return jsonOut_({ ok: false, error: 'Không tìm thấy ID lời chúc.' });

      wishSheet.deleteRow(rowNum);
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: 'Action không hợp lệ: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

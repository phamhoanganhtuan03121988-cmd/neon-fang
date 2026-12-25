// Năm phương tiện: chỉ số, màu, lối đánh. Bốn ô hình dạng: xe, thú đất, thú bay, thú biển
export const VH = {
  truck: { tag: 'Xe đầu kéo. Cân bằng, dễ lái, đánh gần đã tay', ac: [255,92,52], n: ['Chiến xa', 'Sư vương', 'Thiên ưng', 'Sát ngư'], sp: 1, side: 1, arm: 1, eng: 1, gun: { cd: .17, d: 1 }, st: [3, 3, 3], pal: null, tr: [7, 4.2, 2],
    gy: 3.9, ex: [[1.36, 5, 1]], cl: 'Vồ', ic: 'claw', sk: 'Vồ ba nhát, nhát cuối quật đuôi', ult: 'Gầm xung kích', us: 'Tiếng gầm thổi bay mọi thứ quanh thân' },
  super: { tag: 'Siêu xe. Nhanh nhất, lách nhẹ, giáp mỏng', ac: [255,178,56], n: ['Thần tốc', 'Phong báo', 'Tốc ưng', 'Kiếm ngư'], sp: 1.13, side: 1.25, arm: 1.28, eng: 1.65, gun: { cd: .105, d: .62 }, st: [5, 2, 3], pal: [.74, .27, .012], tr: [9, 5.5, 1], cam: [3.5, 9.6, 1.1],
    gy: 1.1, ex: [[.44, .95, 4.3, 1]], cl: 'Lao vồ', ic: 'dash', sk: 'Phóng vọt tới, xuyên qua mọi vật cản', ult: 'Vệt sáng', us: 'Chạy hết tốc lực, tự vồ mọi thứ trên đường' },
  cont: { tag: 'Xe container. Lì đòn nhất, đạn nặng, đổi hướng chậm', ac: [112,176,255], n: ['Thiết giáp', 'Cự tượng', 'Dực long', 'Bạo kình'], sp: .92, side: .84, arm: .68, eng: .8, gun: { cd: .44, d: 2.8, bm: 1 }, st: [2, 5, 4], pal: [.022, .11, .32], tr: [2, 4.5, 8], cam: [5, 13.4, 2],
    gy: 4.3, ex: [[1.1, 4.1, -2.7]], cl: 'Giậm', ic: 'stomp', sk: 'Giậm nứt đất, hất tung cả dãy xe', ult: 'Địa chấn', us: 'Mặt đường nứt toác dồn dập về phía trước' },
  tank: { tag: 'Xe bồn. Phun lửa liên tục, thiêu rụi giáp trùm', ac: [255,136,48], n: ['Hỏa xa', 'Bạo long', 'Hỏa phượng', 'Sấu vương'], sp: .97, side: .94, arm: .88, eng: .88, gun: { cd: .21, d: .66, n: 2 }, st: [3, 4, 4], pal: [.36, .375, .4], tr: [8, 2.6, .4], cam: [4.9, 13, 2],
    gy: 4.3, ex: [[1.1, 4.1, -2.7]], cl: 'Phun lửa', ic: 'ult', sk: 'Giữ nút để phun lửa liên tục', ult: 'Hỏa ngục', us: 'Biển lửa quét sạch phía trước' },
  bus: { tag: 'Xe buýt. Bắn chùm ba viên, ném bê tông từ xa', ac: [92,214,190], n: ['Lôi xa', 'Hầu vương', 'Quỷ dực', 'Lôi ngư'], sp: .98, side: 1.02, arm: .8, eng: .92, gun: { cd: .31, d: .58, n: 3 }, st: [3, 4, 3], pal: [.02, .2, .135], tr: [3, 7, 4.5], cam: [4.9, 13, 2],
    gy: 3.7, ex: [[.85, .6, 5.1, 1]], cl: 'Đấm', ic: 'fist', sk: 'Đấm hai nhát, nhát thứ ba ném tảng bê tông', ult: 'Mưa bê tông', us: 'Ném liên hoàn mười hai tảng bê tông' },
};
export const IDS = Object.keys(VH);
// Đòn riêng khi bay và khi bơi: [tên, biểu tượng, mô tả, tuyệt chiêu, mô tả tuyệt chiêu]
export const MV = {
  truck: { eagle: ['Quắp', 'claw', 'Lao tới quắp nát mục tiêu trước mặt', 'Mưa tên lửa', 'Mười bốn tên lửa tự tìm mục tiêu'], shark: ['Cắn xé', 'bite2', 'Đớp nát mọi thứ trước mõm', 'Sóng hủy diệt', 'Sóng nén quét sạch xung quanh'] },
  super: { eagle: ['Bổ nhào', 'dash', 'Cụp cánh lao như mũi tên, xuyên qua tất cả', 'Phá tường âm thanh', 'Bay siêu thanh, mỗi tiếng nổ quét một vùng rộng'], shark: ['Đâm xuyên', 'stab', 'Phóng gươm xuyên cả hàng mục tiêu', 'Trăm nhát gươm', 'Đâm liên hoàn vào từng mục tiêu quanh đó'] },
  cont: { eagle: ['Thả hàng', 'crate', 'Thả ba thùng container tự tìm mục tiêu', 'Rải thảm', 'Mười sáu thùng container dội xuống liên tiếp'], shark: ['Quật đuôi', 'tail', 'Quật đuôi tạo sóng lớn đẩy tới trước', 'Sóng thần', 'Ba đợt sóng cuốn phăng cả vùng biển'] },
  tank: { eagle: ['Phun lửa', 'ult', 'Giữ nút để phun lửa liên tục', 'Tái sinh', 'Hồi 35 giáp, bùng lửa quanh thân'], shark: ['Ngoạm xoáy', 'roll2', 'Ngoạm chặt rồi xoay tròn xé nát', 'Vòng xoáy tử thần', 'Xoáy nước hút và nghiền mọi thứ phía trước'] },
  bus: { eagle: ['Siêu âm', 'sonar', 'Tiếng thét làm vỡ vụn drone và đạn', 'Tiếng thét chúa', 'Bảy đợt sóng âm nối nhau'], shark: ['Phóng điện', 'volt', 'Điện giật bốn mục tiêu gần nhất', 'Bão điện', 'Sét đánh liên hồi quanh thân'] },
};

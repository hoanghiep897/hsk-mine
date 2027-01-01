# Thiết kế: Nghe Nói Tiếng Trung

Đã duyệt ngày 2026-12-25. Hiện có 24 bài (240 câu), dùng giọng máy. Còn chờ: mp3 (thả vào `public/audio/` rồi chạy `npm run audio`) và người bản xứ kiểm tra câu (`npm run validate` liệt kê).

## Mục đích
Người Việt chưa biết tiếng Trung, học khoảng 45 phút mỗi ngày trên điện thoại, để đi du lịch và làm việc.
Chỉ luyện nghe và nói. Không dạy viết chữ Hán. Không chấm điểm phát âm.

## Cách làm đã chọn
- **Âm thanh:** ưu tiên mp3, không có thì dùng giọng zh-CN của máy. Bản đầu dùng giọng máy, chủ dự án cung cấp mp3 sau.
  Không bao giờ thay bằng giọng khác zh-CN.
- **Ôn tập:** thư viện `ts-fsrs` thay vì tự viết SM-2, vì đã được kiểm chứng.
- **Dữ liệu:** JSON trong `content/`, kiểm tra bằng zod và `npm run validate`.
- **Đóng gói sau này:** mọi thứ phụ thuộc thiết bị nằm trong `src/platform/`, tạo ở `src/app/services.ts`.
  Bản Capacitor chỉ thay phần đó. Các phần cần thay khi làm app: ghi âm, nhận giọng nói,
  đọc bằng giọng máy, rung, lưu file, giữ sáng màn hình, cách cài (luôn là `da-cai`); nút back của Android cần nối vào `history.back()`.

## Quy ước
- Người ta nói với Minh thì dịch 您 là "anh/chị", vì một câu có thể dùng lại ở nhiều chuyện.
- Mỗi câu có 2 thẻ: nghe rồi nhớ nghĩa; thấy tiếng Việt rồi nói tiếng Trung. Thẻ được tạo khi học xong một chặng, hẹn ôn
  từ 4 giờ sáng hôm sau. Câu nào trả lời sai trong chặng thì tới hạn ngay.
- Thẻ hẹn từ một ngày trở lên thì ôn được từ 4 giờ sáng ngày đó, không phải đợi đúng giờ đã ôn lần trước.
  Số ngày giữa hai lần ôn đếm theo giờ địa phương (`ts-fsrs` vốn đếm theo UTC).
- Một "ngày học" đổi lúc 4 giờ sáng ở mọi nơi (`src/core/progress/studyDay.ts`), nên học quá nửa đêm vẫn tính cho ngày hôm trước.
- "Bài hôm nay" là bài đầu tiên chưa xong. Không khóa bài nào.
- Tiến độ của bản cũ (đã xong học, nghe, nói) được tính là đã xong cả 3 chặng.
- Ngày học được tính khi xong một phần của bài, trả lời ít nhất một thẻ ôn, chơi hết một trò luyện tập,
  hoặc nghe liên tục đủ 10 câu.
- Pinyin ghi thanh gốc. Đường nét phía trên vẽ thanh đọc thật. Biến điệu được ghi chú riêng.
- Ghi âm: nói xong chừng 1,6 giây thì máy tự dừng, có cột sóng cho thấy máy đang nghe. Máy không đo được âm lượng thì bấm để dừng.
- Giọng máy: mỗi nhân vật có cao độ riêng (`src/core/content/voices.ts`) để phân biệt ai đang nói. Tốc độ "Nghe" chỉnh trong Cài đặt,
  "Nghe chậm" thì giữ nguyên.
- Bản ghi âm chỉ nằm trong bộ nhớ tạm, trừ câu người học tự giữ ở cuối tập (lưu trên máy). Không bản nào bị gửi đi.
- `review.status` là `ok` nghĩa là người soạn chắc chắn, không có nghĩa là người bản xứ đã duyệt.

## Câu chuyện của Minh
Mỗi bài là một tập truyện. Người học là Minh, gặp Lan, người phục vụ, người bán hàng, tài xế,
quản lý Vương, lễ tân, dược sĩ, nhân viên sân bay.
Mỗi tập có 3 chặng ngắn, sau đó đóng vai Minh trong hội thoại. Trang chủ chỉ có một nút chính, dẫn tới việc kế tiếp.

- Một chặng trộn các bước: đoán nghĩa câu mới, nói theo, nghe chọn nghĩa, xếp câu, nghe thanh, nối cặp, tự nhớ rồi nói.
  Cách xếp bước nằm ở `src/core/practice/leg.ts`. Lời truyện nằm ở `content/story.json`.
- Trả lời sai thì gặp lại câu đó cuối chặng. Không trừ điểm, không bắt học lại từ đầu.
- "Không tiện nói" bỏ các bước nói trong phần còn lại của chặng.
- Chặng học dở được giữ trên máy 7 ngày (`localStorage`): tải lại trang hay tắt app thì vẫn học tiếp từ đúng bước. Trang chủ ghi còn mấy bước.
- Ôn tập: bấm nhầm mức nhớ thì có nút "Sửa lại" ở thẻ kế tiếp, hoặc ở màn kết quả nếu là thẻ cuối. Xong lượt thì hiện các câu vừa quên để nghe lại.
- Dùng máy tính thì có phím tắt: số để chọn, Enter để đi tiếp, N để nghe. Gợi ý phím chỉ hiện khi dùng chuột.
- Sao thưởng dựa trên số lần chọn sai, không phải điểm phát âm.
- Đóng vai dở cũng được giữ 7 ngày, mở lại thì có nút "Nói tiếp từ câu…".
- Hội thoại có hai cách: chọn câu trả lời, hoặc tự nói không gợi ý. Đóng xong một lần thì có thể đổi vai với người kia.
- Back khi đang mở hộp hỏi hoặc thẻ "Đưa họ xem" thì chỉ đóng hộp hay thẻ đó.
- Trang vừa mở, chưa ai chạm thì điện thoại không cho phát tiếng: app nhắc bấm Nghe ngay, không chờ hết giờ.
- Safari hay gửi nhầm tin "đọc xong" của câu cũ cho câu mới khi bấm nhanh. `speechEngine.ts` nhận ra tin nhầm và đọc lại câu đó.
- Cuộc gọi cắt ngang giọng đọc, file mp3 hay âm báo: quay lại app thì phát tiếp được, không kẹt.
- Nghe câu mà chọn sai thì nghe được cả câu đúng lẫn câu vừa chọn, để so hai câu cạnh nhau.
- Luyện thanh: chọn sai thì chỉ ngay cách phân biệt hai thanh đó. Xong lượt có các âm đã nhầm để nghe lại và cặp thanh hay nhầm nhất.
- "Tập nói bốn thanh": ghi âm một âm rồi vẽ đường cao thấp của giọng trên dáng thanh cần nói. Đo ngay trên máy
  (`core/speech/pitch.ts`, tự tương quan), không gửi đi đâu, không cần mạng. Chỉ nói hướng giọng (bằng, lên, xuống,
  xuống rồi lên), không gọi là điểm phát âm. Giọng khàn hoặc ồn quá thì báo chưa nghe rõ chứ không đoán. Đã thử với 180 âm
  của 9 giọng máy; chưa thử với giọng người học thật.
- "Thanh trong từ hai âm" lấy từ trong khung câu, hỏi thanh của cả hai âm. Không hỏi cặp 3-3 vì đọc y như 2-3.
- iPhone cắt kết nối IndexedDB khi app nằm nền lâu: kho lưu tự mở lại và ghi lại, nên mọi thao tác ghi phải chạy lại được.
- Đồng hồ 60 giây dừng khi rời app hoặc khi hộp hỏi đang mở. Quay lại app sau hơn một giờ thì tìm bản mới.
- Mục Sổ câu: ghim câu hay dùng lên đầu; gập theo chủ đề; tìm câu, gõ không dấu, sai thứ tự từ, hoặc gõ tên bài cũng được. Khi tìm thì có cả câu ghép từ khung. Nhóm "Khi cần gấp" (cảnh sát, cấp cứu, lạc đường…) nằm sẵn ở đầu. Gõ có dấu thì phải đúng dấu, để "đá" không ra mọi câu có chữ "đã".
  Không câu nào khớp thì hiện tối đa 6 câu gần giống, chọn theo từ hiếm chung (`nearPhrases`).
  Chạm một câu thì nghe được bản chậm, và "Đưa họ xem" hiện chữ Hán thật to cho người đối diện đọc.
- Thử thách 60 giây và Bạn nói gì đây: chơi xong thì hiện các câu đã chọn sai để nghe lại.
- Hình vẽ bằng SVG trong mã, âm báo tạo bằng WebAudio, nên không cần tải thêm file và chạy được offline.
- `public/sw-audio.js` chạy trong service worker để file thu âm phát được khi mất mạng trên iPhone. Safari đòi trả lời từng đoạn (206), còn
  phần offline của Workbox luôn trả cả file.
- Trang thu âm (`scripts/studio/`, `npm run thu-am`) hiện chữ, pinyin, cách đọc thật và nghĩa, rồi lưu m4a đúng tên. Câu còn chờ kiểm tra thì có nhắc.
  Trang chỉ nhận yêu cầu từ chính máy này và chỉ ghi những tên có trong `content/recordings.json`.
- File thu âm được tải sẵn hết ở lần mở đầu để nghe được khi mất mạng. Đang tải mà rớt mạng thì lần mở sau tải tiếp phần còn thiếu.
  748 file có thể nặng vài chục MB, nên khi thu xong hãy nén vừa phải (mp3 một kênh, 64 kbps là đủ cho giọng nói).
- Đọc cài đặt đã lưu theo từng mục (`readSettings`): một mục hỏng hay một mục lạ không làm mất câu ghim, bài tự giới thiệu và các phần đã đạt.

## Mục Luyện tập
- **Ôn thẻ:** mỗi lượt 20 thẻ, xen kẽ thẻ nghe và thẻ nói. Còn thẻ thì hỏi có ôn tiếp không, không bắt làm hết.
- **Câu sai khi chơi:** ở Thử thách, Bạn nói gì đây và Đáp ngay, câu chọn sai được dời thẻ về sáng hôm sau (`cardsToReviewSoon`).
  Độ nhớ của thẻ giữ nguyên, vì khi chơi có thể chỉ là bấm vội.
- **Gợi ý từ đầu:** chỗ nào phải tự nhớ câu để nói (thẻ nói, bước nói trong chặng, đóng vai không gợi ý) đều mớm được từng từ, trừ từ cuối.
- **Cách đọc phiên âm:** `/phien-am`, dữ liệu ở `content/letters.json`. Mỗi dòng là một chữ mà đọc kiểu tiếng Việt sẽ sai (q, c, zh, i sau sh…),
  so với âm gần giống trong tiếng Việt. Trường `match` tìm chữ đó trong từng âm tiết, nên lúc học câu mới app tự nhắc tối đa ba chữ có trong câu.
  Ví dụ chỉ lấy từ câu đã có trong bảng thu âm.
- **Nói từ trí nhớ:** nói xong cả bài thì có thêm một lượt chỉ hiện nghĩa tiếng Việt. Bí thì bấm xem gợi ý từ đầu hoặc câu mẫu.
- **Tự xoay xở:** hội thoại rẽ nhánh ở `content/missions.json`. Người học nghe, chọn một ý bằng tiếng Việt, tự nói câu đó, nghe câu mẫu rồi tự chấm. Hướng nào đã gặp hết kết cục thì có dấu (`isExplored`).
  Không có lựa chọn sai: mỗi cách nói dẫn tới một diễn biến, mỗi chuyện có từ hai tới năm kết cục. Chuyện chỉ trỏ tới câu đã có nên không phải thu âm thêm,
  và mở khi đã học hết các tập có câu trong đó. Bộ kiểm tra (`validateMissions.ts`) bắt đường cụt, lượt không ai tới được và câu không tồn tại.
  Kết cục đã gặp lưu ở `settings.endings`.
- **Thử sức cuối phần:** `/thu-suc/:stageId`, 10 tới 12 câu nửa nghe nửa nói bốc đều các tập, mỗi câu chọn một lần, đúng từ 80% là đạt (`passedStages`). Đạt mà còn tập chưa học thì được bỏ qua: tập tính là xong, thẻ ôn coi như đã nhớ và mỗi ngày chỉ thêm 12 thẻ, xếp sau các thẻ đã hẹn (`createKnownCards`).
- **Cuộc gọi tới:** ở `content/calls.json`, chỉ trỏ tới câu đã có. Mỗi ngày học một nhân vật gọi tới ở trang chủ (`lastCallDay`), bấm Nghe máy hay Để sau thì hôm đó thôi. Người học chỉ thấy ý cần nói; nghe xong câu mẫu 2,5 giây thì tự sang lượt sau. Cúp máy rồi mới hiện chữ của cả cuộc gọi. Cuộc nào mở là do đã học hết các bài có câu trong đó; nghe hết thì xoay vòng theo ngày.
- **Đáp ngay:** người kia nói một câu, không hiện chữ, người học đáp to rồi chọn câu khớp. Lượt đáp nằm ở `content/replies.json`,
  trỏ tới câu và lời thoại đã có nên không phải thu âm thêm. Mỗi lượt ghi rõ hai câu nhiễu chắc chắn không hợp.
- **Bạn nói gì đây?** App kể một tình huống, người học nói rồi chọn câu khớp. Tình huống nằm ở `content/situations.json`.
  `alsoFits` ghi các câu khác cũng hợp, để không bao giờ đưa chúng ra làm đáp án sai.
  Luôn có một câu nhiễu lấy từ chính tập của câu đúng, để không loại trừ được theo chủ đề.
- **Đáp án nhiễu của câu hỏi nghe** (`src/core/practice/distractors.ts`): một nửa có chữ giống câu đúng, còn lại dài ngắn tương đương, để không đoán được theo độ dài. Riêng lần đoán đầu của câu mới thì chọn nhiễu dễ.
- Trang Luyện tập ghi phần còn mới của từng trò (`news` trong `games.ts`): mấy đoạn chưa nghe, mấy cuộc chưa nghe, mấy kết cục chưa gặp. Hết thì không nhắc nữa.
- Trong Tự giới thiệu có phần "Nghe hỏi rồi trả lời": người khác hỏi (trường `question` trong `content/about.json`), người học đáp
  bằng câu của chính mình. Chỉ hỏi những điều đã có trong bài, thứ tự xáo mỗi lần.
- Nghe xong một đoạn nhật ký thì có thể kể lại cả đoạn, chỉ nhìn ý tiếng Việt (`features/voice/Recital.tsx`, dùng chung với Tự giới thiệu). Bản ghi giữ trong kho giọng với mã `ke-lai/<mã đoạn>`.
- **Thời gian học** (`src/platform/study/studyClock.ts`, `src/core/progress/studyTime.ts`): cộng quãng giữa hai lần chạm máy hoặc nghe,
  mỗi quãng tối đa một phút nên để máy không thì không tính. Nghe lúc khóa màn hình vẫn tính. Trang chủ hiện hôm nay và cả tuần.
  Chỉ nằm trên máy này (localStorage, 14 ngày), không có trong file sao lưu.
  Trong Cài đặt có thể đặt mục tiêu 15, 30 hoặc 45 phút mỗi ngày (`settings.goal`, mặc định không đặt), trang chủ hiện thanh tiến độ.
  Thứ Hai thì trang chủ có thêm một dòng tổng kết tuần trước.
- **Ghép câu mới:** lấy khung của câu đã học, thay một từ mới, người học tự nói rồi tự đánh giá. Khung khác câu gốc thì cho nghe một câu mẫu cùng khung. Khung nằm ở
  `content/patterns.json`, câu được ghép trong mã nên cũng luôn dùng giọng máy.
- Ghép câu nhớ từng câu đã nói (`settings.said`: `tron` hoặc `vap`). Mỗi lượt có tối đa nửa số câu là câu còn vấp, phần còn lại ưu tiên câu chưa thử. Trang Luyện tập báo số câu chưa thử.
- **Nghe kỹ từng từ:** `/nghe-ky`, dùng lại các khung của Ghép câu. App đọc một câu, ba đáp án cùng khung và chỉ khác một từ, chọn trong các từ gần âm nhất
  (`closeListening.ts`). Các trò nghe khác hỏi nghĩa cả câu nên bắt được một từ là đoán ra, trò này thì không. Mở khi đã học được ba khung.
- **Tự giới thiệu:** `/gioi-thieu`, người học chọn họ, quê, nghề, lý do học… và app ghép thành một bài nói (`content/about.json`, `aboutMe.ts`). Câu nào không chọn thì bỏ khỏi bài. Tập từng câu rồi nói liền cả bài khi chỉ nhìn ý tiếng Việt. Lúc nói liền, người học có thể ghi cả bài (tối đa 90 giây, không tự dừng); app giữ bản đầu tiên và bản mới nhất trong kho giọng, mã `tu-gioi-thieu`, nghe lại ở Album. Lựa chọn lưu ở `settings.about`. Câu ghép trong mã nên luôn dùng giọng máy.
- **Nghe lén:** 24 đoạn hội thoại ngắn và 21 tin nhắn thoại, loa thông báo, 8 đoạn nhật ký của Minh dài 5 tới 7 câu, có vài từ lạ cho nghe trước (`words`), tất cả ở `content/messages.json`, không hiện chữ. Nghe cả đoạn, trả lời 2 hoặc 3 câu hỏi, rồi mới xem lời thoại. Trả lời xong mỗi câu hỏi, app chỉ ra câu có đáp án (`line`) để nghe lại.
  Nội dung nằm ở `content/overheard.json`, mỗi bài một đoạn, mở khi học hết câu của bài đó.
  Danh sách lọc được theo loại, đoạn đã nghe gập lại ở cuối. Xem lời thoại xong thì "Đoạn tiếp" mở thẳng đoạn chưa nghe kế tiếp cùng loại.
  Xem lời thoại xong thì có thể **Nói đuổi**: app đọc một câu, chừa một khoảng lặng dài hơn câu đó để người học nói lại, rồi tự sang câu sau. Không ghi âm, không chấm điểm.
- **Câu hay quên:** câu từng nhớ rồi quên khi ôn được đưa lên đầu Sổ câu và nghe liên tục riêng được.
- **Số, giá, ngày giờ:** số sinh ngẫu nhiên trong `src/core/practice/numbers.ts`, nên phần này luôn dùng giọng máy.
  Có hai cách học: **Nghe** (nghe rồi gõ hoặc chọn) và **Nói** (nhìn số, tự nói, xem câu mẫu, tự đánh giá). Phần Nói dùng chung
  `SayRound.tsx` với Ghép câu mới: câu chưa trơn gặp lại một lần ở cuối lượt.
  "Nghe giá khó hơn" là giá ba chữ số, tránh những số mà cách đọc 一 không thống nhất.
  "Nghe thứ, ngày" có đáp án nhiễu là ngày đảo với tháng và thứ lệch một ngày (星期三 là thứ Tư). "Nghe số điện thoại" đọc bốn số cuối,
  số 1 là yāo, và không để hai thanh 3 đứng liền vì cách biến điệu khi đọc từng số không thống nhất.
- **Nghe liên tục:** giữ màn hình sáng khi đang phát. Câu nhớ yếu đọc trước, xáo trong từng nhóm 20 câu (`weakFirst`). "Nghe hiểu" đọc tiếng Trung rồi mới tới nghĩa; "Tập nói" đọc nghĩa, chừa thời gian
  cho người học nói, rồi mới đọc câu mẫu; "Hội thoại" đọc liền hội thoại của các tập đã xong và các đoạn Nghe lén đã nghe (`finishedTalks.ts`): tập mới nhất trước, còn lại xáo thứ tự. Nghĩa đọc bằng giọng vi-VN của máy, không có giọng đó thì chỉ hiện chữ.
  Có nút "Nghe lại câu này" khi đang phát. Quá 30 phút không chạm máy thì tự dừng, để máy không đọc cả đêm.
- **Thử thách 60 giây**, **Thanh và âm khó**. Cả hai cũng nằm trong vòng xoay trò chơi hằng ngày.

## Giữ thói quen mỗi ngày

- App web đã đóng thì không tự báo được, và iPhone không phải lúc nào cũng nhận file lịch. Vì vậy Cài đặt chỉ cách đặt báo thức của máy để nhắc học, chỉ hiện trên điện thoại.
- Thẻ "Hôm nay" có tối đa ba việc: học một chặng, ôn thẻ, chơi một trò (app chọn sẵn, đổi theo ngày). Hết truyện thì việc đầu thành "Đóng vai lại" một tập cũ, mỗi ngày một tập khác.
  Chỉ hiện việc làm được. Đủ việc rồi thì gợi ý chặng kế tiếp và hai trò khác cho người còn thời gian.
  Ôn xong một lượt mà còn hơn 40 thẻ tới hạn thì hôm đó cần thêm một lượt nữa, không bao giờ quá hai. Mô phỏng 105 ngày:
  chỉ một lượt mỗi ngày thì dồn tới 164 thẻ, theo cách này thì nhiều nhất 93.
  Khi quá 60 thẻ tới hạn thì việc ôn đứng đầu và app nói rõ đang dồn bao nhiêu thẻ.
- App ưu tiên điện thoại. Nút hoặc cử chỉ back của máy: đang giữa chặng hay hội thoại thì hỏi trước khi thoát, đang trong
  một lượt nghe thì về danh sách, còn lại thì về trang trước. Đóng bài là lùi lại chứ không mở trang mới
  (`src/ui/navigation.tsx`), nên back không mở lại bài vừa đóng, và trang trước giữ nguyên chỗ đang cuộn.
- Vuốt back giữa một lượt chơi hay lượt ôn cũng hỏi trước, vì rất dễ chạm nhầm. Nút Đóng thì thoát luôn.
- Chạm đúp chỉ tính một lần ở nút chân màn luyện tập, nút đáp án, nút ghi âm và nút bắt đầu trò (`src/ui/doubleTap.ts`), để lần hai không làm lộ đáp án hay tính sai câu sau. Bàn phím số không chặn, vì có số như 88.
- Màn hình thấp (dưới 640px, ví dụ máy nhỏ còn thanh địa chỉ) dùng bản thu gọn, biến thể `short:` trong `src/index.css`.
  Mốc cần giữ: ở 360x560, câu hỏi và mọi đáp án nằm gọn trong một màn hình.
- Chữ phóng to tới 150% trên máy rộng, 130% trên máy 320px thì không được tràn ngang.
- Lần học đầu tiên và trong Cài đặt có mục "Không nghe thấy gì?", chỉ cách bật tiếng theo loại máy.
- Thiếu giọng Trung hoặc bị chặn micro: chỉ hiện cách sửa của loại máy đang dùng; trong bài thì thu gọn một dòng.
- Mở từ link trong Zalo, Facebook, TikTok thì trang chủ nhắc chuyển sang trình duyệt.
- Trả lời thì máy rung nhẹ (Android), tắt riêng được trong Cài đặt. iPhone không cho trang web rung.
- Chuyển app hoặc có cuộc gọi: thôi ghi âm và tắt micro; giọng đọc bị ngắt thì đọc tiếp hoặc về trạng thái dừng.
- Nghỉ từ 5 ngày trở lên mà có thẻ tới hạn thì trang chủ mời ôn trước. Mốc "ngày liền" kế tiếp đếm từ chuỗi hiện tại,
  mốc đã đạt thì giữ mãi.
- Từ ngày học thứ hai, trang chủ mời thêm app vào màn hình chính (chỉ trên điện thoại, hoặc khi trình duyệt cho cài bằng nút).
  Cách cài luôn có trong Cài đặt.
- iPhone: app ở màn hình chính có kho dữ liệu riêng, không thấy tiến độ học trong Safari
  ([WebKit 181849](https://bugs.webkit.org/show_bug.cgi?id=181849)). Vì vậy iPhone được mời cài ngay từ đầu. Đã có
  tiến độ thì hướng dẫn xuất file trước, app mới cài còn trống thì nhắc nhập file.
- iPhone xuất file sao lưu bằng bảng chia sẻ, vì app trên màn hình chính không tải file xuống như thường được.
- Cứ 7 ngày học chưa sao lưu thì trang chủ nhắc xuất file, bấm "Để sau" thì 3 ngày học nữa nhắc lại.
- **Giữ giọng của bạn:** cuối mỗi tập, người học ghi câu dài nhất của mình trong hội thoại. App giữ bản đầu tiên và bản mới nhất,
  nghe lại trong Album để thấy mình tiến bộ. Ghi lại trong cùng ngày học đầu tiên thì thay bản đầu, để không giữ mãi một lần nói vấp. Bản ghi chỉ nằm trên máy (kho riêng `nghe-noi-giong`, `voiceDiary.ts`), không gửi đi đâu,
  không nằm trong file sao lưu, và xóa hết được trong Album.
- Máy còn trống thì trang chủ có đường dẫn "Đã học trên máy khác? Nhập tiến độ". Máy trống nhập là xong, máy đang có tiến độ thì phải xác nhận.
- App đã cài và tab trình duyệt trên Android dùng chung kho. Quay lại app thì đọc lại kho (`useFreshData.ts`) để bản mở từ trước
  không ghi đè tiến độ của bản kia. Còn thứ chưa ghi được thì không đọc lại, vì sẽ mất phần chỉ còn trong bộ nhớ.
- Danh sách tập gập theo từng phần, chỉ mở sẵn phần đang học. Đủ rồi thì app bảo nghỉ.
  Việc đã xong lưu ở `settings.today`, sang ngày mới thì tính lại, kể cả khi app vẫn mở từ hôm trước.
- Album: mỗi tập xong là một tấm bưu thiếp có màu. Cột mốc tính thẳng từ tiến độ, không lưu riêng.
  Vừa đạt mốc thì app báo ngay ở đầu màn hình.

## Lộ trình 24 bài
Nền tảng: Chào hỏi; Cảm ơn, xin lỗi; Số đếm, giờ giấc, giá tiền.
Du lịch: Gọi món; Mua sắm, trả giá; Hỏi đường, taxi.
Cầu nối: Giới thiệu công việc, hẹn giờ. Công việc: Báo tiến độ, hỏi lại cho rõ.
Đời sống: Khách sạn; Đau ốm, mua thuốc; Sở thích, kết bạn; Sân bay, chia tay.
Ở lại Thượng Hải: Gọi điện thoại; Thuê nhà; Đặt đồ, nhận hàng; Đến nhà bạn chơi.
Đi Hàng Châu: Tàu cao tốc; Xem hàng ở xưởng; Chốt đơn hàng; Kể chuyện đã qua.
Sống như người ở đây: Trả tiền bằng điện thoại; Đổi hàng, trả hàng; Đi cắt tóc; Ở ngân hàng.

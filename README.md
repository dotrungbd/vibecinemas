# Vibe Cinemas

Website đặt vé xem phim xây dựng bằng React, Vite và Node.js. Ứng dụng có trang chủ, danh sách phim, luồng yêu cầu đặt chỗ, đăng nhập/đăng ký và trang quản trị.

## Frontend và backend

Frontend và backend được chạy cùng nhau bằng `npm run dev`:

```text
src/                  Frontend React và giao diện
	App.jsx             Trang chủ, điều hướng và luồng đặt vé
	AuthDialog.jsx      Đăng nhập và đăng ký
	AdminDashboard.jsx  Giao diện quản trị
	api.js              Gửi request đến backend
	data.js             Dữ liệu khởi tạo cho demo
	dateTime.js         Tiện ích ngày giờ theo múi giờ Hà Nội
	styles.css          Giao diện và responsive
server/
	index.js            API, xác thực và quyền admin
	httpApp.js          Lớp HTTP dùng chung cho Node.js và Workers
	local.js            Khởi chạy API cục bộ
	data/store.json     Dữ liệu JSON được tạo khi chạy lần đầu
vite.config.js        Dev server và proxy /api đến API cục bộ
```

Frontend gửi request tới các endpoint `/api`. Vite chuyển tiếp request đến API cục bộ theo `API_PORT`; Cloudflare Worker phục vụ cùng các endpoint trên production. Backend cung cấp catalog phim/rạp/ưu đãi, đăng ký/đăng nhập bằng session cookie và API quản trị cần quyền admin.

## Triển khai Cloudflare

API ứng dụng chạy trên Cloudflare Worker với D1 và KV; Durable Object điều phối request API. Pages Function chuyển tiếp `/api/*` đến Worker tại `vibecinemas.dotrungbd.workers.dev`. D1 lưu dữ liệu ứng dụng; KV lưu poster ảnh. Tài khoản hiện chưa bật R2, nên KV được dùng cho poster (giới hạn upload hiện tại là 5 MB). Cấu hình Worker nằm trong `wrangler.worker.jsonc`; cấu hình Pages Direct Upload nằm trong `wrangler.jsonc`.

Pages Git-connected tại `vibecinemas-git.pages.dev` kết nối repo riêng tư [dotrungbd/vibecinemas](https://github.com/dotrungbd/vibecinemas), tự build nhánh `main` bằng `npm run build` và publish thư mục `dist`. Backend Worker và Git-connected Pages ở Cloudflare account Dotrungbd; Worker dùng D1/KV mới và dữ liệu cũ chưa được chuyển. Project Direct Upload cũ `vibecinemas.pages.dev` vẫn được giữ lại trong account cũ; lệnh `npm run deploy:pages` chỉ cập nhật project Direct Upload đó, không cập nhật project Git-connected. `PAYMENT_PUBLIC_URL` trong `wrangler.worker.jsonc` trỏ về `https://vibecinemas-git.pages.dev`.

```powershell
wrangler d1 migrations apply vibecinemas-db --remote
npm run deploy:cloudflare
# Chỉ cập nhật Pages Direct Upload cũ:
npm run deploy:pages
```

Sau khi deploy Worker, thêm các giá trị bí mật `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `GEMINI_API_KEY`, `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` trong Cloudflare Dashboard → Workers & Pages → Settings → Variables and Secrets. `PAYMENT_PUBLIC_URL` được cấu hình trong `wrangler.worker.jsonc`; cập nhật biến này nếu dùng domain riêng. Không đưa các giá trị bí mật vào mã nguồn hoặc chat.

Cloudflare sẽ khởi tạo một kho dữ liệu mới từ catalog mẫu. Dữ liệu trong `server/data/store.json` và ảnh poster cục bộ không tự được tải lên; file này có thể chứa dữ liệu tài khoản/đơn hàng và cần được xử lý riêng trước khi chuyển. Sau khi cấu hình secrets, đăng ký admin theo `ADMIN_EMAIL`/`ADMIN_PASSWORD` đã đặt.

Để chuyển lịch sử của một tài khoản local lên Pages, trước tiên đăng ký tài khoản trên website bằng cùng email, rồi deploy Worker mới bằng `npm run deploy:cloudflare`. Chạy `npm run migrate:local-bookings` trong terminal tương tác của VS Code và làm theo hướng dẫn; cần đăng nhập bằng tài khoản Admin của website. Lệnh chỉ chuyển các đơn thuộc tài khoản local đã chọn, không chuyển mật khẩu hoặc tài khoản local. Chi tiết đơn (có thể gồm tên, liên hệ, ghế và mã vé) được gửi qua HTTPS; mã QR và trạng thái vé được giữ nguyên. Đơn đang hoạt động tiếp tục giữ ghế. Có thể chạy lại an toàn; đơn đã nhập sẽ được bỏ qua.

Khách cần đăng nhập để gửi yêu cầu đặt chỗ. Backend giữ ghế 15 phút. Thanh toán thẻ nội địa và quốc tế chuyển khách sang trang thanh toán bảo mật VNPay production; ứng dụng không thu thập hoặc lưu thông tin thẻ. Cần cấu hình merchant VNPay production cùng `PAYMENT_PUBLIC_URL`, `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` trong `.env`. VietQR, ShopeePay, MoMo và ZaloPay dùng QR tĩnh; khách xác nhận đã thanh toán để gửi yêu cầu Admin đối soát. Đơn dùng voucher giảm 100% được xác nhận ngay. Đơn đã xác nhận vẫn không thay thế vé vào rạp.

QR vé được cấp sau khi đơn xác nhận sẽ mở trang biên nhận gồm phim, rạp, suất chiếu, ghế, chi tiết giá và trạng thái vé. QR thanh toán tĩnh không thay đổi; trang biên nhận không hiển thị thông tin liên hệ của khách.

Một số endpoint chính:

- `GET /api/health`: kiểm tra API hoạt động
- `GET /api/catalog`: lấy phim, rạp, ưu đãi và thiết lập trang web
- `GET /api/bookings/availability`: lấy các suất nội bộ và số ghế còn theo rạp/ngày
- `GET /api/bookings/seats`: lấy danh sách ghế đã đặt cho một suất chiếu
- `POST /api/bookings`: kiểm tra suất/ghế và tạo yêu cầu giữ chỗ hoặc chuyển sang trang VNPay
- `GET /api/bookings/mine`: xem lịch sử đặt vé của tài khoản đang đăng nhập; QR chỉ hiển thị với vé đã được xác nhận
- `GET /api/tickets/:code`: xem biên nhận công khai qua mã bí mật trong QR vé
- `POST /api/admin/tickets/verify`, `POST /api/admin/tickets/check-in`: kiểm tra và xác nhận vé tại rạp (chỉ Admin)
- `GET /api/admin/bookings`: xem yêu cầu đặt chỗ (chỉ Admin)
- `PATCH /api/admin/bookings/:id`: Admin xác nhận thủ công hoặc hủy yêu cầu
- `POST /api/admin/migrate-local-booking`: Admin nhập một đơn lịch sử local vào tài khoản đã đăng ký
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`: xác thực tài khoản
- `/api/admin/*`: API quản trị, yêu cầu tài khoản admin

Máy quét vé trong Admin dùng camera của trình duyệt qua `html5-qrcode`; cần cấp quyền camera và mở trang bằng HTTPS hoặc `localhost`. Truy cập bằng địa chỉ IP nội bộ qua HTTP có thể bị trình duyệt chặn camera. Sau khi xác minh vé, Admin có thể xem thông tin khách/phim/ghế/bắp nước, check-in và in biên nhận.

Trong Admin → Phim, quản trị viên có thể tải poster PNG, JPG hoặc WebP tối đa 5 MB từ thiết bị; ảnh được lưu trong `server/data/poster-images` (hoặc thư mục `VIBE_DATA_DIR`) và dùng cho phim sau khi lưu thay đổi.

Chat tư vấn ở góc dưới website gọi Gemini 3.5 Flash-Lite qua Interactions API tại `POST /api/chatbot` (đổi model bằng `GEMINI_MODEL`). Bot hỗ trợ các câu hỏi CSKH về phim, đặt vé, thanh toán, QR, ưu đãi, tài khoản và cách dùng website; khách cũng có thể hỏi kiến thức chung hoặc các chủ đề ngoài lề mà không bị ép quay lại chủ đề rạp. Nội dung lịch chiếu chỉ được gửi khi khách hỏi về suất chiếu, giúp giảm dữ liệu đầu vào. Backend đưa dữ liệu từ `store.json`, giá vé cấu hình trong ứng dụng và một phần hướng dẫn hỗ trợ vào prompt; `store=false` để không lưu Interaction phía Google. Dữ liệu phòng chiếu chưa được lưu nên chatbot sẽ không tự suy đoán. Lịch chiếu có thể là dữ liệu mô phỏng và cần được rạp xác nhận. Gói miễn phí của Gemini có giới hạn tốc độ/quota và không đảm bảo khả dụng liên tục. Khóa Gemini chỉ được đặt trong `.env` phía máy chủ, không đưa vào frontend hoặc Git.

## Yêu cầu

- Node.js 18 trở lên
- npm

## Cài đặt và chạy

```bash
npm install
```

Tạo file `.env` từ `.env.example`:

```bash
cp .env.example .env
```

Trên Windows PowerShell, dùng:

```powershell
Copy-Item .env.example .env
```

Để bật chatbot Gemini, mở `.env` trong thư mục dự án và đặt khóa mới do Google cấp vào `GEMINI_API_KEY`:

```powershell
notepad .env
```

Không cần cài thêm thư viện Gemini: backend dùng `fetch` có sẵn trong Node.js 18+. Nếu `.env` đã tồn tại, không chạy lại lệnh sao chép phía trên vì có thể ghi đè cấu hình hiện có.

Khởi chạy API và trang web trong chế độ phát triển:

```bash
npm run dev
```

Mở [http://localhost:4173](http://localhost:4173). Nếu cổng này đang được sử dụng, Vite sẽ tự chọn cổng kế tiếp và in địa chỉ trong terminal.

## Tài khoản quản trị

Đặt `ADMIN_EMAIL`, `ADMIN_PASSWORD` (ít nhất 12 ký tự) và `SESSION_SECRET` (ít nhất 32 ký tự ngẫu nhiên) trong `.env` của môi trường riêng. Không đưa các giá trị này vào chat, mã nguồn hoặc Git. Server production từ chối khởi động nếu thiếu cấu hình.

## Lệnh hữu ích

```bash
npm run dev      # Chạy API và frontend
npm run build    # Tạo bản build production trong dist/
npm run preview  # Xem trước bản build
```

## Dữ liệu demo

API lưu dữ liệu trong `server/data/store.json` và tạo file này khi khởi chạy lần đầu. Đây là lưu trữ cục bộ đơn giản, không phù hợp triển khai bán vé production hoặc xử lý dữ liệu khách hàng thật nếu chưa chuyển sang cơ sở dữ liệu có giao dịch/khóa ghế, cấu hình sao lưu và bảo mật vận hành phù hợp.

Danh sách phim đang chiếu là ảnh chụp dữ liệu công khai từ [Beta Cinemas](https://www.betacinemas.vn/home.htm), cập nhật ngày 15/11/2026. Phim sắp chiếu từ [Lotte Cinema](https://www.lottecinemavn.com/LCHS/Contents/Movie/Movie-List.aspx?type=comingsoon) được chụp ngày 18/11/2026; chỉ nhập tên, ngày dự kiến và thể loại, không sao chép poster hoặc nội dung giới thiệu. Phim Lotte dùng minh họa vector nguyên bản do dự án tạo theo thể loại, không phải poster chính thức; có thể tạo lại bằng `npm run generate:lotte-illustrations`. Danh mục là dữ liệu tĩnh, không tự đồng bộ khi trang nguồn thay đổi. Backend tự tạo 3–5 suất ngẫu nhiên cho mỗi phim đang chiếu/rạp/ngày trong cửa sổ 7 ngày và lưu lại để khách/Admin thấy cùng một lịch; lịch mới được bổ sung khi cửa sổ ngày dịch chuyển. Các suất này là dữ liệu nội bộ mô phỏng, chưa được rạp xác nhận và được gắn nhãn trên website. Admin có thể chỉnh lịch trong mục Phim theo từng dòng `YYYY-MM-DD|mã rạp chi nhánh|HH:mm, HH:mm`. Sơ đồ có 48 ghế, đánh số liên tục theo hàng (A1–A8, B9–B16, …, F41–F48); dữ liệu đặt ghế cũ được quy đổi tương thích. Bảng giá hiện tại cần khớp với thực tế vận hành trước khi nhận khách. QR VietQR, ShopeePay và MoMo là ảnh tĩnh, chỉ xuất hiện sau khi gửi yêu cầu giữ chỗ và không tự điền số tiền/mã đơn. Mọi đơn vẫn cần Admin đối soát/xác nhận thủ công, không phải vé đã phát hành.

Giá vé các tỉnh ngoài Thái Nguyên là mức tham khảo do Vibe tự ước tính từ bảng gốc: Hà Nội và TP. Hồ Chí Minh cộng 10.000đ; Đồng Nai, Khánh Hòa, Thanh Hóa và Bắc Ninh cộng 5.000đ; các tỉnh còn lại giữ mức gốc. Đây không phải giá Beta công bố và chưa được dùng để tính tổng tiền đặt vé.

## Cấu hình môi trường

Các biến cấu hình được đọc từ `.env`:

- `ADMIN_EMAIL`: email tài khoản quản trị mặc định
- `ADMIN_PASSWORD`: mật khẩu quản trị mặc định
- `SESSION_SECRET`: khóa ký session, cần đặt chuỗi ngẫu nhiên đủ mạnh
- `API_PORT`: cổng chạy API
- `GEMINI_API_KEY`: khóa API Gemini, giữ bí mật trong `.env` của máy chủ
- `GEMINI_MODEL`: model Gemini (mặc định `gemini-3.5-flash-lite`, có gói miễn phí)

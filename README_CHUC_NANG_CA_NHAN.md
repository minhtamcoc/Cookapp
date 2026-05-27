# CookApp - Chức năng công thức, dinh dưỡng và mua sắm

Tài liệu này mô tả phần chức năng cá nhân gồm: điều chỉnh nguyên liệu theo số
khẩu phần ăn, hiển thị thông tin dinh dưỡng, lập danh sách mua sắm và tích hợp
mua sắm từ sản phẩm đến đặt hàng/thanh toán.

## 1. Danh sách chức năng thực hiện

| Chức năng | Kết quả cung cấp cho người dùng |
| --- | --- |
| Điều chỉnh nguyên liệu theo số khẩu phần ăn | Người dùng tăng hoặc giảm số người ăn; định lượng nguyên liệu được tính lại theo đúng tỷ lệ của công thức gốc. |
| Hiển thị thông tin dinh dưỡng | Các chỉ số calories, protein, chất béo, carbohydrate, chất xơ, đường và natri được hiển thị và thay đổi đồng bộ với khẩu phần. |
| Lập danh sách mua sắm | Nguyên liệu được chọn từ công thức hoặc giỏ hàng được lưu thành danh sách cá nhân, cho phép tăng giảm, đánh dấu đã mua và xóa mục. |
| Tích hợp mua sắm | Nguyên liệu được đối chiếu với sản phẩm cửa hàng, đưa vào giỏ, tạo đơn hàng và hỗ trợ COD hoặc thanh toán VNPay sandbox. |

## 2. Kiến trúc chi tiết của phần chức năng

Phần Android được xây dựng theo luồng giao diện - kho dữ liệu - API. Tại tầng
giao diện, `RecipeDetailActivity` hiển thị món ăn, nhận thay đổi khẩu phần,
trình bày dinh dưỡng và đưa nguyên liệu được chọn sang giỏ. `ShoppingListActivity`
quản lý danh sách đi chợ của tài khoản. `ShopActivity`, `CartActivity`,
`CheckoutActivity` và `VnpayPaymentActivity` tạo thành chuỗi mua sắm từ tìm sản
phẩm, quản lý giỏ, lập đơn cho đến thanh toán.

Tầng kết nối Android sử dụng `ApiService` để khai báo REST endpoint và
`RetrofitClient` để gọi backend. Riêng danh sách mua sắm được bọc qua
`ShoppingRepository`, giúp giao diện nhận trạng thái tải dữ liệu, thành công
hoặc lỗi. `CartManager` là nơi giữ giỏ trong `SharedPreferences` và đồng bộ các
sản phẩm hiện có sang danh sách mua sắm trên máy chủ. Khi không lấy được danh
sách từ API, `ShoppingListActivity` còn đọc dữ liệu Room cục bộ để người dùng
vẫn xem được danh sách gần nhất.

Backend là ứng dụng Node.js/Express. `routes/recipes.js` cung cấp nguyên liệu và
dinh dưỡng của công thức; `routes/stores.js` đối chiếu nguyên liệu với mặt hàng
đang bán; `routes/user.js` lưu danh sách mua sắm và đơn hàng theo người dùng;
`routes/vnpay.js` ký yêu cầu, nhận kết quả trả về và cập nhật trạng thái thanh
toán. Sequelize ánh xạ dữ liệu xuống SQLite thông qua các model và quan hệ trong
`models/index.js`.

## 3. Quan hệ dữ liệu phục vụ bốn chức năng

Trong module công thức và mua sắm của CookApp, dữ liệu không tồn tại rời rạc mà
được liên kết để hình thành một luồng nghiệp vụ thống nhất. Bảng `recipes` liên
kết nhiều - nhiều với bảng `ingredients` thông qua bảng trung gian
`recipe_ingredients`. Bảng trung gian này không chỉ xác định món ăn gồm những
nguyên liệu nào mà còn lưu `quantity` và `unit` của công thức gốc. Nhờ đó, khi
người dùng thay đổi số khẩu phần, ứng dụng có đủ dữ liệu nền để nhân định lượng
theo tỷ lệ mới mà không làm sai cấu trúc món ăn.

Mỗi bản ghi trong `recipes` được liên kết một - một với `nutrition_facts` qua
`recipe_id`. Bảng dinh dưỡng lưu bộ giá trị gốc như calories, protein, fat,
carbs, fiber, sugar và sodium. Trên giao diện, bộ thông số này được nhân cùng tỷ
lệ với nguyên liệu, bảo đảm phần dinh dưỡng hiển thị luôn tương ứng với số người
ăn đã chọn.

Đối với nghiệp vụ lập danh sách mua sắm, mỗi người dùng trong `Users` sở hữu một
`shopping_lists` thông qua `user_id`, và một danh sách lại chứa nhiều
`shopping_list_items` thông qua `shopping_list_id`. Mỗi dòng chi tiết lưu tên
nguyên liệu, số lượng, đơn vị, giá tham khảo và trạng thái đã mua. Quan hệ này
giúp dữ liệu mua sắm được tách riêng cho từng tài khoản, đồng thời cho phép
người dùng cập nhật từng mục trong danh sách.

Ở bước tích hợp mua hàng, `store_products` cung cấp sản phẩm thực tế theo
`ingredient_name` và `store_name`, kèm đơn vị bán, giá, tình trạng còn hàng và
thông tin hiển thị. Nguyên liệu từ công thức vì vậy có thể được ghép với mặt
hàng phù hợp trước khi đưa vào giỏ. Sau khi người dùng xác nhận mua, bảng
`orders` được liên kết một - nhiều với `Users` qua `user_id` để lưu địa chỉ giao
hàng, tổng tiền, phương thức và trạng thái thanh toán. Toàn bộ chuỗi liên kết
này biến dữ liệu công thức ban đầu thành một quy trình hoàn chỉnh: chọn món,
điều chỉnh lượng ăn, kiểm tra dinh dưỡng, lập danh sách, chọn sản phẩm và tạo
đơn hàng.

## 4. Code đáp ứng từng chức năng

### 4.1. Điều chỉnh nguyên liệu theo số khẩu phần ăn

| Thành phần | Code hoặc dữ liệu sử dụng | Giải thích |
| --- | --- | --- |
| Lớp giao diện Android | `RecipeDetailActivity` | Nhận thao tác tăng/giảm khẩu phần và render lại nội dung công thức. |
| Hàm chính | `renderScaledIngredients()` | Tính tỷ lệ `khẩu phần mới / khẩu phần gốc`, sau đó nhân vào số lượng từng nguyên liệu trước khi hiển thị. |
| API Android | `ApiService.getRecipeIngredients(recipeId)` | Gọi dữ liệu nguyên liệu gốc và đơn vị đo theo mã công thức. |
| API backend | `GET /api/recipes/:id/ingredients` trong `routes/recipes.js` | Truy vấn nguyên liệu gắn với món ăn và trả cả thông tin `quantity`, `unit` của bảng liên kết. |
| Bảng CSDL | `recipes`, `ingredients`, `recipe_ingredients` | `recipe_ingredients` là bảng trung gian lưu định lượng chuẩn dùng làm cơ sở cho phép nhân tỷ lệ. |

Luồng thực hiện bắt đầu khi màn hình chi tiết tải công thức và nhận số khẩu
phần gốc. Khi người dùng thay đổi số người ăn, `renderScaledIngredients()` tính
tỷ lệ mới và dựng lại từng dòng nguyên liệu. Vì lượng được tính từ dữ liệu gốc
thay vì cộng trừ liên tiếp trên số đã làm tròn, kết quả hiển thị giữ được tính
nhất quán.

### 4.2. Hiển thị thông tin dinh dưỡng

| Thành phần | Code hoặc dữ liệu sử dụng | Giải thích |
| --- | --- | --- |
| Lớp giao diện Android | `RecipeDetailActivity` | Hiển thị tab dinh dưỡng cùng với chi tiết món ăn. |
| Hàm chính | `renderScaledIngredients()` và hàm tạo dòng dinh dưỡng | Sau khi tính tỷ lệ khẩu phần, hàm đồng thời tính lại calories và các dưỡng chất để hai vùng thông tin không lệch nhau. |
| API Android | `ApiService.getRecipeNutrition(recipeId)` | Lấy bộ thông số dinh dưỡng gốc của món ăn. |
| API backend | `GET /api/recipes/:id/nutrition` trong `routes/recipes.js` | Tìm một bản ghi dinh dưỡng theo `recipe_id`. |
| Bảng CSDL | `recipes`, `nutrition_facts` | Quan hệ một - một: mỗi món ăn có một bộ dinh dưỡng chuẩn để tính toán khi hiển thị. |

Dữ liệu dinh dưỡng được lấy từ backend và lưu làm giá trị chuẩn của công thức.
Khi khẩu phần thay đổi, ứng dụng sử dụng cùng một tỷ lệ đã áp dụng cho nguyên
liệu để cập nhật calories, protein, fat, carbs, fiber, sugar và sodium. Nhờ đó,
thông tin dinh dưỡng phản ánh đúng lượng món ăn người dùng dự kiến chế biến.

### 4.3. Lập danh sách mua sắm

| Thành phần | Code hoặc dữ liệu sử dụng | Giải thích |
| --- | --- | --- |
| Điểm tạo danh sách | `RecipeDetailActivity`, `CartManager.addMultipleItems()` | Người dùng chọn nguyên liệu của món và đưa các mục cần mua vào giỏ/danh sách. |
| Màn hình quản lý | `ShoppingListActivity` | Tải danh sách, đánh dấu đã mua, chỉnh số lượng, xóa mục và xử lý trạng thái mất mạng. |
| Lớp kết nối | `ShoppingRepository.getShoppingList()`, `syncShoppingList()` | Tách thao tác gọi API khỏi giao diện, trả về trạng thái để màn hình cập nhật phù hợp. |
| Bộ lưu giỏ | `CartManager.saveToDisk()` | Lưu giỏ cục bộ và gửi danh sách tương ứng lên backend khi người dùng đăng nhập. |
| API Android | `GET api/shopping-list`, `POST api/shopping-list/sync`, `POST api/shopping-list/items` | Khai báo trong `ApiService`, dùng Bearer Token để dữ liệu thuộc đúng người dùng. |
| API backend | Các route `/shopping-list` trong `routes/user.js` | Tạo danh sách nếu chưa có, ghi lại danh sách mới, gộp nguyên liệu trùng và kiểm tra quyền sở hữu. |
| Bảng CSDL | `Users`, `shopping_lists`, `shopping_list_items` | Lưu danh sách cá nhân cùng chi tiết tên nguyên liệu, số lượng, đơn vị và trạng thái đã mua. |

Khi người dùng chọn nguyên liệu, các mục được đưa vào `CartManager` và đồng bộ
lên backend. Từ màn hình danh sách mua sắm, mọi thao tác đánh dấu, tăng giảm
hoặc xóa đều tạo một trạng thái mới rồi gửi bằng `syncShoppingList()`. Backend
chỉ thao tác trên danh sách thuộc tài khoản đã xác thực; khi mất kết nối, ứng
dụng tải bản Room gần nhất để duy trì khả năng sử dụng.

### 4.4. Tích hợp mua sắm và thanh toán

| Thành phần | Code hoặc dữ liệu sử dụng | Giải thích |
| --- | --- | --- |
| Ghép nguyên liệu với sản phẩm | `RecipeDetailActivity.renderShoppingWithStore()` | Hiển thị mặt hàng mua được tương ứng từng nguyên liệu, giá và cửa hàng. |
| Màn hình cửa hàng | `ShopActivity.loadStoreProducts()`, `filterProducts()` | Lấy sản phẩm còn hàng từ backend và hỗ trợ tìm kiếm sản phẩm trên Android. |
| Giỏ và chốt đơn | `CartActivity`, `CheckoutActivity` | Tổng hợp sản phẩm, tính tổng tiền/phí giao, nhận thông tin giao hàng và tạo đơn. |
| Thanh toán | `VnpayPaymentActivity.fetchPaymentUrl()`, `handleReturnUrl()` | Mở URL thanh toán VNPay trong WebView và xử lý kết quả giao dịch. |
| API sản phẩm | `GET /api/store-products`, `POST /api/store-products/check-ingredients` | Route trong `routes/stores.js`, tìm sản phẩm theo nguyên liệu/cửa hàng và ưu tiên giá thấp. |
| API đơn hàng | `POST /api/orders`, `PATCH /api/orders/:id/cancel` | Route trong `routes/user.js`, lưu đơn COD hoặc đơn chờ thanh toán và xử lý hủy. |
| API ngoài | `POST /api/payment/vnpay/create_url`, `GET /api/payment/vnpay/return`, `GET /api/payment/vnpay/ipn` | Route trong `routes/vnpay.js`, kết nối VNPay sandbox bằng chữ ký HMAC SHA-512 và cập nhật đơn hàng. |
| Bảng CSDL | `store_products`, `orders`, `Users` | Lưu danh mục bán thực tế và trạng thái đơn hàng gắn với người đặt. |

Ở màn hình công thức, ứng dụng gửi tên các nguyên liệu đến backend để tìm sản
phẩm phù hợp trong `store_products`. Người dùng có thể thêm các sản phẩm vào
giỏ, nhập thông tin nhận hàng rồi chọn COD hoặc VNPay. Với COD, đơn được lưu ở
trạng thái chờ xác nhận. Với VNPay, backend tạo URL có chữ ký từ thông tin đơn;
WebView dẫn người dùng sang cổng thanh toán và route callback cập nhật trạng
thái thanh toán khi giao dịch hoàn tất hoặc bị hủy.

## 5. Danh sách file liên quan

| File | Vai trò trong phần chức năng |
| --- | --- |
| `app/src/main/java/com/example/cookapp/RecipeDetailActivity.java` | Điều chỉnh khẩu phần, hiển thị dinh dưỡng, chọn nguyên liệu mua sắm và ghép sản phẩm. |
| `app/src/main/java/com/example/cookapp/ShoppingListActivity.java` | Giao diện quản lý danh sách mua sắm và tải dự phòng cục bộ. |
| `app/src/main/java/com/example/cookapp/repository/ShoppingRepository.java` | Kết nối API cho danh sách mua sắm. |
| `app/src/main/java/com/example/cookapp/CartManager.java` | Lưu giỏ và đồng bộ sang danh sách mua sắm. |
| `app/src/main/java/com/example/cookapp/ShopActivity.java` | Tra cứu, lọc và thêm sản phẩm cửa hàng. |
| `app/src/main/java/com/example/cookapp/CartActivity.java` | Hiển thị giỏ, điều chỉnh số lượng và tổng tiền. |
| `app/src/main/java/com/example/cookapp/CheckoutActivity.java` | Tạo đơn hàng, chọn COD/VNPay và thông tin giao nhận. |
| `app/src/main/java/com/example/cookapp/VnpayPaymentActivity.java` | Mở cổng VNPay sandbox và xử lý callback thanh toán. |
| `app/src/main/java/com/example/cookapp/api/ApiService.java` | Khai báo endpoint Android gọi tới backend. |
| `CookAppBackend/routes/recipes.js` | API nguyên liệu và dinh dưỡng của công thức. |
| `CookAppBackend/routes/stores.js` | API tra cứu sản phẩm theo nguyên liệu/cửa hàng. |
| `CookAppBackend/routes/user.js` | API danh sách mua sắm và đơn hàng theo tài khoản. |
| `CookAppBackend/routes/vnpay.js` | Tích hợp cổng thanh toán VNPay sandbox. |
| `CookAppBackend/models/index.js` | Khai báo quan hệ CSDL cho công thức, danh sách và đơn hàng. |

## 6. API và bảng CSDL sử dụng

| API | Chức năng | Bảng chính liên quan |
| --- | --- | --- |
| `GET /api/recipes/:id/ingredients` | Trả nguyên liệu và định lượng gốc của món | `recipes`, `recipe_ingredients`, `ingredients` |
| `GET /api/recipes/:id/nutrition` | Trả bộ thông tin dinh dưỡng chuẩn | `nutrition_facts` |
| `GET /api/shopping-list` | Lấy danh sách mua sắm của tài khoản | `shopping_lists`, `shopping_list_items` |
| `POST /api/shopping-list/sync` | Đồng bộ danh sách đã chỉnh sửa | `shopping_lists`, `shopping_list_items` |
| `POST /api/store-products/check-ingredients` | Tìm mặt hàng phù hợp cho các nguyên liệu | `store_products` |
| `GET /api/store-products` | Lấy sản phẩm cửa hàng theo tìm kiếm | `store_products` |
| `POST /api/orders` | Lập đơn mua hàng | `orders`, `Users` |
| `POST /api/payment/vnpay/create_url` | Tạo yêu cầu thanh toán ngoài | `orders`, VNPay sandbox |
| `GET /api/payment/vnpay/return` | Nhận kết quả thanh toán để cập nhật đơn | `orders`, VNPay sandbox |

## 7. Hướng dẫn chạy kiểm thử

1. Tạo `CookAppBackend/.env` từ `.env.example` và điền cấu hình thử nghiệm;
   không commit tệp `.env` lên GitHub.
2. Trong thư mục `CookAppBackend`, cài gói bằng `npm install` và khởi động bằng
   `node server.js`; backend phục vụ mặc định tại cổng `3000`.
3. Trong Android Studio, mở thư mục gốc dự án và chạy trên emulator. Emulator
   truy cập backend máy phát triển qua địa chỉ `http://10.0.2.2:3000`.
4. Đăng ký hoặc đăng nhập tài khoản, mở công thức để thử đổi khẩu phần và xem
   dinh dưỡng; chọn nguyên liệu để kiểm tra danh sách mua sắm và giỏ hàng.
5. Chọn COD để thử luồng tạo đơn nội bộ. Muốn thử VNPay sandbox, cần điền
   `VNP_TMNCODE` và `VNP_HASHSECRET` hợp lệ do VNPay cung cấp trong `.env`.

## 8. Vị trí nên chụp ảnh minh chứng code

| Minh chứng | Đoạn code nên mở để chụp |
| --- | --- |
| Tính khẩu phần và dinh dưỡng | `RecipeDetailActivity.java`, hàm `renderScaledIngredients()` |
| Tạo và đồng bộ danh sách mua sắm | `ShoppingListActivity.java`, hàm `loadShoppingList()` và `syncToApi()`; hoặc `CartManager.java`, hàm `saveToDisk()` |
| Ghép sản phẩm cửa hàng | `RecipeDetailActivity.java`, hàm `renderShoppingWithStore()`; `routes/stores.js` |
| Đặt hàng và VNPay | `CheckoutActivity.java` ở đoạn gọi `createOrder()`; `VnpayPaymentActivity.java`, hàm `fetchPaymentUrl()` |
| Quan hệ bảng dữ liệu | `CookAppBackend/models/index.js` tại quan hệ `NutritionFact`, `Ingredient`, `ShoppingList`, `Order` |

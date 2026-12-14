# VocabVerse Backend SQLite (Java + SQLite)

Phiên bản Backend Java Spring Boot tối giản sử dụng **SQLite** (không cần Docker, PostgreSQL, Flyway, Redis hay RabbitMQ), phục vụ đúng **5 chức năng cốt lõi** của ứng dụng mobile **VocabVerse**:

1. **Tài khoản & Hồ sơ cá nhân** (`/api/v1/auth/**`, `/api/v1/users/**`)
2. **Bộ sưu tập từ vựng** (`/api/v1/collections/**`, `/api/v1/public/collections/**`)
3. **Quản lý Từ vựng** (`/api/v1/vocabularies/**`, `/api/v1/collections/{id}/vocabularies/**`)
4. **Tra từ điển nhanh** (`/api/v1/dictionary/search`) — tra `dictionaryapi.dev` và fallback về SQLite nếu offline
5. **Ôn tập SM-2 & Quiz trắc nghiệm** (`/api/v1/review/**`, `/api/v1/quiz/**`)

## Yêu cầu môi trường

- **JDK 21** (`java -version`)
- Không cần cài SQLite riêng (đã nhúng sẵn `sqlite-jdbc`)

## Chạy Backend

```powershell
cd VocabVerse_Backend_SQLite
.\mvnw.cmd spring-boot:run
```

Sau khi khởi động:
- API chạy tại: `http://localhost:8080/api/v1` (Android Emulator trỏ về `http://10.0.2.2:8080/api/v1`)
- Swagger UI: `http://localhost:8080/api/v1/swagger-ui.html`
- File SQLite được tự động tạo tại: `VocabVerse_Backend_SQLite/data/vocabverse.db`
- Tài khoản demo seed sẵn:
  - Email: `demo@vocabverse.local`
  - Mật khẩu: `password123`

## Chạy kiểm thử

```powershell
cd VocabVerse_Backend_SQLite
.\mvnw.cmd test
```

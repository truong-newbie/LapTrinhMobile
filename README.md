# VocabVerse Mobile (SQLite Offline Standalone)

Phiên bản **chạy độc lập 100% trên thiết bị di động bằng SQLite** (không cần khởi chạy Backend Spring Boot / PostgreSQL / Docker), giữ nguyên toàn bộ giao diện và luồng chức năng của VocabVerse.

## Tech Stack

- React Native 0.76 (New Architecture) + TypeScript 5.5
- **SQLite cục bộ**: `@op-engineering/op-sqlite` (`src/db/schema.ts`, `src/db/seed.ts`)
- React Navigation 7 (Stack + Bottom Tabs)
- Zustand + TanStack Query + React Hook Form + Zod
- AsyncStorage (session & cài đặt cục bộ)

## Tài khoản Demo & Dữ liệu mẫu có sẵn

Khi mở app lần đầu, SQLite tự động tạo bảng và seed sẵn:
- **Tài khoản demo**: `demo@vocabverse.local` / `password123` (có nút **"Điền tài khoản demo (Offline)"** ngay tại màn hình Đăng nhập).
- **2 Bộ sưu tập công khai mẫu**: *IELTS Essential Vocabulary*, *Daily English Communication* (có thể sao chép / clone về bộ cá nhân).
- **1 Bộ sưu tập cá nhân**: *Từ vựng cơ bản* (đã bật sẵn ôn tập SM-2 để test Flashcard, Quiz, Typing ngay).
- **3 Kịch bản Roleplay** & **3 Bài học Shadowing**.

## Cài đặt & Chạy

```bash
npm install
npm run android   # Chạy trên Android Emulator / Thiết bị thật
npm run verify    # Kiểm tra ESLint + TypeScript + Jest (chạy thật trên SQLite in-memory)
```
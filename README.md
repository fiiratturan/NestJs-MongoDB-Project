# restaurant-reservation-api

[![CI](https://github.com/fiiratturan/restaurant-reservation-api/actions/workflows/ci.yml/badge.svg)](https://github.com/fiiratturan/restaurant-reservation-api/actions/workflows/ci.yml)

**Restoran Rezervasyon API'si**: NestJS ve MongoDB ile yazılmış bir restoran rezervasyon sistemi için REST API. Kullanıcılar kayıt olup giriş yapar, restoranları listeler ve rezervasyon oluşturur; yöneticiler restoranları, rolleri ve kullanıcıları yönetir; restoran sahipleri kendi restoranlarıyla ilişkilendirilir.

## Özellikler

- **JWT ile kimlik doğrulama**: `/auth/login` başarılı girişte `access_token` döner. Token, kullanıcının rollerini de taşır. `AuthGuard` global olarak tüm endpoint'leri korur; yalnızca `@Public()` ile işaretli `login` ve `register` açıktır.
- **Rol tabanlı yetkilendirme**: `RolesGuard` ve `@Roles()` dekoratörü ile üç rol tanımlıdır:

  | Rol | Kod | Açıklama |
  |---|---|---|
  | `ADMIN` | 1000 | Restoran, rol, kullanıcı-rol ve tüm kayıtları yönetir |
  | `USER` | 1010 | Kayıt olan her kullanıcıya otomatik verilir; rezervasyon yapar |
  | `RESTAURANT_OWNER` | 1020 | Restoran sahibi kayıtlarını yönetir |

- **Kayıt akışı**: `/auth/register` tek istekte kullanıcıyı (`users`), giriş bilgisini (`auths`, şifre bcrypt ile hash'lenir) ve `USER` rolünü (`userroles`) oluşturur.
- **Rezervasyon**: Kullanıcı; restoran, başlangıç/bitiş tarihi ve kişi sayısı ile rezervasyon oluşturur, günceller, siler ve kendi rezervasyonlarını listeler. Kullanıcı kimliği istek gövdesinden değil, JWT'den (`@UserId()`) alınır.
- **E-posta bildirimi**: `EmailService`, Nodemailer ile rezervasyon detaylarını (tarih, kişi sayısı) içeren HTML e-posta gönderir. SMTP ayarları ortam değişkenlerinden okunur. Not: servis `ReservationController`'a enjekte edilmiş durumda ancak şu an hiçbir endpoint `sendEmail`'i çağırmıyor.
- **Swagger**: `/api` adresinde Bearer token destekli etkileşimli API dokümantasyonu.
- **Doğrulama ve hata yönetimi**: `class-validator` ile global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`), özel hata kodları/mesajları ve `CustomExceptionFilter`.
- **Generic repository**: `abstractRepository/` altında Mongoose modelleri için ortak CRUD katmanı.

## Kullanılan Teknolojiler

- Node.js, TypeScript
- NestJS 10 (`@nestjs/jwt`, `@nestjs/config`, `@nestjs/mongoose`, `@nestjs/swagger`)
- MongoDB + Mongoose
- bcrypt, class-validator, class-transformer
- Nodemailer
- Docker / Docker Compose
- Jest, ESLint, Prettier

## Endpoint'ler

Swagger arayüzü: `http://localhost:3000/api`

### Auth (`/auth`)

| Metot | Yol | Rol | Açıklama |
|---|---|---|---|
| POST | `/auth/login` | Herkese açık | E-posta/şifre ile giriş, JWT döner |
| POST | `/auth/register` | Herkese açık | Kullanıcı + giriş bilgisi + `USER` rolü oluşturur |
| PUT | `/auth/:id` | USER | Giriş bilgisini günceller |
| DELETE | `/auth/:id` | ADMIN | Giriş kaydını siler |
| GET | `/auth` | ADMIN | Tüm giriş kayıtları |
| GET | `/auth/:id` | ADMIN | Tek giriş kaydı |

### Kullanıcı (`/user`)

| Metot | Yol | Rol | Açıklama |
|---|---|---|---|
| PUT | `/user/:id` | USER | Kullanıcı bilgilerini günceller |
| DELETE | `/user/:id` | USER | Kullanıcıyı siler |
| GET | `/user` | ADMIN | Tüm kullanıcılar |
| GET | `/user/:id` | ADMIN | Tek kullanıcı |

### Restoran (`/restaurant`) — tümü ADMIN

| Metot | Yol | Açıklama |
|---|---|---|
| POST | `/restaurant` | Restoran ekler (ad, şehir, telefon, kapasite) |
| PUT | `/restaurant/:id` | Restoranı günceller |
| GET | `/restaurant` | Tüm restoranlar |
| GET | `/restaurant/:id` | Tek restoran |
| DELETE | `/restaurant/:id` | Restoranı siler |

### Rezervasyon (`/reservation`)

| Metot | Yol | Rol | Açıklama |
|---|---|---|---|
| POST | `/reservation` | USER | Rezervasyon oluşturur |
| PUT | `/reservation/:id` | USER | Rezervasyonu günceller |
| DELETE | `/reservation/:id` | USER | Rezervasyonu siler |
| GET | `/reservation/byUser/:id` | USER | Token sahibinin rezervasyonları |
| GET | `/reservation` | ADMIN | Tüm rezervasyonlar |
| GET | `/reservation/:id` | ADMIN | Tek rezervasyon |

### Restoran Sahibi (`/restaurantOwner`)

| Metot | Yol | Rol | Açıklama |
|---|---|---|---|
| POST | `/restaurantOwner` | RESTAURANT_OWNER | Kullanıcıyı bir restoranla ilişkilendirir |
| PUT | `/restaurantOwner/:id` | RESTAURANT_OWNER | Kaydı günceller |
| DELETE | `/restaurantOwner/:id` | RESTAURANT_OWNER | Kaydı siler |
| GET | `/restaurantOwner/byuser/:id` | RESTAURANT_OWNER | Token sahibinin kayıtları |
| GET | `/restaurantOwner` | ADMIN | Tüm kayıtlar |
| GET | `/restaurantOwner/:id` | ADMIN | Tek kayıt |
| GET | `/restaurantOwner/admin/byrestaurant/:id` | ADMIN | Bir restoranın sahipleri |

### Rol (`/role`) — tümü ADMIN

| Metot | Yol | Açıklama |
|---|---|---|
| POST | `/role` | Rol ekler |
| PUT | `/role/:id` | Rolü günceller |
| GET | `/role` | Tüm roller |
| GET | `/role/:id` | Tek rol |
| DELETE | `/role/:id` | Rolü siler |

### Kullanıcı Rolü (`/UserRole`) — tümü ADMIN

| Metot | Yol | Açıklama |
|---|---|---|
| POST | `/UserRole` | Kullanıcıya rol atar |
| PUT | `/UserRole/:id` | Rol atamasını günceller |
| GET | `/UserRole` | Tüm atamalar |
| GET | `/UserRole/:id` | Tek atama |
| GET | `/UserRole/userId/:id` | Bir kullanıcının rolleri |
| DELETE | `/UserRole/:id` | Atamayı siler |

> İlk yönetici: Kayıt olan herkes `USER` rolü alır. İlk `ADMIN` kullanıcısı için MongoDB'deki `userroles` koleksiyonuna `{ userId: "<kullanıcı id>", role: 1000 }` kaydını elle ekleyin; sonraki rol atamaları `/UserRole` üzerinden yapılabilir.

## Klasör Yapısı

```
src/
├── main.ts                 # Uygulama girişi, ValidationPipe, Swagger kurulumu
├── app.module.ts           # Modüller, MongoDB ve JWT bağlantısı, global guard'lar
├── config/app.config.ts    # Ortam değişkenlerinden okunan yapılandırma
├── abstractRepository/     # Mongoose için generic CRUD repository
├── auth/                   # Giriş, JWT, AuthGuard, @Public(), şifre hash'leme
├── register/               # Kayıt akışı (user + auth + rol)
├── user/                   # Kullanıcı bilgileri (ad, soyad, telefon, e-posta)
├── role/                   # Roller, Role enum, @Roles() ve RolesGuard
├── user-role/              # Kullanıcı-rol eşleştirmeleri
├── restaurant/             # Restoranlar
├── restaurant-owner/       # Restoran-sahip ilişkileri
├── reservation/            # Rezervasyonlar ve EmailService
├── token/                  # @UserId() dekoratörü, token yardımcıları
├── exceptions/             # Özel hata sınıfları, kodlar, mesajlar, filtreler
└── responses/              # Standart cevap kodları ve mesajları
test/                       # e2e test iskeleti
Dockerfile, docker-compose.yml, docker-compose.tools.yml
```

## Ortam Değişkenleri (`.env`)

`.env.example` dosyasını `.env` olarak kopyalayıp doldurun. `.env` repoya eklenmez.

| Değişken | Kullanım | Açıklama |
|---|---|---|
| `PORT` | `app.config.ts` | API portu (varsayılan `3000`) |
| `DATABASE_URI` | `app.module.ts` | MongoDB bağlantı adresi, ör. `mongodb://localhost:27017/reservation` |
| `DATABASE_PORT` | `app.config.ts` | MongoDB portu (varsayılan `27017`) |
| `SECRET` | JWT | Token imzalama anahtarı (zorunlu) |
| `EXPIRES_IN` | JWT | Token süresi, ör. `60m` (varsayılan `60m`) |
| `MAIL_HOST` | `email.service.ts` | SMTP sunucusu |
| `MAIL_PORT` | `email.service.ts` | SMTP portu (varsayılan `587`; `465` ise SSL kullanılır) |
| `MAIL_USER` | `email.service.ts` | SMTP kullanıcısı, aynı zamanda gönderen adresi |
| `MAIL_PASS` | `email.service.ts` | SMTP şifresi |

`DATABASE_HOST`, `TOKEN_TYPE`, `SCHEME`, `FORMAT`, `LISTEN_PORT`, `AUTH`, `ADMIN`, `USER`, `RESTAURANT_OWNER` anahtarları eski `.env` dosyasından korunmuştur; şu anki kod bunları okumaz (rol kodları `role.enum.ts` içinde sabittir).

## Çalıştırma

### Yerel

Gereksinimler: Node.js 20 (CI ile aynı sürüm; çok yeni sürümlerde, ör. Node 26, `jsonwebtoken` bağımlılığı `SlowBuffer` kaldırıldığı için çalışmaz) ve çalışan bir MongoDB.

```bash
npm install
cp .env.example .env      # değerleri doldurun
npm run start:dev         # izleme modunda
# veya
npm run build && npm run start:prod
```

Yalnızca MongoDB'yi Docker ile çalıştırmak için:

```bash
docker compose -f docker-compose.tools.yml up -d
```

### Docker ile

`docker-compose.yml` API'yi ve MongoDB'yi birlikte ayağa kaldırır. Konteyner içinde veritabanı adresi servis adıdır, bu yüzden `.env` içinde:

```
DATABASE_URI=mongodb://mongodb:27017/reservation
```

```bash
docker compose up --build
```

API `http://localhost:3000`, Swagger `http://localhost:3000/api` adresindedir.

### Testler ve kod kalitesi

`AuthService`, `ReservationService` ve `PasswordValidator` için Jest birim testleri vardır; repository ve servis bağımlılıkları mock'lanır, veritabanı gerekmez. Her push ve pull request'te GitHub Actions (`.github/workflows/ci.yml`) Node 20 ile lint, build ve testleri çalıştırır.

```bash
npm run test       # birim testleri
npm run test:e2e   # e2e testleri
npm run lint
npm run format
```

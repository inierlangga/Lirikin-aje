# Spotify Lyrics Overlay

Aplikasi desktop Windows yang menampilkan lirik lagu Spotify secara real-time dalam bentuk overlay transparan di atas aplikasi lain — termasuk game, browser, dan video player.

![Windows](https://img.shields.io/badge/platform-Windows-blue)
![Electron](https://img.shields.io/badge/electron-43.x-47848F)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)

## Fitur

- 🎵 **Real-time lyrics** — sinkronisasi lirik dengan Spotify
- 🪟 **Overlay transparan** — tampil di atas semua aplikasi
- 🖱️ **Click-through** — klik menembus overlay ke aplikasi di belakang
- 📍 **Draggable** — posisi overlay dapat dipindahkan
- 🖥️ **Multi-monitor** — mendukung banyak layar
- ⚙️ **Kustomisasi** — font, ukuran, warna, opacity, alignment
- 🔄 **Auto-sync** — sinkronisasi otomatis saat pause/resume/seek/ganti lagu
- 💾 **Persistent settings** — pengaturan tersimpan otomatis
- 🔒 **Aman** — OAuth PKCE, tidak menyimpan secret

## Requirements

- **Node.js** v18+ 
- **npm** v8+
- Akun **Spotify** (gratis atau Premium)
- **Spotify Desktop App** harus terbuka saat menggunakan overlay

## Setup

### 1. Clone & Install

```bash
git clone <repo-url>
cd spotify-lyrics-overlay
npm install
```

### 2. Buat Spotify Developer App

1. Buka [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Login dengan akun Spotify
3. Klik **"Create App"**
4. Isi form:
   - **App Name**: `Spotify Lyrics Overlay`
   - **App Description**: Real-time lyrics overlay
   - **Redirect URI**: `spotify-lyrics-overlay://callback`
   - **API**: centang **Web API**
5. Klik **Save**
6. Buka halaman app → **Settings**
7. Copy **Client ID**

### 3. Konfigurasi Environment

Buat file `.env` di root project:

```env
SPOTIFY_CLIENT_ID=your_client_id_here
```

> ⚠️ Hanya **Client ID** yang diperlukan. Aplikasi ini menggunakan OAuth PKCE — **tidak perlu Client Secret**.

## Menjalankan Aplikasi

### Development

```bash
npm run dev
```

### Build Only

```bash
npm run build
```

### Run Tests

```bash
npm test
```

## Cara Menggunakan

### Login Spotify

1. Jalankan aplikasi (`npm run dev`)
2. Window **Settings** akan terbuka otomatis jika belum login
3. Klik **"Login"** → browser akan terbuka ke Spotify
4. Authorize aplikasi → otomatis kembali ke app
5. Status berubah menjadi **"Connected"**

### Overlay

- Overlay otomatis menampilkan lirik saat Spotify memainkan lagu
- **Baris aktif** ditampilkan besar dan terang
- **Baris sebelum/sesudah** ditampilkan lebih kecil dan redup

### Memindahkan Overlay

1. Buka **Settings** → **Behavior** → matikan **Click-through**
2. Drag overlay ke posisi yang diinginkan
3. Aktifkan kembali **Click-through**
4. Posisi akan tersimpan otomatis

### Click-Through

- Saat aktif: klik menembus overlay ke aplikasi di belakang
- Saat nonaktif: overlay menerima input mouse (bisa di-drag)
- Toggle via **System Tray** → **Click-through**

### System Tray

Klik kanan ikon di system tray untuk:
- Show/Hide Overlay
- Toggle Click-through
- Buka Settings
- Lihat status koneksi Spotify
- Quit aplikasi

## Pengaturan

### Overlay Appearance
| Setting | Deskripsi | Default |
|:---|:---|:---|
| Font Family | Jenis font | Segoe UI |
| Font Size | Ukuran font (12-72px) | 28px |
| Font Weight | Ketebalan font | Bold (700) |
| Text Color | Warna teks | #ffffff |
| Opacity | Transparansi teks | 1.0 |
| Alignment | Perataan teks | Center |
| Text Shadow | Bayangan teks | Aktif |

### Lyrics
| Setting | Deskripsi | Default |
|:---|:---|:---|
| Show Previous | Tampilkan baris sebelumnya | Aktif |
| Show Next | Tampilkan baris selanjutnya | Aktif |
| Animation | Animasi transisi | Aktif |
| Lyrics Offset | Penyesuaian timing (ms) | 0 |

### Behavior
| Setting | Deskripsi | Default |
|:---|:---|:---|
| Always on Top | Selalu di atas | Aktif |
| Click-through | Klik menembus | Aktif |
| Auto Show | Otomatis tampil | Aktif |
| Start with Windows | Jalankan saat startup | Nonaktif |

## Build Installer

```bash
npm run dist
```

Output: `dist/Spotify-Lyrics-Overlay-Setup.exe`

## Arsitektur

```
Main Process (Node.js)
├── Spotify OAuth (PKCE)
├── Spotify API Polling (1.5s)
├── LRCLIB Lyrics Fetching
├── LRC Parser
├── Lyric Sync Engine (binary search)
├── Lyrics Cache (LRU, max 100)
├── Settings Store (electron-store)
├── System Tray
└── IPC Handlers
    ├── Overlay Window (transparent, always-on-top)
    └── Settings Window (dark theme)
```

## Sumber Lirik

Menggunakan [LRCLIB](https://lrclib.net) — API gratis tanpa API key.

- **Synced lyrics** (LRC format) — prioritas utama
- **Plain lyrics** — fallback jika tidak ada synced
- **No lyrics** — ditampilkan pesan "No lyrics available"

## Limitasi

### Spotify API
- Polling interval 1.5 detik (bukan real-time push)
- Memerlukan Spotify Desktop App aktif
- Rate limit berlaku (auto-handled)
- Akun Development Mode: terbatas untuk akun terdaftar

### LRCLIB
- Tidak semua lagu memiliki lirik
- Tidak semua lirik tersinkronisasi (beberapa hanya plain text)
- Timing mungkin sedikit berbeda dengan Spotify (gunakan Lyrics Offset)

## Troubleshooting

### Overlay tidak muncul
- Pastikan Spotify Desktop App terbuka dan memainkan lagu
- Cek status koneksi di System Tray
- Coba **Reset Position** di Settings

### Lirik tidak muncul
- Tidak semua lagu memiliki lirik di LRCLIB
- Coba lagu populer untuk testing
- Periksa koneksi internet

### Login gagal
- Pastikan Client ID benar di file `.env`
- Pastikan Redirect URI di Spotify Dashboard adalah `spotify-lyrics-overlay://callback`
- Coba restart aplikasi

### Timing tidak akurat
- Gunakan **Lyrics Offset** di Settings
- Nilai positif = lirik muncul lebih cepat
- Nilai negatif = lirik muncul lebih lambat

## Tech Stack

- **Electron** v43.x
- **TypeScript** (strict mode)
- **esbuild** (bundling)
- **electron-store** (persistent settings)
- **Vitest** (testing)
- **electron-builder** (Windows installer)
- **Spotify Web API** (OAuth PKCE)
- **LRCLIB API** (lyrics)

## License

MIT

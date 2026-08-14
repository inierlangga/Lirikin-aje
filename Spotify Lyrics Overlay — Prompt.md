# Spotify Lyrics Overlay — Prompt untuk Codex

Kamu adalah software engineer berpengalaman dalam Electron, TypeScript, Node.js, dan pengembangan aplikasi desktop Windows.

Saya ingin kamu membangun aplikasi desktop Windows bernama **Spotify Lyrics Overlay** menggunakan Electron.

Aplikasi ini berfungsi menampilkan lirik lagu Spotify secara real-time dalam bentuk overlay transparan di atas aplikasi lain, termasuk game, browser, video player, dan aplikasi fullscreen.

Jangan hanya membuat prototype atau mockup UI. Implementasikan aplikasi yang benar-benar berfungsi end-to-end.

---

## 1. Tujuan Aplikasi

Aplikasi memiliki tiga komponen utama:

```text
┌─────────────────────────────────────────────┐
│              Electron Main Process         │
│                                             │
│  Spotify OAuth                              │
│  Spotify Currently Playing                  │
│  Lyrics Fetching                            │
│  LRC Parser                                 │
│  Lyrics Synchronization                     │
│  State Management                           │
│                                             │
└──────────────────────┬──────────────────────┘
                       │ IPC
             ┌─────────┴─────────┐
             ▼                   ▼
┌─────────────────────┐ ┌─────────────────────┐
│   Overlay Window    │ │   Settings Window   │
│                     │ │                     │
│  Transparent        │ │ Spotify Login       │
│  Always on Top      │ │ Overlay Settings    │
│  Click Through      │ │ Font Settings       │
│  Current Lyrics     │ │ Behavior Settings   │
└─────────────────────┘ └─────────────────────┘
```

Main Process menjadi pusat seluruh logika aplikasi.

Overlay Window hanya bertugas menampilkan lirik.

Settings Window digunakan untuk konfigurasi aplikasi.

---

# 2. Tech Stack

Gunakan teknologi berikut:

- Electron
- TypeScript
- Node.js
- HTML
- CSS
- JavaScript/TypeScript
- `electron-store` untuk penyimpanan konfigurasi
- `electron-builder` untuk packaging Windows
- Spotify Web API
- LRCLIB API sebagai sumber lirik

Untuk UI overlay, **jangan gunakan React kecuali memang diperlukan**. HTML + CSS + TypeScript sudah cukup.

Gunakan TypeScript dengan `strict: true`.

Prioritaskan dependency seminimal mungkin.

---

# 3. Arsitektur Keamanan Electron

Gunakan arsitektur Electron yang aman.

Semua renderer window harus menggunakan:

```text
contextIsolation: true
nodeIntegration: false
```

Gunakan `preload.ts` dan `contextBridge`.

Jangan pernah mengekspos `ipcRenderer` secara langsung ke renderer.

Jangan pernah mengekspos:

- Spotify client secret
- refresh token
- Node.js API
- filesystem API
- arbitrary IPC

ke renderer.

Semua operasi privileged harus dilakukan di Main Process.

---

# 4. Struktur Project

Gunakan struktur berikut sebagai acuan:

```text
spotify-lyrics-overlay/
│
├── src/
│   ├── main/
│   │   ├── index.ts
│   │   │
│   │   ├── spotify/
│   │   │   ├── auth.ts
│   │   │   ├── client.ts
│   │   │   └── player.ts
│   │   │
│   │   ├── lyrics/
│   │   │   ├── lrclib.ts
│   │   │   └── parser.ts
│   │   │
│   │   ├── sync/
│   │   │   └── lyricSync.ts
│   │   │
│   │   ├── windows/
│   │   │   ├── overlay.ts
│   │   │   └── settings.ts
│   │   │
│   │   ├── ipc/
│   │   │   └── handlers.ts
│   │   │
│   │   ├── tray.ts
│   │   └── store.ts
│   │
│   ├── preload/
│   │   ├── overlay.ts
│   │   └── settings.ts
│   │
│   ├── overlay/
│   │   ├── index.html
│   │   ├── overlay.ts
│   │   └── overlay.css
│   │
│   └── settings/
│       ├── index.html
│       ├── settings.ts
│       └── settings.css
│
├── assets/
│   └── icons/
│
├── tests/
│   ├── parser.test.ts
│   └── lyricSync.test.ts
│
├── package.json
├── tsconfig.json
├── electron-builder.yml
├── .env.example
└── README.md
```

Kamu boleh mengubah struktur jika memiliki alasan teknis yang lebih baik, tetapi pisahkan tanggung jawab setiap module dengan jelas.

---

# 5. Main Process

Main Process adalah otak aplikasi.

Main Process bertanggung jawab terhadap:

- lifecycle aplikasi
- Spotify OAuth
- token management
- Spotify API
- polling currently playing
- lyrics fetching
- lyrics parsing
- lyrics synchronization
- cache
- persistent settings
- overlay window
- settings window
- system tray
- IPC

Jangan menaruh business logic utama di renderer.

---

# 6. Spotify OAuth

Implementasikan Spotify OAuth menggunakan Authorization Code Flow yang sesuai untuk aplikasi desktop.

Flow:

```text
User
 │
 ▼
Klik "Login with Spotify"
 │
 ▼
Spotify Authorization
 │
 ▼
Authorization Code
 │
 ▼
Main Process
 │
 ▼
Access Token + Refresh Token
 │
 ▼
Simpan secara persistent
```

Gunakan scope minimal yang diperlukan, terutama:

```text
user-read-currently-playing
user-read-playback-state
```

Jangan meminta permission yang tidak diperlukan.

Sediakan konfigurasi:

```env
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
```

Jangan hardcode credential ke source code.

Dokumentasikan konfigurasi Spotify Developer Dashboard di `README.md`.

Jika mekanisme OAuth desktop Spotify saat ini memiliki persyaratan khusus terkait redirect URI, ikuti mekanisme yang paling sesuai dengan dokumentasi Spotify terbaru.

---

# 7. Token Management

Setelah login, simpan:

```text
access_token
refresh_token
expires_at
```

Implementasikan automatic token refresh.

Jika access token expired:

```text
Access Token Expired
        │
        ▼
Refresh Token
        │
        ▼
New Access Token
        │
        ▼
Continue Polling
```

Renderer tidak boleh mengetahui refresh token.

Jika refresh token invalid, ubah status menjadi logged out dan minta user login kembali.

---

# 8. Spotify Currently Playing

Gunakan Spotify Web API untuk mendapatkan lagu yang sedang dimainkan.

Polling sekitar:

```text
1–2 detik
```

Jangan melakukan polling terlalu agresif.

Data yang perlu diambil:

```typescript
interface PlayerState {
  trackId: string | null;
  title: string | null;
  artist: string | null;
  album: string | null;
  durationMs: number;
  progressMs: number;
  isPlaying: boolean;
}
```

Deteksi:

- lagu berganti
- playback dimulai
- playback berhenti
- playback pause
- playback resume
- user seek
- Spotify tidak sedang memainkan lagu

Jika lagu tidak berubah, jangan fetch lyrics lagi.

---

# 9. Lyrics Provider

Gunakan **LRCLIB** sebagai sumber utama lirik.

Cari berdasarkan:

- judul lagu
- artis
- album
- durasi jika tersedia

Prioritaskan synchronized lyrics.

Bedakan tiga kondisi:

```text
synced lyrics
plain lyrics
no lyrics
```

Jika LRCLIB tidak menemukan synchronized lyrics tetapi tersedia plain lyrics, gunakan plain lyrics sebagai fallback.

Jika tidak ada lirik:

```text
No lyrics available
```

Jangan membuat atau mengarang lirik sendiri.

---

# 10. LRC Parser

Implementasikan parser LRC yang robust.

Contoh:

```text
[00:12.50]Hello world
[00:16.20]This is another line
[00:20.10]Another lyric
```

Ubah menjadi:

```typescript
[
  {
    time: 12500,
    text: "Hello world"
  },
  {
    time: 16200,
    text: "This is another line"
  },
  {
    time: 20100,
    text: "Another lyric"
  }
]
```

Parser harus mendukung:

- menit
- detik
- milidetik
- timestamp dengan jumlah digit berbeda
- multiple timestamps pada satu baris
- metadata LRC

Contoh metadata yang harus diabaikan:

```text
[ar:Artist]
[ti:Title]
[al:Album]
[by:Someone]
```

Hapus whitespace berlebihan.

Hapus baris kosong jika diperlukan.

Sort lyric berdasarkan timestamp.

Jangan membuat asumsi bahwa timestamp selalu menggunakan dua digit desimal.

---

# 11. Lyrics Synchronization

Buat module khusus:

```text
src/main/sync/lyricSync.ts
```

Input:

```text
progressMs
lyrics[]
```

Output:

```typescript
interface SyncedLyric {
  currentIndex: number;
  current: LyricLine | null;
  previous: LyricLine | null;
  next: LyricLine | null;
}
```

Contoh:

```text
10s First line
14s Second line
18s Third line
```

Jika:

```text
progress = 9s
```

hasil:

```text
current = null
```

Jika:

```text
progress = 10s
```

hasil:

```text
current = First line
```

Jika:

```text
progress = 15s
```

hasil:

```text
current = Second line
previous = First line
next = Third line
```

Jika:

```text
progress = 20s
```

hasil:

```text
current = Third line
```

Gunakan algoritma yang efisien. Jangan melakukan loop dari awal array setiap tick jika tidak diperlukan.

Gunakan binary search atau strategi pointer/index yang efisien.

---

# 12. Timing Synchronization

Spotify memberikan:

```text
progress_ms
```

Sedangkan LRC memberikan timestamp.

Gunakan keduanya untuk menentukan baris aktif.

Perhatikan kemungkinan perbedaan kecil antara timing Spotify dan LRC.

Jangan memberikan offset besar secara otomatis.

Jika diperlukan, buat konfigurasi:

```text
Lyrics Offset
```

sehingga user dapat menyesuaikan timing secara manual.

Contoh:

```text
+500 ms
-300 ms
```

---

# 13. Overlay Window

Overlay harus berupa window transparan.

Gunakan konfigurasi Electron seperti:

```typescript
new BrowserWindow({
  transparent: true,
  frame: false,
  alwaysOnTop: true,
  skipTaskbar: true,
  resizable: false,
  backgroundColor: "#00000000",
  webPreferences: {
    contextIsolation: true,
    nodeIntegration: false
  }
});
```

Sesuaikan konfigurasi jika diperlukan.

Overlay hanya menampilkan lirik.

Tidak boleh memiliki:

- title bar
- border window
- background solid
- taskbar icon

Default layout:

```text
Previous lyric

CURRENT LYRIC

Next lyric
```

Current lyric harus paling menonjol.

Previous dan next lyric harus lebih redup.

---

# 14. Tampilan Default Overlay

Gunakan desain minimal dan modern.

Default:

```text
Current lyric:
- putih
- opacity tinggi
- font lebih besar
- font weight lebih tebal

Previous/Next:
- putih
- opacity lebih rendah
- font sedikit lebih kecil
```

Gunakan:

- text shadow
- smooth transition
- fade
- slide ringan

Hindari:

- gradient berlebihan
- glassmorphism berat
- border yang tidak perlu
- animasi berlebihan
- elemen dekoratif yang tidak berguna

Fokus pada readability.

---

# 15. Click Through

Implementasikan click-through menggunakan:

```typescript
win.setIgnoreMouseEvents(true, {
  forward: true
});
```

Saat click-through aktif:

```text
Overlay
   ↓
Mouse click diteruskan
   ↓
Aplikasi di belakang menerima click
```

Saat click-through nonaktif:

```text
Overlay menerima mouse input
```

User dapat mengubah setting ini dari Settings dan System Tray.

---

# 16. Drag Overlay

Ketika click-through dimatikan, user harus dapat memindahkan overlay.

Gunakan:

```css
-webkit-app-region: drag;
```

Pastikan elemen yang perlu diklik menggunakan:

```css
-webkit-app-region: no-drag;
```

Posisi overlay harus tersimpan.

---

# 17. Multi-Monitor

Aplikasi harus mendukung multiple monitor.

Gunakan Electron:

```typescript
screen.getAllDisplays()
```

Simpan posisi overlay.

Saat aplikasi dimulai:

1. Baca posisi terakhir.
2. Cek apakah posisi tersebut masih berada di salah satu monitor.
3. Jika masih valid, gunakan posisi tersebut.
4. Jika monitor sudah tidak tersedia, pindahkan overlay ke primary display.

Jangan mengasumsikan hanya ada satu monitor.

---

# 18. Settings Window

Buat Settings Window dengan desain dark modern.

Bagian Spotify:

```text
Spotify
────────────────────

Status:
Connected / Not Connected

[ Login with Spotify ]

[ Logout ]
```

Bagian Overlay:

```text
Overlay
────────────────────

Position X
Position Y

Width
Height

Font
Font Size
Font Weight

Text Color
Text Opacity

Alignment

Text Shadow
```

Bagian Lyrics:

```text
Lyrics
────────────────────

[x] Show previous lyric
[x] Show next lyric
[x] Enable animation

Lyrics offset: 0 ms
```

Bagian Behavior:

```text
Behavior
────────────────────

[x] Always on top
[x] Click-through
[x] Auto show overlay
[x] Start with Windows
```

Sediakan:

```text
[ Save ]

[ Reset Position ]

[ Reset Settings ]
```

---

# 19. Persistent Settings

Gunakan `electron-store`.

Contoh:

```typescript
interface AppSettings {
  overlay: {
    x: number;
    y: number;
    width: number;
    height: number;
    fontFamily: string;
    fontSize: number;
    fontWeight: number;
    color: string;
    opacity: number;
    textShadow: boolean;
    alignment: "left" | "center" | "right";
    showPrevious: boolean;
    showNext: boolean;
    animation: boolean;
    lyricsOffsetMs: number;
  };

  behavior: {
    alwaysOnTop: boolean;
    clickThrough: boolean;
    autoShow: boolean;
    startWithWindows: boolean;
  };
}
```

Jangan menyimpan data yang tidak diperlukan.

---

# 20. IPC

Buat IPC yang typed dan terkontrol.

Contoh channel:

```text
spotify:login
spotify:logout
spotify:status
spotify:now-playing

lyrics:update

overlay:get-settings
overlay:update-settings
overlay:set-position

app:get-version
app:quit
```

Renderer hanya boleh mengakses API yang memang diperlukan.

Contoh:

```typescript
window.overlayAPI.onLyricsUpdate(callback);

window.settingsAPI.getSettings();

window.settingsAPI.updateSettings(settings);
```

Jangan expose:

```typescript
ipcRenderer
```

secara langsung.

---

# 21. State Management

Main Process menjadi sumber kebenaran untuk state aplikasi.

Pisahkan:

```text
Spotify State
Lyrics State
Overlay State
Settings State
Authentication State
```

Contoh:

```typescript
interface LyricsState {
  trackId: string | null;
  type: "synced" | "plain" | "none";
  lines: LyricLine[];
}
```

---

# 22. Lyrics Cache

Jangan request LRCLIB setiap polling.

Flow:

```text
Song changed
     │
     ▼
Check cache
     │
 ┌───┴────┐
 │        │
Hit     Miss
 │        │
 ▼        ▼
Use    Fetch LRCLIB
          │
          ▼
        Cache
```

Cache berdasarkan:

```text
trackId
```

Jika Spotify track ID tidak tersedia, gunakan kombinasi:

```text
artist + title + duration
```

---

# 23. Polling dan Sinkronisasi

Polling Spotify sekitar 1–2 detik.

Namun rendering lyric tidak harus menunggu polling Spotify berikutnya.

Setelah mendapatkan:

```text
progressMs
```

dan:

```text
timestamp lyric
```

gunakan timer lokal untuk menjaga sinkronisasi overlay.

Contohnya:

```text
Spotify API
    │
    └── progressMs = 35.000
             │
             ▼
      Local synchronization
             │
             ▼
        Overlay update
```

Tujuannya agar perubahan baris lirik tidak terasa lambat.

Ketika Spotify di-poll kembali, lakukan resynchronization terhadap `progress_ms`.

---

# 24. Playback State

Tangani:

```text
Playing
Paused
Stopped
No active device
```

Jika lagu pause:

- jangan terus menaikkan progress secara lokal
- pertahankan lyric aktif

Jika resume:

- sinkronkan kembali dengan Spotify

Jika user melakukan seek:

- segera sinkronkan ulang lyric

---

# 25. Error Handling

Aplikasi tidak boleh crash karena:

- Spotify belum login
- Spotify sedang pause
- Spotify tidak memainkan lagu
- internet terputus
- LRCLIB tidak dapat diakses
- lagu tidak mempunyai lirik
- LRC malformed
- access token expired
- refresh token invalid
- Spotify API 401
- Spotify API 403
- Spotify API 429
- monitor berubah
- overlay tertutup

Gunakan error handling yang jelas.

Untuk user-facing error, tampilkan pesan sederhana.

Untuk developer, gunakan logging.

Jangan pernah menulis access token atau refresh token ke log.

---

# 26. Spotify Rate Limit

Jangan polling Spotify terlalu agresif.

Default:

```text
1–2 detik
```

Jika mendapatkan HTTP 429:

1. Baca `Retry-After` jika tersedia.
2. Kurangi frekuensi request.
3. Tunggu sesuai instruksi Spotify.
4. Lanjutkan polling setelah periode tersebut.

Jangan membuat infinite rapid retry.

---

# 27. System Tray

Buat system tray.

Menu:

```text
Spotify Lyrics Overlay

Show Overlay
Hide Overlay

Click-through

Settings

Spotify: Connected
Spotify: Not Connected

Quit
```

Status Spotify harus diperbarui.

Closing Settings Window tidak boleh menutup aplikasi.

Closing Overlay Window juga sebaiknya hanya menyembunyikan overlay jika memungkinkan.

Aplikasi tetap berjalan di system tray.

---

# 28. Start With Windows

Tambahkan opsi:

```text
Start with Windows
```

Gunakan API Electron yang sesuai untuk Windows.

Setting harus persistent.

User harus dapat menonaktifkannya kembali.

---

# 29. Testing

Buat automated test minimal untuk:

### LRC Parser

Test:

- timestamp normal
- timestamp dengan decimal berbeda
- multiple timestamp
- metadata tag
- empty line
- malformed timestamp
- sorting timestamp

### Synchronization

Test:

```text
10s First
14s Second
18s Third
```

Expected:

```text
9s  → null
10s → First
12s → First
14s → Second
15s → Second
18s → Third
20s → Third
```

Test juga:

- empty lyrics
- satu lyric
- progress sebelum lyric pertama
- progress setelah lyric terakhir
- lyrics tidak terurut
- duplicate timestamp

Gunakan framework testing yang ringan dan sesuai dengan TypeScript.

---

# 30. Build Configuration

Gunakan `electron-builder`.

Target:

```text
Windows
```

Output:

```text
Spotify-Lyrics-Overlay-Setup.exe
```

Konfigurasi:

- appId
- productName
- icon
- installer
- uninstall support

Tambahkan scripts:

```json
{
  "scripts": {
    "dev": "...",
    "build": "...",
    "test": "...",
    "dist": "..."
  }
}
```

Pastikan command tersebut benar-benar dapat dijalankan.

---

# 31. README

Buat README.md lengkap yang menjelaskan:

1. Deskripsi aplikasi.
2. Fitur.
3. Requirements.
4. Instalasi dependency.
5. Cara membuat Spotify Developer App.
6. Cara mendapatkan Client ID.
7. Cara konfigurasi Client Secret.
8. Redirect URI.
9. Environment variables.
10. Cara menjalankan development.
11. Cara menjalankan test.
12. Cara build.
13. Cara membuat installer.
14. Cara login Spotify.
15. Cara menggunakan overlay.
16. Cara mengaktifkan click-through.
17. Cara mengatur posisi overlay.
18. Troubleshooting.
19. Limitasi LRCLIB.
20. Limitasi Spotify API.

Jangan menyimpan credential asli di README.

Buat:

```text
.env.example
```

---

# 32. Prinsip UI/UX

Desain aplikasi harus terasa seperti aplikasi desktop sungguhan, bukan halaman web yang dibungkus Electron.

Overlay:

- sangat minimal
- transparan
- fokus pada lirik
- readable
- tidak mengganggu aplikasi di belakang

Settings:

- dark theme
- clean
- sederhana
- hierarchy jelas
- spacing konsisten
- tidak terlalu banyak dekorasi

Prioritaskan usability daripada efek visual.

---

# 33. Jangan Membuat Fake Data

Jangan menggunakan:

```text
Fake Spotify song
Fake progress
Fake lyrics
Mock currently playing
```

untuk membuat aplikasi terlihat seolah-olah sudah berfungsi.

Jika Spotify belum dikonfigurasi, tampilkan status:

```text
Spotify belum dikonfigurasi.
Silakan masukkan Spotify Client ID dan Client Secret.
```

Jika LRCLIB gagal:

```text
Lirik tidak dapat dimuat.
```

Jangan mengarang lirik.

---

# 34. Tahapan Implementasi

Kerjakan secara bertahap.

## Tahap 1 — Electron Foundation

Implementasikan:

- Electron
- TypeScript
- Main Process
- Overlay Window
- Settings Window
- Preload
- IPC dasar
- System Tray

Pastikan:

```text
npm run dev
```

dapat menjalankan aplikasi.

---

## Tahap 2 — Overlay

Implementasikan:

- transparent window
- always-on-top
- position
- resize
- drag
- click-through
- persistent settings

Pastikan overlay benar-benar dapat tampil di atas aplikasi lain.

---

## Tahap 3 — Settings

Implementasikan:

- Settings UI
- font
- ukuran
- warna
- opacity
- position
- behavior
- persistent settings

---

## Tahap 4 — Spotify

Implementasikan:

- OAuth
- access token
- refresh token
- automatic refresh
- login/logout
- currently-playing
- polling
- error handling
- rate limiting

Pastikan benar-benar menggunakan Spotify API.

---

## Tahap 5 — LRCLIB

Implementasikan:

- search lyrics
- synchronized lyrics
- plain lyrics
- no lyrics
- LRC parser
- cache

---

## Tahap 6 — Synchronization

Implementasikan:

```text
Spotify progress_ms
        ↓
Lyric timestamp
        ↓
Current lyric
        ↓
Previous / Next
        ↓
Overlay
```

Pastikan timing terasa akurat.

---

## Tahap 7 — Polish

Implementasikan:

- transition
- fade
- slide
- tray status
- error states
- loading states
- empty states
- multi-monitor handling

---

## Tahap 8 — Testing

Jalankan:

```text
npm test
```

Perbaiki seluruh test yang gagal.

---

## Tahap 9 — Production Build

Jalankan:

```text
npm run build
npm run dist
```

Pastikan tidak ada error.

---

# 35. Aturan Penting Saat Coding

Sebelum melakukan perubahan, periksa repository yang sudah ada.

Jika project sudah memiliki file atau konfigurasi, jangan menghapusnya tanpa alasan.

Jangan melakukan rewrite seluruh project jika hanya sebagian yang perlu diperbaiki.

Jaga perubahan tetap modular.

Setelah membuat fitur baru:

1. Build.
2. Jalankan test.
3. Periksa error TypeScript.
4. Perbaiki error.
5. Baru lanjut ke tahap berikutnya.

Jika menemukan masalah API atau perubahan spesifikasi Spotify yang membuat implementasi awal tidak valid, gunakan pendekatan yang sesuai dengan dokumentasi Spotify saat ini.

Jangan membuat workaround yang mengorbankan keamanan.

---

# 36. Definition of Done

Aplikasi dianggap selesai apabila:

- Electron dapat dijalankan.
- Settings Window dapat dibuka.
- Overlay transparan dapat ditampilkan.
- Overlay selalu berada di atas aplikasi lain.
- Overlay dapat dipindahkan.
- Posisi dapat disimpan.
- Click-through berfungsi.
- System tray berfungsi.
- Spotify OAuth berfungsi.
- Token dapat di-refresh.
- Spotify currently-playing dapat dibaca.
- Lagu yang sedang dimainkan dapat dideteksi.
- LRCLIB dapat dicari.
- LRC dapat diparse.
- Lirik dapat disinkronkan dengan `progress_ms`.
- Current/previous/next lyric dapat ditampilkan.
- Playback pause/resume ditangani.
- Seek ditangani.
- Lagu berganti ditangani.
- Tidak ada lirik ditangani.
- API error ditangani.
- Multi-monitor ditangani.
- Settings persistent.
- Automated tests tersedia dan lulus.
- Production build berhasil.
- Windows installer berhasil dibuat.
- README lengkap tersedia.

---

# 37. Output yang Saya Inginkan dari Kamu

Setelah implementasi selesai, berikan ringkasan:

```text
## Implementasi

- ...
- ...
- ...

## File Penting

- ...
- ...
- ...

## Testing

- npm test: PASS
- npm run build: PASS

## Build

- Installer: ...

## Konfigurasi Manual

- Spotify Client ID
- Spotify Client Secret
- Redirect URI
```

Jangan hanya memberikan penjelasan tentang bagaimana cara membuat aplikasi.

**Bangun aplikasinya langsung di repository ini.**

Mulai dengan memeriksa isi repository saat ini, kemudian implementasikan aplikasi secara bertahap sesuai spesifikasi di atas.
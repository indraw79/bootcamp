# Website Katalog PT. Esa Jaya Mulia Sentosa (prototipe)

Website katalog statis: daftar produk dengan pencarian dan filter kategori, tombol "Tanya harga via WhatsApp"
di setiap produk, profil perusahaan, kontak cabang, dan kebijakan privasi.
Tidak ada database, login atau formulir, jadi celah serangannya kecil.

## Yang perlu diganti sebelum online

| File | Isi |
|---|---|
| `js/config.js` | Nomor WhatsApp sales (format `628xxxx`) |
| `data/produk.json` | Daftar produk asli (lihat format di bawah) |
| `img/` | Foto produk (`.webp`, ± 900×900). Logo sudah dipasang (`logo-96.webp`, `favicon-32.png`, `apple-touch-icon.png`) |
| `index.html` | Teks *Tentang kami*, angka statistik, alamat dan jam cabang (semua yang bertanda `[...]`) |
| `privasi.html` | Tanggal, kontak, dan tinjauan legal |
| `robots.txt`, `sitemap.xml` | Sudah memakai `www.ejms.co.id`; tambahkan halaman baru ke sitemap |
| `.well-known/security.txt` | Email IT untuk laporan celah keamanan |

### Format produk (`data/produk.json`)
```json
{
  "kode": "PLY-001",
  "nama": "Plywood 9 mm",
  "kategori": "Plywood",
  "merk": "Nama merk",
  "spesifikasi": ["Tebal 9 mm", "122 x 244 cm"],
  "gambar": "img/ply-001.webp"
}
```
Kategori di filter dibuat otomatis dari isi kolom `kategori`. Gambar hanya boleh dari folder `img/`.

## Mencoba di komputer
```bash
cd website && python3 -m http.server 8000
```
Lalu buka http://localhost:8000.

## Online-kan (Vercel)
1. Push repo ini ke GitHub.
2. Di Vercel: **Add New Project**, pilih repo, isi **Root Directory** dengan `website`, Framework **Other**, lalu Deploy.
3. **Settings → Domains**: tambahkan domain perusahaan, lalu ikuti instruksi DNS-nya.

Bisa juga di Cloudflare Pages (file `_headers` sudah disiapkan).

## Keamanan yang sudah dipasang
- **Content-Security-Policy ketat** (`vercel.json` / `_headers`): hanya script, style dan gambar dari domain sendiri. Tidak ada inline script.
- **HSTS**: browser dipaksa selalu memakai HTTPS.
- **Anti-clickjacking**: `X-Frame-Options: DENY` dan `frame-ancestors 'none'`.
- **Anti-XSS**: data produk ditampilkan lewat `textContent`, bukan `innerHTML`. Path gambar divalidasi.
- `nosniff`, `Referrer-Policy`, `Permissions-Policy` (kamera, mikrofon, lokasi dimatikan).
- **Link WhatsApp** pakai `rel="noopener noreferrer"`.
- **`security.txt`** sebagai alamat laporan celah keamanan.
- **Tanpa library pihak ketiga**, jadi tidak ada dependency yang perlu di-update.

## Checklist sebelum dan sesudah online
- [ ] Akun domain, Vercel, GitHub dan email atas nama perusahaan, dengan **2FA aktif**.
- [ ] Jangan pernah menaruh password, API key, harga beli, data stok atau data piutang di folder ini. Semua isinya publik.
- [ ] Domain lewat Cloudflare (gratis) untuk proteksi DDoS.
- [ ] Cek di https://securityheaders.com (target nilai **A**) dan https://www.ssllabs.com/ssltest/.
- [ ] Pasang uptime monitor (UptimeRobot).
- [ ] Kalau menambah Google Analytics atau Maps, tambahkan domainnya di CSP dan perbarui `privasi.html`.
- [ ] Tiap 3 bulan: cek siapa saja yang punya akses ke Vercel dan GitHub, dan hapus yang sudah tidak perlu.

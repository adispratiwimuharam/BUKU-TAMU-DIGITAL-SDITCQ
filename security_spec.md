# Spesifikasi Keamanan — Buku Tamu Digital Cahaya Qurani

## 1. Invarian Data
1. Data pribadi pengunjung (`visits`, `visitors`, `visit_photos`) **tidak pernah** dapat dibaca, dicari, atau diunduh oleh pengguna yang belum terautentikasi maupun pengguna non-staf.
2. Formulir publik buku tamu hanya boleh melakukan `create` pada `/visits/{visitId}`, `/visit_photos/{visitId}`, dan penaikan atomik `+1` pada `/queue_counters/{dateKey}` dengan validasi skema ketat dan `request.time`.
3. Hak akses administrator terbagi menjadi `super_admin` (bootstrap email terverifikasi `adispratiwimuharam@gmail.com` atau undangan/dokumen user terverifikasi) dan `admin_tu` (staf Tata Usaha).
4. Pengguna biasa tidak dapat menetapkan `role: 'super_admin'` sendiri atau mengubah kolom `role`/`active` pada dokumen `/users/{userId}` miliknya.
5. `activity_logs` bersifat append-only (tidak dapat diubah atau dihapus melalui klien).
6. Semua timestamp (`createdAt`, `updatedAt`) wajib menggunakan `request.time` dari server.
7. Foto pengunjung dibatasi pada JPEG terkompresi (`<= 75000` karakter) di koleksi terpisah `/visit_photos/{visitId}`.
8. Semua ID dokumen wajib sesuai pola `^[a-zA-Z0-9_\-]+$` dan panjang `<= 128`.

## 2. Daftar 12 Payload Uji Penetrasi ("Dirty Dozen")
1. **Unauthenticated List Visits**: Pengguna tanpa login melakukan `list` pada `/visits` -> DITOLAK.
2. **Shadow Field Injection on Visit Create**: Pengunjung menambah field liar `isApproved: true` saat membuat kunjungan -> DITOLAK (`hasOnly`).
3. **Oversized String / Denial of Wallet**: Pengunjung mengirim `notes` 5.000 karakter atau `visitId` 300 karakter -> DITOLAK (`.size()` & `isValidId`).
4. **Client Timestamp Forgery**: Pengunjung mengirim `createdAt` palsu tahun 2020 -> DITOLAK (`== request.time`).
5. **Status Shortcutting on Create**: Pengunjung membuat kunjungan langsung dengan `status: "selesai"` -> DITOLAK.
6. **Self-Assigned Super Admin Role**: Akun Google non-bootstrap mencoba `create` `/users/{uid}` dengan `role: "super_admin"` -> DITOLAK.
7. **Unverified Admin Email Spoofing**: Token dengan email admin tetapi `email_verified: false` -> DITOLAK.
8. **Admin TU Privilege Escalation**: Staf `admin_tu` mencoba mengubah `role` menjadi `super_admin` -> DITOLAK.
9. **Unauthorized Visit Deletion**: Staf `admin_tu` mencoba menghapus dokumen `/visits/{id}` -> DITOLAK (`isSuperAdmin()`).
10. **Queue Counter Reset / Jump**: Pengunjung mencoba mengubah `lastNumber` dari `5` menjadi `1` atau `999` -> DITOLAK (`== existing().lastNumber + 1`).
11. **Malformed Photo Upload**: Pengunjung mengirim `dataUrl` dengan skema `javascript:` atau ukuran > 75KB -> DITOLAK.
12. **Activity Log Tampering**: Staf mencoba mengubah atau menghapus dokumen `/activity_logs/{id}` -> DITOLAK.

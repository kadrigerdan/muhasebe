const mariadb = require('mariadb');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// ---- .env.local oku ----
const envPath = path.join(__dirname, '..', '.env.local');
const envIcerik = fs.readFileSync(envPath, 'utf-8');
const env = {};
for (const satir of envIcerik.split('\n')) {
  const esitlik = satir.indexOf('=');
  if (esitlik > 0) {
    const k = satir.slice(0, esitlik).trim();
    const v = satir.slice(esitlik + 1).trim();
    env[k] = v;
  }
}

// ---- Env değişkenleri ----
const KULLANICI_ADI = process.env.SEED_ADMIN_USER || 'admin';
const SIFRE = process.env.SEED_ADMIN_SIFRE;
const AD_SOYAD = process.env.SEED_ADMIN_AD || 'Yönetici';

if (!SIFRE || SIFRE.length < 8) {
  console.error('');
  console.error('HATA: SEED_ADMIN_SIFRE en az 8 karakter olmalı.');
  console.error('');
  console.error('Kullanım:');
  console.error('  SEED_ADMIN_SIFRE="GucluSifre123!" node scripts/seed-admin.js');
  console.error('');
  process.exit(1);
}

// ---- DB bağlantısı ----
const pool = mariadb.createPool({
  host: env.DB_HOST || '127.0.0.1',
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_DATABASE,
  connectionLimit: 1,
});

async function main() {
  const conn = await pool.getConnection();
  try {
    // 1) Zaten admin var mı?
    const adminVar = await conn.query(
      `SELECT id, kullanici_adi FROM kullanicilar WHERE rol = 'admin' LIMIT 1`
    );

    if (adminVar.length > 0) {
      console.log('');
      console.log(`ℹ️  Admin zaten var (kullanıcı adı: ${adminVar[0].kullanici_adi}).`);
      console.log('   Hiçbir değişiklik yapılmadı.');
      console.log('');
      return;
    }

    // 2) Kullanıcı adı çakışması var mı? (admin rolünde değil ama aynı isimde)
    const isimCakisma = await conn.query(
      `SELECT id, rol FROM kullanicilar WHERE kullanici_adi = ? LIMIT 1`,
      [KULLANICI_ADI]
    );

    if (isimCakisma.length > 0) {
      console.error('');
      console.error(`HATA: "${KULLANICI_ADI}" kullanıcı adı zaten alınmış (rol: ${isimCakisma[0].rol}).`);
      console.error('Çözüm: Farklı bir kullanıcı adı verin:');
      console.error(`  SEED_ADMIN_USER="yonetici2" SEED_ADMIN_SIFRE="..." node scripts/seed-admin.js`);
      console.error('');
      process.exit(1);
    }

    // 3) Admin oluştur
    const hash = await bcrypt.hash(SIFRE, 10);
    await conn.query(
      `INSERT INTO kullanicilar (kullanici_adi, sifre_hash, ad_soyad, rol, aktif)
       VALUES (?, ?, ?, 'admin', 1)`,
      [KULLANICI_ADI, hash, AD_SOYAD]
    );

    console.log('');
    console.log('✓ Admin oluşturuldu');
    console.log(`  Kullanıcı adı: ${KULLANICI_ADI}`);
    console.log(`  Ad Soyad:      ${AD_SOYAD}`);
    console.log('  Şifre:         (env değişkeninden alındı, ekrana yazılmadı)');
    console.log('');
    console.log('🔒 Şimdi SEED_ADMIN_SIFRE env değişkenini ortamdan silin:');
    console.log('   unset SEED_ADMIN_SIFRE');
    console.log('');
  } finally {
    conn.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Beklenmeyen hata:', err);
  process.exit(1);
});
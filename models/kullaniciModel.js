import { query } from '@/database/db';

const ROL_LISTESI = ['admin', 'personel'];

export function rolleriGetir() {
  return ROL_LISTESI;
}

export async function tumKullanicilar({ arama, rol, aktif } = {}) {
  const sartlar = [];
  const params = [];
  if (arama) {
    sartlar.push('(ad_soyad LIKE ? OR kullanici_adi LIKE ?)');
    params.push(`%${arama}%`, `%${arama}%`);
  }
  if (rol) { sartlar.push('rol = ?'); params.push(rol); }
  if (aktif !== undefined) { sartlar.push('aktif = ?'); params.push(aktif ? 1 : 0); }
  const where = sartlar.length ? `WHERE ${sartlar.join(' AND ')}` : '';

  return await query(
    `SELECT id, kullanici_adi, ad_soyad, rol, aktif, created_at
       FROM kullanicilar
       ${where}
      ORDER BY ad_soyad`,
    params
  );
}

export async function kullaniciGetir(id) {
  const rows = await query(
    `SELECT id, kullanici_adi, ad_soyad, rol, aktif, created_at
       FROM kullanicilar WHERE id = ?`,
    [id]
  );
  return rows[0] ?? null;
}

export async function kullaniciAdiVarMi(kullanici_adi, haricId = null) {
  const params = [kullanici_adi];
  let sql = `SELECT id FROM kullanicilar WHERE kullanici_adi = ?`;
  if (haricId) { sql += ` AND id <> ?`; params.push(haricId); }
  sql += ` LIMIT 1`;
  const rows = await query(sql, params);
  return rows.length > 0;
}

export async function kullaniciOlustur(veri) {
  const res = await query(
    `INSERT INTO kullanicilar (kullanici_adi, ad_soyad, sifre_hash, rol, aktif)
     VALUES (?, ?, ?, ?, ?)`,
    [
      veri.kullanici_adi,
      veri.ad_soyad,
      veri.sifre_hash,
      veri.rol ?? 'personel',
      veri.aktif ?? 1,
    ]
  );
  return Number(res.insertId);
}

export async function kullaniciGuncelleDB(id, veri) {
  const setler = ['kullanici_adi = ?', 'ad_soyad = ?', 'rol = ?'];
  const params = [veri.kullanici_adi, veri.ad_soyad, veri.rol];

  if (veri.sifre_hash) {
    setler.push('sifre_hash = ?');
    params.push(veri.sifre_hash);
  }
  if (veri.aktif !== undefined) {
    setler.push('aktif = ?');
    params.push(veri.aktif ? 1 : 0);
  }
  params.push(id);

  const res = await query(
    `UPDATE kullanicilar SET ${setler.join(', ')} WHERE id = ?`,
    params
  );
  return Number(res.affectedRows);
}

export async function kullaniciSilDB(id) {
  const res = await query(`DELETE FROM kullanicilar WHERE id = ?`, [id]);
  return Number(res.affectedRows);
}

export async function kullaniciDurumGuncelle(id, aktif) {
  const res = await query(
    `UPDATE kullanicilar SET aktif = ? WHERE id = ?`,
    [aktif ? 1 : 0, id]
  );
  return Number(res.affectedRows);
}

export async function sifreGuncelle(id, sifre_hash) {
  const res = await query(
    `UPDATE kullanicilar SET sifre_hash = ? WHERE id = ?`,
    [sifre_hash, id]
  );
  return Number(res.affectedRows);
}

export async function kullaniciSayisi() {
  const rows = await query(`SELECT COUNT(*) AS sayi FROM kullanicilar`);
  return Number(rows[0]?.sayi ?? 0);
}
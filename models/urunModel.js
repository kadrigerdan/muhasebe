import { query } from '@/database/db';

const MERKEZ_ID = 1;
const KASAP_RESTORAN_ID = 2;

// "market", "etiket" gibi yanlış eşleşmeleri önler; "eti", "kıyma" gibi varyantları yakalar
const ET_KALIP = /(^|[\s\-])et(li|i|siz)?([\s\-]|$)|karkas|kemikli|\bbut\b|\bkol\b|kaburga|bonfile|antrikot|pirzola|kuşbaşı|kıyma|biftek|kontrfile|döş|incik|yumurta|tavuk|balık/i;

function etMi(veri) {
  const tip = String(veri.tip ?? '').toLocaleLowerCase('tr-TR').trim();
  const ad = String(veri.urun_adi ?? '').toLocaleLowerCase('tr-TR').trim();
  if (tip === 'et') return true;
  return ET_KALIP.test(ad);
}

function hedefDepoBul(veri) {
  if (veri.depo_id != null && veri.depo_id !== '') return Number(veri.depo_id);
  return etMi(veri) ? KASAP_RESTORAN_ID : MERKEZ_ID;
}

export async function tumDepolar() {
  return await query(`SELECT id, ad, aciklama FROM depolar ORDER BY id`);

}

export async function urunOlustur(veri = {}) {
  const depoId = hedefDepoBul(veri);
  const baslangicStok = Number(veri.stok) || 0;

  const res = await query(
    `INSERT INTO urunler (urun_adi, tip,satis_birimi,standart_gram, kritik_seviye,
                        varsayilan_alis_fiyati, varsayilan_satis_fiyati, durum)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      veri.urun_adi,
      veri.tip ?? 'hammadde',
      veri.satis_birimi === 'kg' ? 'kg' : 'adet',
      veri.standart_gram ?? null,
      veri.kritik_seviye ?? null,
      veri.varsayilan_alis_fiyati ?? 0,
      veri.varsayilan_satis_fiyati ?? 0,
      veri.durum ?? 1,
    ]
  );

  const urunId = Number(res.insertId);

  await query(
    `INSERT INTO urun_stok (urun_id, depo_id, stok)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE stok = stok + VALUES(stok)`,
    [urunId, hedefDepoId, baslangicStok]
  );

  return urunId;
}


export async function urunGuncelleDB(id, veri) {
  const setler = [
    'urun_adi = ?', 'tip = ?', 'satis_birimi = ?', 'standart_gram = ?',
    'kritik_seviye = ?', 'varsayilan_alis_fiyati = ?', 'varsayilan_satis_fiyati = ?',
  ];
  const params = [
    veri.urun_adi,
    veri.tip ?? 'hammadde',
    veri.satis_birimi === 'kg' ? 'kg' : 'adet',
    veri.standart_gram ?? null,
    veri.kritik_seviye ?? null,
    veri.varsayilan_alis_fiyati ?? 0,
    veri.varsayilan_satis_fiyati ?? 0,
  ];

  if (veri.durum !== undefined) {
    setler.push('durum = ?');
    params.push(veri.durum ? 1 : 0);
  }

  params.push(id);

  const res = await query(
    `UPDATE urunler SET ${setler.join(', ')} WHERE id = ?`,
    params
  );
  const affected = Number(res.affectedRows);

  if (veri.stok !== undefined && veri.stok !== null && Number.isFinite(Number(veri.stok))) {
    const depoId = hedefDepoBul(veri);
    const yeniStok = Number(veri.stok);

    const eski = await query(
      `SELECT stok FROM urun_stok WHERE urun_id = ? AND depo_id = ? LIMIT 1`,
      [id, depoId]
    );
    const fark = yeniStok - Number(eski[0]?.stok ?? 0);

    if (fark !== 0) {
      await query(
        `INSERT INTO urun_stok (urun_id, depo_id, stok)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE stok = stok + VALUES(stok)`,
        [id, depoId, baslangicStok]
      );
    }
  }

  return affected;
}

export async function urunDurumGuncelle(id, durum) {
  const res = await query(
    'UPDATE urunler SET durum = ? WHERE id = ?',
    [durum ? 1 : 0, id]
  );
  return Number(res.affectedRows);
}

export async function urunSilDB(id) {
  const res = await query('DELETE FROM urunler WHERE id = ?', [id]);
  return Number(res.affectedRows);
}


export async function tumUrunler({ arama, durum } = {}) {
  const sartlar = [];
  const params = [];
  if (arama) { sartlar.push('u.urun_adi LIKE ?'); params.push(`%${arama}%`); }
  if (durum !== undefined) { sartlar.push('u.durum = ?'); params.push(durum ? 1 : 0); }
  const where = sartlar.length ? `WHERE ${sartlar.join(' AND ')}` : '';

  const rows = await query(
    `SELECT u.id, u.urun_adi, u.tip, u.satis_birimi, u.standart_gram,
            u.kritik_seviye, u.varsayilan_alis_fiyati,
            u.varsayilan_satis_fiyati, u.durum, u.created_at,
            COALESCE(SUM(us.stok), 0) AS stok
       FROM urunler u
       LEFT JOIN urun_stok us ON us.urun_id = u.id
       ${where}
      GROUP BY u.id, u.urun_adi, u.tip, u.satis_birimi, u.standart_gram,
               u.kritik_seviye, u.varsayilan_alis_fiyati,
               u.varsayilan_satis_fiyati, u.durum, u.created_at
      ORDER BY u.tip, u.urun_adi`,
    params
  );

  const depoRows = await query(
    `SELECT us.urun_id, d.ad AS depo, us.stok
       FROM urun_stok us
       JOIN depolar d ON d.id = us.depo_id
      WHERE us.stok <> 0`
  );
  const depoMap = new Map();
  for (const r of depoRows) {
    if (!depoMap.has(r.urun_id)) depoMap.set(r.urun_id, []);
    depoMap.get(r.urun_id).push({ depo: r.depo, stok: Number(r.stok) });
  }

  return rows.map(u => ({ ...u, depolar: depoMap.get(u.id) ?? [] }));
}


export async function urunGetir(id) {
  const rows = await query('SELECT * FROM urunler WHERE id = ?', [id]);
  const u = rows[0];
  if (!u) return null;

  const depolar = await query(
    `SELECT d.ad AS depo, us.stok, us.depo_id
       FROM urun_stok us
       JOIN depolar d ON d.id = us.depo_id
      WHERE us.urun_id = ?`,
    [id]
  );

  const depoList = depolar.map(d => ({
    depo: d.depo, stok: Number(d.stok), depo_id: d.depo_id,
  }));

  // Düzenlemede dropdown başlangıç değeri: ürünün stoğu olan ilk depo
  const ilkDepo = depoList.find(d => d.stok !== 0)?.depo_id ?? MERKEZ_ID;

  return {
    ...u,
    depo_id: ilkDepo,
    depolar: depoList,
    mevcut_stok: depoList.reduce((s, d) => s + d.stok, 0),
  };
}


export async function urunOzet() {
  const rows = await query(`
        SELECT
            (SELECT COUNT(*) FROM urunler) AS toplam_urun,
            (SELECT COUNT(*) FROM urunler WHERE durum = 1) AS durum_urun,
            COALESCE((
                SELECT SUM(us.stok * u.varsayilan_alis_fiyati)
                  FROM urun_stok us
                  JOIN urunler u ON u.id = us.urun_id
                 WHERE u.durum = 1
            ), 0) AS stok_degeri_alis,
            COALESCE((
                SELECT SUM(us.stok * u.varsayilan_satis_fiyati)
                  FROM urun_stok us
                  JOIN urunler u ON u.id = us.urun_id
                 WHERE u.durum = 1
            ), 0) AS stok_degeri_satis
    `);
  return rows[0];
}

// Bir ürünün tüm depolardaki toplam stoğu
export async function urunToplamStok(id) {
  const rows = await query(
    `SELECT COALESCE(SUM(stok), 0) AS toplam
       FROM urun_stok
      WHERE urun_id = ?`,
    [id]
  );
  return Number(rows[0]?.toplam ?? 0);
}




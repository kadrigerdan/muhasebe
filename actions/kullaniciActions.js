'use server';
import { revalidatePath } from 'next/cache';
import { oturumAl } from '@/lib/auth';
import {
  kullaniciOlustur, kullaniciGuncelleDB, kullaniciSilDB,
  kullaniciDurumGuncelle, kullaniciAdiVarMi, rolleriGetir,
} from '@/models/kullaniciModel';
import { sifreHashle } from '@/lib/sifre';

function aktifDegeriAl(formData) {
  const hepsi = formData.getAll('aktif');
  if (hepsi.length === 0) return undefined;
  return hepsi[hepsi.length - 1] === '1' ? 1 : 0;
}

function formVerisiniAl(formData) {
  const sifre = String(formData.get('sifre') ?? '').trim();
  return {
    kullanici_adi: String(formData.get('kullanici_adi') ?? '').trim().toLowerCase(),
    ad_soyad: String(formData.get('ad_soyad') ?? '').trim(),
    sifre: sifre || null,
    rol: formData.get('rol') || 'personel',
    aktif: aktifDegeriAl(formData),
  };
}

function hataMesaji(err, varsayilan) {
  if (err?.code === 'ER_DUP_ENTRY') return 'Bu kullanıcı adı zaten kayıtlı.';
  if (err?.code === 'ER_ROW_IS_REFERENCED_2')
    return 'Bu kullanıcıya bağlı kayıt var, silinemez. Pasife alın.';
  if (err?.code === 'WARN_DATA_TRUNCATED')
    return 'Geçersiz rol değeri.';
  return varsayilan;
}

async function adminMi() {
  const oturum = await oturumAl();
  if (!oturum?.id) return { ok: false, error: 'Oturum bulunamadı. Lütfen tekrar giriş yapın.' };
  if (oturum.rol !== 'admin') return { ok: false, error: 'Bu işlem için yetkiniz yok.' };
  return { ok: true, oturum };
}

export async function kullaniciEkleAction(prevState, formData) {
  const yetki = await adminMi();
  if (!yetki.ok) return { error: yetki.error };

  const veri = formVerisiniAl(formData);

  if (!veri.kullanici_adi) return { error: 'Kullanıcı adı zorunludur.' };
  if (!/^[a-z0-9_.\-]{3,50}$/.test(veri.kullanici_adi))
    return { error: 'Kullanıcı adı 3-50 karakter, sadece harf/rakam/nokta/tire/alt çizgi.' };
  if (!veri.ad_soyad) return { error: 'Ad soyad zorunludur.' };
  if (!veri.sifre || veri.sifre.length < 6)
    return { error: 'Şifre en az 6 karakter olmalıdır.' };
  if (!['admin', 'personel'].includes(veri.rol))
    return { error: 'Geçersiz rol.' };
  if (veri.aktif === undefined) veri.aktif = 1;

  if (await kullaniciAdiVarMi(veri.kullanici_adi))
    return { error: 'Bu kullanıcı adı zaten kayıtlı.' };

  try {
    await kullaniciOlustur({
      ...veri,
      sifre_hash: await sifreHashle(veri.sifre),
    });
    revalidatePath('/kullanicilar');
    return { ok: true };
  } catch (err) {
    console.error('kullaniciEkle:', err);
    return { error: hataMesaji(err, 'Kullanıcı eklenemedi.') };
  }
}

export async function kullaniciGuncelleAction(id, prevState, formData) {
  const yetki = await adminMi();
  if (!yetki.ok) return { error: yetki.error };

  const hedefId = Number(id);
  if (!hedefId) return { error: 'Kullanıcı ID zorunludur.' };

  const veri = formVerisiniAl(formData);

  if (!veri.kullanici_adi) return { error: 'Kullanıcı adı zorunludur.' };
  if (!/^[a-z0-9_.\-]{3,50}$/.test(veri.kullanici_adi))
    return { error: 'Geçersiz kullanıcı adı formatı.' };
  if (!veri.ad_soyad) return { error: 'Ad soyad zorunludur.' };
  if (veri.sifre && veri.sifre.length < 6)
    return { error: 'Yeni şifre en az 6 karakter olmalıdır.' };
  if (!['admin', 'personel'].includes(veri.rol))
    return { error: 'Geçersiz rol.' };

  // Son admin kontrolü: kendini personel yapamaz / pasife alamaz
  if (hedefId === Number(yetki.oturum.id)) {
    if (veri.rol !== 'admin') {
      return { error: 'Kendi admin rolünüzü kaldıramazsınız.' };
    }
    if (veri.aktif === 0) {
      return { error: 'Kendi hesabınızı pasife alamazsınız.' };
    }
  }

  if (await kullaniciAdiVarMi(veri.kullanici_adi, hedefId))
    return { error: 'Bu kullanıcı adı başka bir kullanıcıya ait.' };

  try {
    const affected = await kullaniciGuncelleDB(hedefId, {
      ...veri,
      sifre_hash: veri.sifre ? await sifreHashle(veri.sifre) : null,
    });
    if (affected === 0) return { error: 'Kullanıcı bulunamadı.' };
    revalidatePath('/kullanicilar');
    revalidatePath(`/kullanicilar/${hedefId}`);
    return { ok: true };
  } catch (err) {
    console.error('kullaniciGuncelle:', err);
    return { error: hataMesaji(err, 'Kullanıcı güncellenemedi.') };
  }
}

export async function kullaniciSilAction(id) {
  const yetki = await adminMi();
  if (!yetki.ok) return { error: yetki.error };

  const hedefId = Number(id);
  if (!hedefId) return { error: 'Kullanıcı ID zorunludur.' };
  if (hedefId === Number(yetki.oturum.id))
    return { error: 'Kendi hesabınızı silemezsiniz.' };

  try {
    const affected = await kullaniciSilDB(hedefId);
    if (affected === 0) return { error: 'Kullanıcı bulunamadı.' };
    revalidatePath('/kullanicilar');
    return { ok: true };
  } catch (err) {
    console.error('kullaniciSil:', err);
    return { error: hataMesaji(err, 'Kullanıcı silinemedi.') };
  }
}

export async function kullaniciPasifeAlAction(prevState, formData) {
  const yetki = await adminMi();
  if (!yetki.ok) return { error: yetki.error };

  const id = Number(formData.get('id'));
  if (!id) return { error: 'Kullanıcı ID zorunludur.' };
  if (id === Number(yetki.oturum.id))
    return { error: 'Kendi hesabınızı pasife alamazsınız.' };

  try {
    const affected = await kullaniciDurumGuncelle(id, 0);
    if (affected === 0) return { error: 'Kullanıcı bulunamadı.' };
    revalidatePath('/kullanicilar');
    return { ok: true };
  } catch (err) {
    console.error('kullaniciPasifeAl:', err);
    return { error: 'Kullanıcı pasife alınamadı.' };
  }
}

export async function rolleriGetirAction() {
  return rolleriGetir();
}
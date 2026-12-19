'use server';

import { adisyonKalemGramGuncelle } from '@/models/adisyonModel';
import { revalidatePath } from 'next/cache';
import {
    masaAcikAdisyon,
    adisyonAc,
    adisyonKalemEkle,
    adisyonKalemSil,
    adisyonKapat,
    mutfakDurumGuncelle,
    adisyonIptal,
    mutfagaGonder,
    mutfakIptal,
    adisyonKalemAdetGuncelle,
    adisyonKalemFiyatGuncelle,
} from '@/models/adisyonModel';
import { adisyonIndirimGuncelle } from '@/models/adisyonModel';   // import'a ekle

// Masa aç (adisyon yoksa oluştur, varsa mevcut ID'yi döndür)
export async function masaAcAction(masaId) {
    try {
        const mevcut = await masaAcikAdisyon(Number(masaId));
        if (mevcut) {
            return { ok: true, adisyon_id: Number(mevcut.id) };
        }
        const yeniId = await adisyonAc(Number(masaId));
        revalidatePath('/kasap_restoran');
        return { ok: true, adisyon_id: yeniId };
    } catch (err) {
        console.error('masaAc:', err);
        return { error: 'Masa açılamadı.' };
    }
}

// Adisyona ürün ekle
export async function adisyonKalemEkleAction(
    adisyonId,
    urunId,
    adet = 1,
    gramaj = null,
    satisFiyati = null
) {
    if (!adisyonId || !urunId) return { error: 'Eksik bilgi.' };
    if (Number(adet) <= 0) return { error: 'Adet 0 olamaz.' };

    const rawGram =
        gramaj === null || gramaj === undefined || gramaj === ''
            ? null
            : Number(String(gramaj).replace(',', '.').trim());
    const temizGramaj =
        rawGram !== null && Number.isFinite(rawGram) && rawGram > 0
            ? rawGram
            : null;

    const rawFiyat =
        satisFiyati === null || satisFiyati === undefined || satisFiyati === ''
            ? null
            : Number(String(satisFiyati).replace(',', '.').trim());
    const temizSatisFiyati =
        rawFiyat !== null && Number.isFinite(rawFiyat) && rawFiyat >= 0
            ? Number(rawFiyat.toFixed(2))
            : null;

    try {
        await adisyonKalemEkle(
            Number(adisyonId),
            Number(urunId),
            Number(adet),
            temizGramaj,
            temizSatisFiyati
        );
        revalidatePath(`/kasap_restoran/${adisyonId}`);
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        return { ok: true };
    } catch (err) {
        console.error('adisyonKalemEkle:', err);
        return { error: err.message || 'Ürün eklenemedi.' };
    }
}

// Kalem sil
export async function adisyonKalemSilAction(kalemId, adisyonId) {
    try {
        await adisyonKalemSil(Number(kalemId));
        revalidatePath(`/kasap_restoran/${adisyonId}`);
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        return { ok: true };
    } catch (err) {
        console.error('adisyonKalemSil:', err);
        return { error: 'Ürün silinemedi.' };
    }
}


export async function adisyonKalemGramAction(kalemId, yeniGram) {
    if (!kalemId) return { error: 'Kalem bilgisi eksik.' };

    const gramDegeri = Number(yeniGram);
    if (!Number.isFinite(gramDegeri)) {
        return { error: 'Geçersiz gramaj değeri.' };
    }

    try {
        const sonuc = await adisyonKalemGramGuncelle(Number(kalemId), gramDegeri);
        if (sonuc?.adisyonId) {
            revalidatePath(`/kasap_restoran/${sonuc.adisyonId}`);
            revalidatePath('/kasap_restoran');
            revalidatePath('/mutfak');
        }
        return { ok: true };
    } catch (err) {
        console.error('adisyonKalemGramAction:', err);
        return { error: err.message || 'Gramaj güncellenemedi.' };
    }
}

export async function miktarDegistir(kalem, yon, adimGram = 10) {
    if (kalem.gram != null && Number(kalem.gram) > 0) {
        const mevcutGram = Number(kalem.gram);
        const yeniGram = yon === 'arttir'
            ? mevcutGram + adimGram
            : mevcutGram - adimGram;

        if (yeniGram <= 0) {
            // İsteğe bağlı: satırı sil veya 0'a inmesini engelle
            return kalemSilAction(kalem.id);
        }

        return adisyonKalemGramGuncelleAction(kalem.id, yeniGram);
    }

    // Standart adet bazlı satır
    const yeniAdet = yon === 'arttir'
        ? Number(kalem.adet) + 1
        : Number(kalem.adet) - 1;

    if (yeniAdet <= 0) {
        return kalemSilAction(kalem.id);
    }

    return adisyonKalemAdetGuncelleAction(kalem.id, yeniAdet);
}

// Ödeme al (adisonu kapat)
export async function adisyonKapatAction(prevState, formData) {
    const adisyon_id = Number(formData.get('adisyon_id'));
    const kasa_id = Number(formData.get('kasa_id')) || null;
    const odeme_yontemi = formData.get('odeme_yontemi')?.trim() || 'nakit';

    if (!adisyon_id) return { error: 'Adisyon seçilmelidir.' };
    if (!kasa_id) return { error: 'Kasa seçilmelidir.' };
    if (!['nakit', 'kredi_karti', 'pos', 'iban'].includes(odeme_yontemi)) {
        return { error: 'Geçersiz ödeme yöntemi.' };
    }

    try {
        const res = await adisyonKapat(adisyon_id, kasa_id, odeme_yontemi);
        revalidatePath('/kasap_restoran');
        revalidatePath('/kasa');
        revalidatePath('/kasa/hareketler');
        revalidatePath('/stok');
        revalidatePath('/urunler');
        return { ok: true, toplam: res.toplam };
    } catch (err) {
        console.error('adisyonKapat:', err);
        return { error: err.message || 'Adisyon kapatılamadı.' };
    }
}

// Mutfak durum güncelle
export async function mutfakDurumAction(kalemId, yeniDurum) {
    if (!['bekliyor', 'hazir', 'servis'].includes(yeniDurum)) {
        return { error: 'Geçersiz durum.' };
    }
    try {
        await mutfakDurumGuncelle(Number(kalemId), yeniDurum);
        revalidatePath('/mutfak');
        revalidatePath('/kasap_restoran');
        return { ok: true };
    } catch (err) {
        console.error('mutfakDurum:', err);
        return { error: 'Durum güncellenemedi.' };
    }
}

export async function adisyonIptalAction(adisyonId, sebep) {
    if (!adisyonId) return { error: 'Adisyon seçilmelidir.' };
    try {
        const res = await adisyonIptal(Number(adisyonId), sebep || 'musteri_iptal');
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        revalidatePath('/stok');
        return { ok: true, fire_adet: res.fire_adet || 0 };
    } catch (err) {
        console.error('adisyonIptal:', err);
        return { error: err.message || 'Adisyon iptal edilemedi.' };
    }
}

export async function mutfagaGonderAction(adisyonId) {
    if (!adisyonId) return { error: 'Adisyon seçilmelidir.' };
    try {
        const adet = await mutfagaGonder(Number(adisyonId));
        revalidatePath('/mutfak');
        revalidatePath('/kasap_restoran');
        return { ok: true, gonderilen: adet };
    } catch (err) {
        console.error('mutfagaGonder:', err);
        return { error: 'Sipariş gönderilemedi.' };
    }
}


export async function adisyonKalemAdetAction(kalemId, yeniAdet) {
    if (!kalemId) return { error: 'Kalem seçilmelidir.' };
    try {
        await adisyonKalemAdetGuncelle(Number(kalemId), Number(yeniAdet));
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        return { ok: true };
    } catch (err) {
        console.error('adisyonKalemAdet:', err);
        return { error: err.message || 'Adet güncellenemedi.' };
    }
}


export async function mutfakIptalAction(kalemId) {
    if (!kalemId) return { error: 'Kalem seçilmelidir.' };
    try {
        await mutfakIptal(Number(kalemId));
        revalidatePath('/mutfak');
        revalidatePath('/kasap_restoran');
        revalidatePath('/stok');
        return { ok: true };
    } catch (err) {
        console.error('mutfakIptal:', err);
        return { error: err.message || 'İptal edilemedi.' };
    }
}

export async function adisyonKalemFiyatAction(kalemId, yeniFiyat) {
    if (!kalemId) return { error: 'Kalem seçilmelidir.' };
    const fiyat = Number(yeniFiyat);
    if (!Number.isFinite(fiyat) || fiyat < 0) {
        return { error: 'Geçerli bir fiyat girin.' };
    }

    try {
        const res = await adisyonKalemFiyatGuncelle(Number(kalemId), fiyat);
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        return { ok: true, toplam: res.toplam };
    } catch (err) {
        console.error('adisyonKalemFiyat:', err);
        return { error: err.message || 'Fiyat güncellenemedi.' };
    }
}


export async function adisyonIndirimAction(adisyonId, yeniIndirim) {
    if (!adisyonId) return { error: 'Adisyon seçilmelidir.' };

    const indirim = Number(yeniIndirim);
    if (!Number.isFinite(indirim) || indirim < 0) {
        return { error: 'Geçerli bir indirim tutarı girin.' };
    }

    try {
        const res = await adisyonIndirimGuncelle(Number(adisyonId), indirim);
        revalidatePath(`/kasap_restoran/${adisyonId}`);
        revalidatePath('/kasap_restoran');
        revalidatePath('/mutfak');
        return { ok: true, toplam: res.toplam, indirim: res.indirim };
    } catch (err) {
        console.error('adisyonIndirim:', err);
        return { error: err.message || 'İndirim uygulanamadı.' };
    }
}



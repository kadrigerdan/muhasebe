'use server';

import { revalidatePath } from 'next/cache';
import {
    urunOlustur, urunGuncelleDB, urunSilDB,
} from '@/models/urunModel';

// 🔧 EKSİKTI: checkbox işaretsizse formData'da hiç "durum" olmaz.
// getAll ile "form bu alanı gönderdi mi?" ayrımı yapılır.
function durumDegeriAl(formData) {
    const hepsi = formData.getAll('durum');
    if (hepsi.length === 0) return undefined;          // gönderilmedi (eklemede default 1 olur)
    return hepsi[hepsi.length - 1] === '1' ? 1 : 0;    // son değer kazanır
}

function formVerisiniAl(formData) {
    const kritikRaw = formData.get('kritik_seviye');
    const gramRaw = formData.get('standart_gram');
    const birim = formData.get('satis_birimi');
    const depoRaw = formData.get('depo_id');   // ✅ YENİ

    return {
        urun_adi: String(formData.get('urun_adi') ?? '').trim(),
        tip: formData.get('tip') || 'hammadde',
        satis_birimi: birim === 'kg' ? 'kg' : 'adet',
        standart_gram:
            gramRaw === '' || gramRaw === null || Number(gramRaw) <= 0
                ? null
                : Number(gramRaw),
        kritik_seviye:
            kritikRaw === '' || kritikRaw === null ? null : Number(kritikRaw),
        varsayilan_alis_fiyati: Number(formData.get('varsayilan_alis_fiyati')) || 0,
        varsayilan_satis_fiyati: Number(formData.get('varsayilan_satis_fiyati')) || 0,
        durum: durumDegeriAl(formData),
        depo_id: depoRaw ? Number(depoRaw) : null,   // ✅ YENİ
    };
}

export async function urunEkleAction(prevState, formData) {
    const veri = formVerisiniAl(formData);
    if (!veri.urun_adi) return { error: 'Ürün adı zorunludur.' };
    try {
        await urunOlustur(veri);
        revalidatePath('/urunler');
        revalidatePath('/stok');
    } catch (err) {
        console.error('urunEkle:', err);
        if (err?.code === 'ER_DUP_ENTRY')
            return { error: 'Bu isimde ürün zaten var.' };
        return { error: 'Ürün eklenemedi.' };
    }
    return { ok: true };
}

export async function urunGuncelleAction(id, prevState, formData) {
    const veri = formVerisiniAl(formData);
    if (!veri.urun_adi) return { error: 'Ürün adı zorunludur.' };

    try {
        const affected = await urunGuncelleDB(Number(id), veri);
        if (affected === 0) return { error: 'Ürün bulunamadı.' };
        revalidatePath('/urunler');
        revalidatePath('/stok');
        revalidatePath(`/urunler/${id}`);
    } catch (err) {
        console.error('urunGuncelle:', err);
        if (err?.code === 'ER_DUP_ENTRY')
            return { error: 'Bu isimde başka bir ürün var.' };
        return { error: 'Ürün güncellenemedi.' };
    }
    return { ok: true };
}

export async function urunSilAction(id) {
    try {
        const affected = await urunSilDB(Number(id));
        if (affected === 0) return { error: 'Ürün bulunamadı.' };
        revalidatePath('/urunler');
        revalidatePath('/stok');
        return { ok: true };
    } catch (err) {
        console.error('urunSil:', err);
        if (err?.code === 'ER_ROW_IS_REFERENCED_2')
            return { error: 'Bu ürünün fatura/stok kaydı var, silinemez. Bunun yerine pasif yapın.' };
        return { error: 'Ürün silinemedi.' };
    }
}
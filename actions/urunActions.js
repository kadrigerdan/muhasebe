'use server';

import { revalidatePath } from 'next/cache';
import {
    urunOlustur, urunGuncelleDB, urunSilDB, urunDurumGuncelle,
    urunToplamStok,
} from '@/models/urunModel';
import { oturumAl } from '@/lib/auth';

function durumDegeriAl(formData) {
    const hepsi = formData.getAll('durum');
    if (hepsi.length === 0) return undefined;
    return hepsi[hepsi.length - 1] === '1' ? 1 : 0;
}

function formVerisiniAl(formData) {
    const kritikRaw = formData.get('kritik_seviye');
    const gramRaw = formData.get('standart_gram');
    const birim = formData.get('satis_birimi');
    const depoRaw = formData.get('depo_id');

    return {
        urun_adi: String(formData.get('urun_adi') ?? '').trim(),
        tip: formData.get('tip') || 'hammadde',
        satis_birimi: birim === 'kg' ? 'kg' : 'adet',
        standart_gram:
            gramRaw === '' || gramRaw === null || Number(gramRaw) <= 0
                ? null : Number(gramRaw),
        kritik_seviye:
            kritikRaw === '' || kritikRaw === null ? null : Number(kritikRaw),
        varsayilan_alis_fiyati: Number(formData.get('varsayilan_alis_fiyati')) || 0,
        varsayilan_satis_fiyati: Number(formData.get('varsayilan_satis_fiyati')) || 0,
        durum: durumDegeriAl(formData),
        depo_id: depoRaw ? Number(depoRaw) : null,
    };
}

function hataMesaji(err, varsayilan) {
    if (err?.code === 'ER_DUP_ENTRY') return 'Bu isimde ürün zaten var.';
    if (err?.code === 'ER_ROW_IS_REFERENCED_2')
        return 'Bu ürünün fatura/stok kaydı var, silinemez. Pasife alın.';
    return varsayilan;
}


export async function urunEkleAction(prevState, formData) {
    const oturum = await oturumAl();
    if (!oturum?.id) return { error: 'Oturum bulunamadı.' };
    if (!['admin'].includes(oturum.rol))
        return { error: 'Bu işlem için yetkiniz yok.' };


    const veri = formVerisiniAl(formData);
    if (!veri.urun_adi) return { error: 'Ürün adı zorunludur.' };

    if (veri.durum === undefined) veri.durum = 1;
    if (formData.has('stok')) veri.stok = Number(formData.get('stok')) || 0;

    try {
        await urunOlustur(veri);
        revalidatePath('/urunler');
        revalidatePath('/stok');
        return { ok: true };
    } catch (err) {
        console.error('urunEkle:', err);
        return { error: hataMesaji(err, 'Ürün eklenemedi.') };
    }
}

export async function urunGuncelleAction(id, prevState, formData) {
    const oturum = await oturumAl();
    if (!oturum?.id) return { error: 'Oturum bulunamadı.' };
    if (oturum.rol !== 'admin') return { error: 'Bu işlem için yetkiniz yok.' };

    if (!id) return { error: 'Ürün ID zorunludur.' };

    const veri = formVerisiniAl(formData);
    if (!veri.urun_adi) return { error: 'Ürün adı zorunludur.' };

    if (formData.has('stok')) veri.stok = Number(formData.get('stok'));

    try {
        // 🔒 STOK KONTROLÜ — SADECE pasife alınıyorsa
        if (veri.durum === 0) {
            const stok = await urunToplamStok(Number(id));
            if (stok > 0) {
                return {
                    error: `Bu ürünün stokta ${stok} adet/kg malı var. Pasife almadan önce stoğu sıfırlayın.`,
                };
            }
        }

        const affected = await urunGuncelleDB(Number(id), veri);
        if (affected === 0) return { error: 'Ürün bulunamadı.' };
        revalidatePath('/urunler');
        revalidatePath('/stok');
        revalidatePath(`/urunler/${id}`);
        return { ok: true };
    } catch (err) {
        console.error('urunGuncelle:', err);
        return { error: hataMesaji(err, 'Ürün güncellenemedi.') };
    }
}

export async function urunSilAction(id) {
    const oturum = await oturumAl();
    if (!oturum?.id) return { error: 'Oturum bulunamadı.' };
    if (!['admin'].includes(oturum.rol))
        return { error: 'Bu işlem için yetkiniz yok.' };


    try {
        const affected = await urunSilDB(Number(id));
        if (affected === 0) return { error: 'Ürün bulunamadı.' };
        revalidatePath('/urunler');
        revalidatePath('/stok');
        return { ok: true };
    } catch (err) {
        console.error('urunSil:', err);
        return { error: hataMesaji(err, 'Ürün silinemedi.') };
    }
}

export async function urunPasifeAlAction(prevState, formData) {
    const oturum = await oturumAl();
    if (!oturum?.id) return { error: 'Oturum bulunamadı.' };
    if (!['admin'].includes(oturum.rol))
        return { error: 'Bu işlem için yetkiniz yok.' };


    const id = Number(formData.get('id'));
    if (!id) return { error: 'Ürün ID zorunludur.' };
    try {

        // 🔒 STOK KONTROLÜ
        const stok = await urunToplamStok(id);
        if (stok > 0) {
            return {
                error: `Bu ürünün stokta ${stok} adet/kg malı var. Önce stoğu sıfırlayın veya başka depoya transfer edin, sonra pasife alın.`,
            };
        }
        const affected = await urunDurumGuncelle(id, 0);
        if (affected === 0) return { error: 'Ürün bulunamadı.' };
        revalidatePath('/urunler');
        revalidatePath('/stok');
        return { ok: true };
    } catch (err) {
        console.error('urunPasifeAl:', err);
        return { error: 'Ürün pasife alınamadı.' };
    }
}
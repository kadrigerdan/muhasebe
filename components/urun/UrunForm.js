'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { urunEkleAction, urunGuncelleAction } from '@/actions/urunActions';

const KASAP_RESTORAN_DEPO_ID = 2;
const MERKEZ_DEPO_ID = 1;

// 🔧 DÜZELTİLDİ: model'deki etMi ile aynı mantık (görsel ipucu için)
const ET_KALIP = /(^|[\s\-])et(li|i|siz|siz)?([\s\-]|$)|karkas|kemikli|\bbut\b|\bkol\b|kaburga|bonfile|antrikot|pirzola|kuşbaşı|kıyma|biftek|kontrfile|döş|incik|yumurta|tavuk|balık/i;

function etTahmini(ad) {
  return ET_KALIP.test(String(ad ?? '').toLocaleLowerCase('tr-TR').trim());
}

export default function UrunForm({ initial, depolar = [], onSuccess }) {
  const router = useRouter();
  const action = initial ? urunGuncelleAction.bind(null, initial.id) : urunEkleAction;
  const [state, formAction, pending] = useActionState(action, null);

  // Adı canlı izleyip otomatik depo önerisi gösterebilmek için
  const [ad, setAd] = useState(initial?.urun_adi ?? '');
  const [depoId, setDepoId] = useState(
    initial?.depo_id ?? (initial ? '' : MERKEZ_DEPO_ID)
  );

  // İlk yükleme / ad değişimi: kullanıcı henüz depo'yu elle değiştirmediyse öneri uygula
  const [depoElleSecildi, setDepoElleSecildi] = useState(Boolean(initial));

  useEffect(() => {
    if (depoElleSecildi) return;
    if (!ad.trim()) return;
    const onerilen = etTahmini(ad) ? KASAP_RESTORAN_DEPO_ID : MERKEZ_DEPO_ID;
    setDepoId(onerilen);
  }, [ad, depoElleSecildi]);

  useEffect(() => {
    if (state?.ok) {
      if (onSuccess) onSuccess();
      else router.push('/urunler');
    }
  }, [state, onSuccess, router]);

  const etUyarisi = useMemo(() => {
    if (!ad.trim()) return null;
    if (etTahmini(ad) && Number(depoId) !== KASAP_RESTORAN_DEPO_ID) {
      return 'Bu ürün adı "et" olarak algılandı. Genelde Kasap/Restoran deposuna kaydedilir.';
    }
    return null;
  }, [ad, depoId]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="bg-red-100 text-red-700 p-2 rounded">{state.error}</div>
      )}

      {/* Ürün Adı */}
      <div>
        <label className="block font-medium mb-1">Ürün Adı *</label>
        <input
          type="text" name="urun_adi" required maxLength={255}
          value={ad}
          onChange={(e) => setAd(e.target.value)}
          className="w-full border rounded px-3 py-2"
        />
      </div>

      {/* Ürün Tipi */}
      <div>
        <label className="block font-medium mb-1">Ürün Tipi *</label>
        <select
          name="tip" required
          defaultValue={initial?.tip ?? 'hammadde'}
          className="w-full border rounded px-3 py-2"
        >
          <option value="hammadde">Hammadde (Stokta tutulur)</option>
          <option value="satis_urunu">Satış Ürünü (Menüde görünür)</option>
        </select>
      </div>

      {/* ✅ YENİ: Depo seçimi */}
      <div>
        <label className="block font-medium mb-1">Stok Deposu *</label>
        <select
          name="depo_id"
          required
          value={depoId}
          onChange={(e) => {
            setDepoId(e.target.value);
            setDepoElleSecildi(true);
          }}
          className="w-full border rounded px-3 py-2"
        >
          <option value="">— Seçin —</option>
          {depolar.map((d) => (
            <option key={d.id} value={d.id}>
              {d.ad}{d.aciklama ? ` — ${d.aciklama}` : ''}
            </option>
          ))}
        </select>
        <div className="text-xs text-gray-500 mt-1">
          Başlangıç stoğu ve fiyat bu depoya yazılır. Otomatik öneri ürün adından
          çıkarılır (et ürünleri → Kasap/Restoran), istediğinizde değiştirebilirsiniz.
        </div>
        {etUyarisi && (
          <div className="mt-1 text-xs bg-amber-50 border border-amber-300 text-amber-800 p-1.5 rounded">
            ⚠️ {etUyarisi}
          </div>
        )}
      </div>

      {/* Satış Birimi + Standart Gram */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1">Satış Birimi *</label>
          <select
            name="satis_birimi" required
            defaultValue={initial?.satis_birimi ?? 'adet'}
            className="w-full border rounded px-3 py-2"
          >
            <option value="adet">Adet</option>
            <option value="kg">Kg</option>
          </select>
        </div>
        <div>
          <label className="block font-medium mb-1">Standart Gram</label>
          <input
            type="number" name="standart_gram" min="0" step="1"
            defaultValue={initial?.standart_gram ?? ''}
            className="w-full border rounded px-3 py-2"
          />
        </div>
      </div>

      {/* Fiyatlar */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1">Alış Fiyatı</label>
          <input
            type="number" name="varsayilan_alis_fiyati" step="0.01" min="0"
            defaultValue={initial?.varsayilan_alis_fiyati ?? 0}
            className="w-full border rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-medium mb-1">Satış Fiyatı</label>
          <input
            type="number" name="varsayilan_satis_fiyati" step="0.01" min="0"
            defaultValue={initial?.varsayilan_satis_fiyati ?? 0}
            className="w-full border rounded px-3 py-2"
          />
        </div>
      </div>

      {/* Kritik + Başlangıç Stoğu + Aktif */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block font-medium mb-1">Kritik Seviye</label>
          <input
            type="number" name="kritik_seviye" min="0" step="0.01"
            defaultValue={initial?.kritik_seviye ?? ''}
            className="w-full border rounded px-3 py-2"
          />
        </div>

        {!initial && (
          <div>
            <label className="block font-medium mb-1">Başlangıç Stoğu</label>
            <input
              type="number" name="stok" min="0" step="0.01" defaultValue={0}
              className="w-full border rounded px-3 py-2"
            />
            <div className="text-xs text-gray-500 mt-1">
              Yukarıda seçtiğiniz depoya yazılır
            </div>
          </div>
        )}

        <div className="flex items-end">
          <label className="flex items-center gap-2">
            <input
              type="checkbox" name="durum" value="1"
              defaultChecked={initial ? initial.durum === 1 : true}
            />
            <span className="text-sm">Aktif</span>
          </label>
        </div>
      </div>

      {/* Mevcut stok (düzenleme modunda) */}
      {initial && (
        <div className="grid grid-cols-2 gap-3 border rounded p-3 bg-gray-50 text-sm">
          <div>
            <div className="text-gray-500">Mevcut Stok (toplam)</div>
            <div className="font-bold">
              {Number(initial.mevcut_stok ?? initial.stok ?? 0).toLocaleString('tr-TR')} Kg
            </div>
          </div>
          <div>
            {initial?.depolar?.length > 0 && (
              <ul className="text-xs text-gray-600 space-y-0.5">
                {initial.depolar.map((d, i) => (
                  <li key={i}>
                    {d.depo}: {Number(d.stok).toLocaleString('tr-TR')} kg
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <button
        type="submit" disabled={pending}
        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
      >
        {pending ? 'Kaydediliyor...' : initial ? 'Güncelle' : 'Kaydet'}
      </button>
    </form>
  );
}
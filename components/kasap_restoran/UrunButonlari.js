'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { adisyonKalemEkleAction } from '@/actions/adisyonActions';
import { paraFormat } from '@/lib/format';

export default function UrunButonlari({ adisyonId, urunler }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [hata, setHata] = useState(null);
  const [eklenenId, setEklenenId] = useState(null);
  const [uyariPopup, setUyariPopup] = useState(null);

  function stokDegeriAl(u) {
    return Number(
      typeof u.urun_stok === 'object' && u.urun_stok !== null
        ? u.urun_stok.stok
        : (u.urun_stok ?? u.kasap_restoran_stok ?? u.stok ?? 0)
    );
  }

  function urunEkle(urun, { adet = 1, gramaj = null, satisFiyati = null } = {}) {
    if (stokDegeriAl(urun) <= 0) {
      setHata('Bu ürün stokta yok.');
      return;
    }

    setHata(null);
    setEklenenId(urun.id);

    startTransition(async () => {
      const res = await adisyonKalemEkleAction(
        adisyonId,
        urun.id,
        adet,
        gramaj,
        satisFiyati
      );
      if (res?.error) {
        setHata(res.error);
      } else {
        router.refresh();
        setTimeout(() => setEklenenId(null), 500);
      }
    });
  }

  // 🔽 Ürün kartı tıklandı → varsayılan miktar ve fiyatla siparişe ekle
  function urunuEkleTikla(urun) {
    const stok = stokDegeriAl(urun);
    if (stok <= 0) {
      setUyariPopup({
        baslik: 'Stok Yok',
        mesaj: `${urun.urun_adi} için mevcut stok bulunmuyor.`,
      });
      return;
    }

    const birim = urun.satis_birimi === 'kg' ? 'kg' : 'adet';
    const kgMi = birim === 'kg';

    // Default 1 birim; stok daha azsa mevcut stoğu kullan
    const kullan = Math.min(1, stok);

    const gramaj = kgMi ? Math.round(kullan * 1000) : null;
    const adet = kgMi ? 1 : Math.max(1, Math.floor(kullan));

    urunEkle(urun, { adet, gramaj, satisFiyati: null });
  }

  return (
    <div className="w-full min-w-0 space-y-2">
      <h3 className="font-semibold">Ürün Ekle</h3>

      {hata && (
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">{hata}</div>
      )}

      <div className="grid grid-cols-1 min-[380px]:grid-cols-2  min-[750px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
        {urunler.map((u) => {
          const stok = stokDegeriAl(u);
          const stoktaYok = stok <= 0;
          const birim = u.satis_birimi === 'kg' ? 'kg' : 'adet';

          return (
            <div
              key={String(u.id)}
              className="min-w-0 border-2 border-green-800 rounded-lg p-2 bg-white"
            >
              <button
                type="button"
                onClick={() => urunuEkleTikla(u)}
                disabled={pending || stoktaYok}
                className={`w-full min-w-0 border-2 rounded-lg p-3 text-center transition active:scale-95 disabled:opacity-50 ${stoktaYok
                  ? 'bg-gray-100 border-gray-200 cursor-not-allowed'
                  : eklenenId === u.id
                    ? 'bg-green-200 border-green-500'
                    : 'bg-blue-100 hover:bg-blue-200 border-gray-300 hover:border-blue-400'
                  }`}
              >
                <div className="font-bold text-lg mb-1 truncate">{u.urun_adi}</div>

                <div
                  className={`text-sm font-semibold truncate ${stoktaYok ? 'text-red-600' : 'text-gray-800'
                    }`}
                >
                  {stoktaYok ? '✕ Stokta yok' : `Stok: ${stok} ${birim}`}
                </div>

                <div className="flex gap-1 justify-center mt-1">
                  <span className="text-gray-900 font-bold">
                    {paraFormat(u.varsayilan_satis_fiyati)} ₺
                  </span>
                </div>

                <div className="text-xs text-gray-500 mt-2">
                  👆 Tıkla → siparişe eklenir
                </div>
              </button>
            </div>
          );
        })}

        {urunler.length === 0 && (
          <div className="col-span-full text-gray-500 text-sm p-2">
            Satış ürünü yok. Ürünler sayfasından ekleyin.
          </div>
        )}
      </div>

      {uyariPopup && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 max-w-sm w-full space-y-3">
            <h4 className="font-bold">{uyariPopup.baslik}</h4>
            <p className="text-sm text-gray-700">{uyariPopup.mesaj}</p>
            <button
              onClick={() => setUyariPopup(null)}
              className="w-full bg-blue-600 text-white py-1.5 rounded text-sm"
            >
              Tamam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
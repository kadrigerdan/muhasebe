'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { adisyonKalemEkleAction } from '@/actions/adisyonActions';
import { paraFormat } from '@/lib/format';

function sayiParseEt(deger) {
  if (deger === undefined || deger === null) return NaN;
  const metin = String(deger).replace(',', '.').trim();
  if (metin === '') return NaN;
  return Number(metin);
}

export default function UrunButonlari({ adisyonId, urunler }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [hata, setHata] = useState(null);
  const [eklenenId, setEklenenId] = useState(null);

  const [kgMap, setKgMap] = useState({});
  const [fiyatMap, setFiyatMap] = useState({});
  const [indirimMap, setIndirimMap] = useState({});

  const [uyariPopup, setUyariPopup] = useState(null);

  function stokDegeriAl(u) {
    return Number(
      typeof u.urun_stok === 'object' && u.urun_stok !== null
        ? u.urun_stok.stok
        : (u.urun_stok ?? u.kasap_restoran_stok ?? u.stok ?? 0)
    );
  }

  function kgDegeriAl(urunId) {
    const raw = kgMap?.[urunId] ?? kgMap?.[String(urunId)];
    const sayi = sayiParseEt(raw);
    return Number.isFinite(sayi) && sayi > 0 ? sayi : null;
  }

  function indirimTutariAl(urunId) {
    const raw = indirimMap?.[urunId] ?? indirimMap?.[String(urunId)];
    const val = sayiParseEt(raw);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }

  function hesaplananNetFiyat(u, kgDeger = null) {
    const rawFiyat = fiyatMap?.[u.id] ?? fiyatMap?.[String(u.id)];
    const girilenSayi = sayiParseEt(rawFiyat);
    const ozelFiyatVar = Number.isFinite(girilenSayi) && girilenSayi > 0;

    const cigFiyat = Number(u.varsayilan_satis_fiyati ?? 0);
    const kgSayi = kgDeger !== null ? sayiParseEt(kgDeger) : kgDegeriAl(u.id);
    const kgVar = kgSayi !== null && Number.isFinite(kgSayi) && kgSayi > 0;

    // Kg/adet fark etmez — mantık aynı: miktar × birim fiyat
    const efektifMiktar = kgVar ? kgSayi : 1;
    const birimFiyat = ozelFiyatVar ? girilenSayi : cigFiyat;
    const bazTutar = Number((efektifMiktar * birimFiyat).toFixed(2));
    const indirim = indirimTutariAl(u.id);

    return Math.max(0, Number((bazTutar - indirim).toFixed(2)));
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

  function fiyatiOnaylaVeEkle(urun) {
    const stok = stokDegeriAl(urun);
    const birim = urun.satis_birimi === 'kg' ? 'kg' : 'adet';   // 🔽 YENİ
    const kgMi = birim === 'kg';

    if (stok <= 0) {
      setUyariPopup({
        baslik: 'Stok Yok',
        mesaj: `${urun.urun_adi} için mevcut stok bulunmuyor.`,
      });
      return;
    }

    const kgDeger = kgDegeriAl(urun.id);
    const efektifMiktar = kgDeger !== null ? kgDeger : 1;

    // 🔽 Stok kontrolü artık default 1 birimi de kapsıyor + mesajlar birime göre
    if (efektifMiktar > stok) {
      setUyariPopup({
        baslik: 'Stok Yetersiz',
        mesaj: kgDeger === null
          ? `${urun.urun_adi} için yeterli stok yok (mevcut: ${stok} ${birim}). Varsayılan 1 ${birim} yerine lütfen 1 ${birim} veya daha az bir miktar girin.`
          : `${urun.urun_adi} için girilen miktar (${kgDeger} ${birim}), mevcut stoktan (${stok} ${birim}) fazla olamaz.`,
      });
      return;
    }

    // 🔽 Gramaj SADECE kg ürünlerde hesaplanır; adet ürünlerde null
    const gramaj = kgMi && kgDeger !== null ? Math.round(kgDeger * 1000) : null;

    const rawFiyat = fiyatMap?.[urun.id] ?? fiyatMap?.[String(urun.id)];
    const girilenSayi = sayiParseEt(rawFiyat);
    const ozelFiyatVar = Number.isFinite(girilenSayi) && girilenSayi > 0;

    const cigFiyat = Number(urun.varsayilan_satis_fiyati ?? 0);
    const birimFiyat = ozelFiyatVar ? girilenSayi : cigFiyat;
    const indirim = indirimTutariAl(urun.id);

    const bazTutar = efektifMiktar * birimFiyat;
    const netToplamTutar = Math.max(0, bazTutar - indirim);

    const modeleGidecekBirimFiyat =
      indirim > 0 && efektifMiktar > 0
        ? Number((netToplamTutar / efektifMiktar).toFixed(2))
        : Number(birimFiyat.toFixed(2));

    urunEkle(urun, {
      adet: 1,
      gramaj,
      satisFiyati: modeleGidecekBirimFiyat,
    });

    setKgMap((prev) => ({ ...prev, [urun.id]: '' }));
    setFiyatMap((prev) => ({ ...prev, [urun.id]: '' }));
    setIndirimMap((prev) => ({ ...prev, [urun.id]: '' }));
  }

  return (
    <div className="w-full min-w-0 space-y-2">
      <h3 className="font-semibold">Ürün Ekle</h3>

      {hata && (
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">
          {hata}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 w-full gap-2 sm:gap-3 ">
        {urunler.map((u) => {
          const stok = stokDegeriAl(u);
          const stoktaYok = stok <= 0;
          const kgDeger = kgDegeriAl(u.id);
          const netFiyat = hesaplananNetFiyat(u, kgDeger);

          // 🔽 YENİ: birim
          const birim = u.satis_birimi === 'kg' ? 'kg' : 'adet';
          const kgMi = birim === 'kg';
          const stepDegeri = kgMi ? '0.05' : '1';
          const minDegeri = kgMi ? '0' : '1';

          return (
            <div
              key={String(u.id)}
              className="grid-cols-1 sm:grid-cols-3 min-w-0 border-2 border-green-800 rounded-lg p-1.5 bg-white"
            >
              <button
                type="button"
                onClick={() => fiyatiOnaylaVeEkle(u)}
                disabled={pending || stoktaYok}
                className={`w-full min-w-0 border-2 rounded-lg p-1 text-center transition active:scale-95 disabled:opacity-50 ${stoktaYok
                  ? 'bg-gray-100 border-gray-200 cursor-not-allowed'
                  : eklenenId === u.id
                    ? 'bg-green-200 border-green-500'
                    : 'bg-blue-100 hover:bg-blue-200 border-gray-300 hover:border-blue-400'
                  }`}
              >
                <div className="font-bold text-lg mb-1 truncate">{u.urun_adi}</div>

                {/* 🔽 stok gösterimi birime göre */}
                <div
                  className={`text-sm font-semibold truncate ${stoktaYok ? 'text-red-600' : 'text-gray-800'
                    }`}
                >
                  {stoktaYok ? '✕ Stokta yok' : ` Stok: ${stok} ${birim}`}
                </div>

                <div className="flex gap-1 justify-center">
                  <div className="text-sm text-gray-900">Çiğ Fiyat :</div>
                  <span className="text-gray-900 font-bold">
                    {paraFormat(u.varsayilan_satis_fiyati)} ₺
                  </span>
                </div>
              </button>

              <div
                className="grid grid-cols-3 mt-2 items-center gap-1 min-w-0"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="number"
                  min={minDegeri}
                  max={stok > 0 ? stok : undefined}
                  step={stepDegeri}
                  placeholder={kgMi ? 'Kg' : 'Adet'}
                  disabled={pending || stoktaYok}
                  value={kgMap[u.id] ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setKgMap((prev) => ({ ...prev, [u.id]: '' }));
                      return;
                    }
                    const sayi = sayiParseEt(val);
                    if (Number.isFinite(sayi) && sayi > stok) {
                      setUyariPopup({
                        baslik: 'Stok Aşımı',
                        mesaj: `${u.urun_adi} için en fazla ${stok} ${birim} girebilirsiniz.`,
                      });
                      return;
                    }
                    setKgMap((prev) => ({ ...prev, [u.id]: val }));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      fiyatiOnaylaVeEkle(u);
                    }
                  }}
                  className="w-full min-w-0 border rounded px-1.5 py-1 text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                />

                <input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="Res.Fiyat ₺"
                  disabled={pending || stoktaYok}
                  value={fiyatMap[u.id] ?? ''}
                  onChange={(e) =>
                    setFiyatMap((prev) => ({ ...prev, [u.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      fiyatiOnaylaVeEkle(u);
                    }
                  }}
                  className="w-full min-w-0 border rounded px-1.5 py-1 text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="İndirim ₺"
                  disabled={pending || stoktaYok}
                  value={indirimMap[u.id] ?? ''}
                  onChange={(e) =>
                    setIndirimMap((prev) => ({ ...prev, [u.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      fiyatiOnaylaVeEkle(u);
                    }
                  }}
                  className="w-full min-w-0 border border-amber-500 rounded px-1.5 py-1 text-xs bg-amber-50/40 disabled:bg-gray-100 disabled:border-gray-200 disabled:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-3 items-center gap-1 min-w-0 mt-1">
                <div
                  className={`col-span-2 min-w-0 text-sm font-semibold rounded-sm px-1.5 py-0.5  ${stoktaYok
                    ? 'bg-gray-100 text-gray-400'
                    : 'bg-blue-600 text-white'
                    }`}
                >
                  Tutar: {paraFormat(netFiyat)} ₺
                </div>
                <button
                  type="button"
                  disabled={pending || stoktaYok}
                  onClick={() => fiyatiOnaylaVeEkle(u)}
                  title="Fiyatı onayla ve ekle"
                  className="col-span-1 shrink-0 bg-emerald-600 text-white px-2 py-1 rounded text-xs font-semibold hover:bg-emerald-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:opacity-70"
                >
                  ok
                </button>
              </div>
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
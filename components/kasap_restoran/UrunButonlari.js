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

    // Kg girilmediyse 1 Kg kabul et
    const efektifKg = kgVar ? kgSayi : 1;
    // Özel fiyat girildiyse onu, girilmediyse çiğ fiyatı baz al
    const birimFiyat = ozelFiyatVar ? girilenSayi : cigFiyat;
    // Toplam Tutar = Kg * Birim Fiyat
    const bazTutar = Number((efektifKg * birimFiyat).toFixed(2));
    const indirim = indirimTutariAl(u.id);

    return Math.max(0, Number((bazTutar - indirim).toFixed(2)));
  }

  // ÜRÜN EKLEME FONKSİYONU (Silinmişti, geri eklendi)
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

  // GÜNCELLENMİŞ ONAY FONKSİYONU
  function fiyatiOnaylaVeEkle(urun) {
    const stok = stokDegeriAl(urun);
    if (stok <= 0) {
      setUyariPopup({
        baslik: 'Stok Yok',
        mesaj: `${urun.urun_adi} için mevcut stok bulunmuyor.`,
      });
      return;
    }

    const kgDeger = kgDegeriAl(urun.id);
    if (kgDeger !== null && kgDeger > stok) {
      setUyariPopup({
        baslik: 'Stok Yetersiz',
        mesaj: `${urun.urun_adi} için girilen miktar (${kgDeger} kg), mevcut stoktan (${stok} kg) fazla olamaz.`,
      });
      return;
    }

    const gramaj = kgDeger !== null ? Math.round(kgDeger * 1000) : null;

    const rawFiyat = fiyatMap?.[urun.id] ?? fiyatMap?.[String(urun.id)];
    const girilenSayi = sayiParseEt(rawFiyat);
    const ozelFiyatVar = Number.isFinite(girilenSayi) && girilenSayi > 0;

    const cigFiyat = Number(urun.varsayilan_satis_fiyati ?? 0);
    const efektifKg = kgDeger !== null ? kgDeger : 1;
    const birimFiyat = ozelFiyatVar ? girilenSayi : cigFiyat;
    const indirim = indirimTutariAl(urun.id);

    const bazTutar = efektifKg * birimFiyat;
    const netToplamTutar = Math.max(0, bazTutar - indirim);

    const modeleGidecekBirimFiyat =
      indirim > 0 && efektifKg > 0
        ? Number((netToplamTutar / efektifKg).toFixed(2))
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
<<<<<<< HEAD
    <div className="w-auto max-w-auto min-w-0 space-y-2">
      <h3 className="font-semibold">Ürün Ekle</h3>
=======
    <div className="w-full max-w-full min-w-0 overflow-x-hidden space-y-2">      <h3 className="font-semibold">Ürün Ekle</h3>
>>>>>>> 4ca4dd4b0184f1965a7df98ddca796fd002fd2df

      {hata && (
        <div className="bg-red-100 text-red-700 p-2 rounded text-sm">
          {hata}
        </div>
      )}

<<<<<<< HEAD
      <div className="grid w-auto min-w-0 grid-cols-1 min-[450px]:grid-cols-2 min-[750px]:grid-cols-3 lg:grid-cols-4 gap-5 ">
=======
      <div className="grid grid-cols-1 min-[450px]:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mx-2">
>>>>>>> 4ca4dd4b0184f1965a7df98ddca796fd002fd2df
        {urunler.map((u) => {
          const stok = stokDegeriAl(u);
          const stoktaYok = stok <= 0;
          const kgDeger = kgDegeriAl(u.id);
          const netFiyat = hesaplananNetFiyat(u, kgDeger);
          const indirim = indirimTutariAl(u.id);

          return (
<<<<<<< HEAD
            <div
              key={String(u.id)}
              className="w-auto min-w-0 flex flex-col border-4 border-green-800 rounded-lg p-2 bg-white content-center"            >

              {/* Ana Ürün Kartı */}
              <button
                type="button"
                onClick={() => fiyatiOnaylaVeEkle(u)}
                disabled={pending || stoktaYok}
                className={`w-auto min-w-0 border-2 rounded-lg p-1 text-center 
                  transition active:scale-95 disabled:opacity-50 
                  ${stoktaYok
                    ? 'bg-gray-100 border-gray-200 cursor-not-allowed'
                    : eklenenId === u.id
                      ? 'bg-green-200 border-green-500'
                      : 'bg-blue-100 hover:bg-blue-200 border-gray-300 hover:border-blue-400 '
                  }`}              >
                <div className="font-bold text-lg mb-1 truncate">{u.urun_adi}</div>

                {/* Stok */}
                <div
                  className={`xs:gap-0.5 text-md font-semibold truncate ${stoktaYok ? 'text-red-600' : 'text-gray-800'
                    }`}
                >
                  {stoktaYok ? '✕ Stokta yok' : ` Stok: ${stok} kg`}
                </div>

                <div className='flex gap-1 justify-center'>
                  <div className="flex text-sm text-gray-900 ">Çiğ Fiyat :</div>
                  <span className='flex text-gray-900 font-bold'>{paraFormat(u.varsayilan_satis_fiyati)} ₺</span>
                </div>




              </button>

              {/* Kg + Fiyat +İnd */}
              <div
                className="grid grid-cols-3  mt-2 items-center gap-1 min-w-0"
                onClick={(e) => e.stopPropagation()}              >

                {/* Kg Girişi */}
                <input
                  type="number"
                  min="0"
                  max={stok > 0 ? stok : undefined}
                  step="0.05"
                  placeholder="Kg"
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
                        mesaj: `${u.urun_adi} için en fazla ${stok} kg girebilirsiniz.`,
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
                  className="col-span-1 w-full min-w-0 border rounded px-1.5 py-1 text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                />

                {/* Restoran Fiyatı Girişi */}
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
                  className="col-span-1 w-full min-w-0 border rounded px-1.5 py-1 text-xs bg-white disabled:bg-gray-100 disabled:text-gray-400"
                />

                {/* İndirim Tutarı Başı (₺) */}
                <div className='col-span-1 w-full min-w-0'>
                  <span
                    className={`text-[11px] ${stoktaYok ? 'text-gray-400' : 'text-amber-700'
                      }`}                >
                  </span>

                  {/* İndirim Tutarı */}
                  <div className="col-span-1 w-full min-w-0">
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      placeholder="İndirim"
                      disabled={pending || stoktaYok}
                      value={indirimMap[u.id] ?? ''}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setIndirimMap((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          fiyatiOnaylaVeEkle(u);
                        }
                      }}
                      className="w-full min-w-0 border border-amber-500 rounded px-1 py-1 text-xs bg-amber-50/40 disabled:bg-gray-100 disabled:border-gray-200 disabled:text-gray-400 my-1 box-border"
                    />
                  </div>
                </div>
                {/* İndirim Tutarı Sonu (₺) */}
              </div>






              <div className="grid grid-cols-4 items-center justify-between gap-1 min-w-0">




                {/* Restoran Tutar */}
                <div
                  className={`col-span-3 w-auto min-w-0 sm:text-lg rounded-sm px-1.5 py-0.5 truncate ${stoktaYok
                    ? 'bg-gray-100 text-gray-400'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                >
                  Tutar :{paraFormat(netFiyat)} ₺
                </div>



                {/* Hesaplanan Butonu */}
=======

            <div key={String(u.id)} className='border p-2 rounded-md'>
              <div className='flex flex-col'>
>>>>>>> 4ca4dd4b0184f1965a7df98ddca796fd002fd2df
                <button
                  type="button"
                  onClick={() => urunEkle(u)}
                  disabled={pending || stoktaYok}
<<<<<<< HEAD
                  onClick={() => fiyatiOnaylaVeEkle(u)}
                  title="Fiyatı onayla ve ekle"
                  className="col-span-1 w-auto min-w-0 shrink-0 bg-emerald-600 text-white px-2 py-0.5 rounded text-sm sm:text-lg font-semibold hover:bg-emerald-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:hover:bg-gray-100 disabled:opacity-70"
                >
                  ok
                </button>


              </div>





            </div>




=======
                  className={`border-2 rounded-lg p-2 text-left transition active:scale-95 disabled:opacity-50 ${stoktaYok
                    ? 'bg-gray-100 border-gray-200 cursor-not-allowed' : eklenenId === u.id
                      ? 'bg-green-200 border-green-500' : 'bg-white border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                    }`}
                >
                  <div className="font-bold text-sm mb-1">{u.urun_adi}</div>
                  <div className="text-lg font-bold text-blue-600">
                    {paraFormat(u.varsayilan_satis_fiyati)} ₺
                  </div>
                  <div
                    className={`mt-1.5 text-xs font-semibold ${stoktaYok ? 'text-red-600' : 'text-green-700'
                      }`}
                  >
                    {stoktaYok ? '✕ Stokta yok' : `✓ Stok: ${stok}`}
                  </div>
                </button>


                <div
                  className="mt-2  pt-1 flex items-center border rounded-sm "
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="number"
                    min="0"
                    step="10"
                    placeholder="Gram (gr)"
                    disabled={pending || stoktaYok}
                    value={gramajMap[u.id] ?? ''}
                    onChange={(e) => gramajDegistir(u.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        gramajliEkle(u);
                      }
                    }}
                    className="w-full min-w-0 rounded px-1 py-1 text-sm bg-white disabled:bg-gray-100"
                  />
                  <button
                    type="button"
                    disabled={pending || stoktaYok}
                    onClick={() => gramajliEkle(u)}
                    className="shrink-0 bg-blue-400 text-white p-2 rounded text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 flex text-center items-center"
                  >
                    + Gr
                  </button>
                </div>
              </div>

            </div>


>>>>>>> 4ca4dd4b0184f1965a7df98ddca796fd002fd2df
          );
        })}

        {urunler.length === 0 && (
          <div className="col-span-auto text-gray-500 text-sm p-2">
            Satış ürünü yok. Ürünler sayfasından ekleyin.
          </div>
        )}
      </div>
    </div>
  );
}
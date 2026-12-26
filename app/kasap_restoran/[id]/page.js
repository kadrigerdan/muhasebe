import { notFound } from 'next/navigation';
import Link from 'next/link';
import { adisyonGetir } from '@/models/adisyonModel';
import { aktifKasaHesaplari } from '@/models/kasaModel';
import { query } from '@/database/db';
import UrunButonlari from '@/components/kasap_restoran/UrunButonlari';
import SiparisListesi from '@/components/kasap_restoran/SiparisListesi';

export const dynamic = 'force-dynamic';

export default async function SiparisSayfasi({ params }) {
  const p = await params;
  const id = Number(p.id);
  if (!id || Number.isNaN(id)) notFound();

  const adisyon = await adisyonGetir(id);
  if (!adisyon) notFound();
  if (adisyon.durum !== 'acik') {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-4">
        <div className="bg-yellow-100 text-yellow-800 p-4 rounded">
          Bu adisyon zaten kapatılmış.
        </div>
        <Link href="/kasap_restoran" className="text-blue-600 hover:underline">
          ← Restoran
        </Link>
      </div>
    );
  }

  const [urunler, kasaHesaplari] = await Promise.all([
    query(
      `SELECT u.id, u.urun_adi,u.satis_birimi, u.standart_gram, u.varsayilan_satis_fiyati,
      COALESCE(us.stok, 0) AS stok
         FROM urunler u
         LEFT JOIN depolar d ON LOWER(d.ad) LIKE '%kasap_restoran%'
         LEFT JOIN urun_stok us ON us.urun_id = u.id AND us.depo_id = d.id
        WHERE durum = 1 AND tip = 'satis_urunu'
        ORDER BY urun_adi`
    ),
    aktifKasaHesaplari(),
  ]);

  const acilisMs = adisyon.acilis_tarih
    ? new Date(adisyon.acilis_tarih).getTime()
    : NaN;
  const sure = Number.isNaN(acilisMs)
    ? 0
    : Math.max(0, Math.floor((Date.now() - acilisMs) / 60000));

  return (
    <div className="min-w-0 w-full px-3 sm:px-6 pt-4 space-y-6">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {adisyon.masa_ad}
            {adisyon.masa_tip === 'paket' && ' 🥡'}
            {adisyon.masa_tip === 'gelal' && ' 🛍️'}
            {adisyon.masa_tip === 'masa' && ' 🍽️'}
          </h1>
          <div className="text-sm text-gray-500">
            Adisyon #{String(adisyon.id)} • {sure} dk önce açıldı
          </div>
        </div>

        <div className="flex flex-wrap gap-6 items-center">
          <Link
            href={`/kasap_restoran/${adisyon.id}/yazdir`}
            className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm font-medium"
          >
            🖨️ Hesap Yazdır
          </Link>
          <Link
            href={`/kasap_restoran/${adisyon.id}/fis`}
            className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 text-sm font-medium"
          >
            🧾 Fiş (80mm)
          </Link>
          <a
            href="/mutfak"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-orange-600 text-white px-3 py-2 rounded hover:bg-orange-700 text-sm font-medium"
          >
            🍳 Mutfak Ekranı
          </a>
          <Link
            href="/kasap_restoran"
            className="bg-gray-200 text-gray-700 px-3 py-2 rounded hover:bg-gray-300 text-sm font-medium"
          >
            ← Masalar
          </Link>
        </div>
      </div>

      {/* İki Kolon */}
      <div className="grid grid-cols-1 w-full gap-2">
        <div>
          <UrunButonlari adisyonId={adisyon.id} urunler={urunler} />
        </div>
        <div>
          <SiparisListesi adisyon={adisyon} kasaHesaplari={kasaHesaplari} />
        </div>
      </div>
      {/* Sipariş listesinin altına mutfak linki */}
      <div className="pt-3 border-t mt-3">
        <a
          href="/mutfak"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full border-2 border-orange-400 text-orange-700 py-3 rounded-lg hover:bg-orange-50 font-medium"
        >
          🍳 Mutfak Ekranını Aç
          <span className="text-xs">(yeni sekme)</span>
        </a>
      </div>
    </div>
  );
}

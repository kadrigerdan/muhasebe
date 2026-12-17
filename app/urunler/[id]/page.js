import { notFound } from 'next/navigation';
import Link from 'next/link';
import { urunGetir, tumDepolar } from '@/models/urunModel';
import { query } from "@/database/db"
import { oturumAl } from '@/lib/auth';
import UrunForm from '@/components/urun/UrunForm';


export const dynamic = 'force-dynamic';

export default async function UrunDuzenlePage({ params }) {
  const oturum = await oturumAl();
  if (!oturum?.id) redirect('/giris');
  if (!['admin', 'muhasebe', 'depo'].includes(oturum.rol)) redirect('/');

  const { id } = await params;
  const [urun, depolar] = await Promise.all([
    urunGetir(Number(id)),
    tumDepolar(),
  ]);
  if (!id || Number.isNaN(id)) notFound();

  if (!urun) notFound();

  const stoklar = await query(
    `SELECT us.stok AS miktar, d.ad AS depo_adi
     FROM urun_stok us
     LEFT JOIN depolar d ON d.id = us.depo_id
     WHERE us.urun_id = ?`,
    [id]
  );

  const mevcut_stok = stoklar.reduce((t, s) =>
    t + Number(s.miktar ?? 0), 0);

  const initial = {
    ...urun,
    mevcut_stok,
    depolar: stoklar.map(s => ({
      depo_adi: s.depo_adi ?? '-',
      miktar: Number(s.miktar ?? 0),
    })),
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Ürün Düzenle — {urun.urun_adi}</h1>
        <Link href="/urunler" className="text-blue-600 hover:underline">
          ← Ürünler
        </Link>
      </div>
      <UrunForm initial={urun} depolar={depolar} />
    </div>
  );
}

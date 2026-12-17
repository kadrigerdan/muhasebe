import { redirect } from 'next/navigation';
import { oturumAl } from '@/lib/auth';
import Link from 'next/link';
import { tumUrunler } from '@/models/urunModel';
import UrunList from '@/components/urun/UrunList';

export const dynamic = 'force-dynamic';

export default async function UrunlerPage({ searchParams }) {
    const oturum = await oturumAl();
    if (!oturum?.id) redirect('/giris');
    if (!['admin'].includes(oturum.rol)) redirect('/');


    const { q, durum } = await searchParams;
    const urunler = await tumUrunler({
        arama: q || undefined,
        durum: durum === '1' ? 1 : durum === '0' ? 0 : undefined,
    });

    return (
        <main className="p-4 max-w-7xl mx-auto space-y-4">
            <form className="flex flex-wrap gap-2 items-center">
                <input
                    name="q" defaultValue={q ?? ''}
                    placeholder="Ürün ara..."
                    className="border rounded px-2 py-1 text-sm"
                />
                <select name="durum" defaultValue={durum ?? ''} className="border rounded px-2 py-1 text-sm">
                    <option value="">Tümü</option>
                    <option value="1">Aktif</option>
                    <option value="0">Pasif</option>
                </select>
                <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Filtrele</button>
                <Link
                    href="/urunler/yeni"
                    className="ml-auto bg-emerald-600 text-white px-3 py-1.5 rounded text-sm font-semibold hover:bg-emerald-700"
                >
                    + Yeni Ürün
                </Link>
            </form>

            <UrunList urunler={urunler} />
        </main>
    );
}
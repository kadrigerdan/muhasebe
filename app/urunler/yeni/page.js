import { redirect } from 'next/navigation';
import { oturumAl } from '@/lib/auth';
import Link from 'next/link';
import UrunForm from '@/components/urun/UrunForm';
import { tumDepolar } from '@/models/urunModel';

export default async function YeniUrunPage() {
    const oturum = await oturumAl();
    if (!oturum?.id) redirect('/giris');
    if (!['admin', 'muhasebe', 'depo'].includes(oturum.rol)) redirect('/');

    const depolar = await tumDepolar();
    return (
        <main className="p-6 max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold">Yeni Ürün</h1>
                <Link href="/urunler" className="text-blue-600 hover:underline">
                    ← Ürünler
                </Link>
            </div>
            <UrunForm depolar={depolar} />
        </main>
    );
}

import Link from 'next/link';
import { cariBakiyeListesi } from '@/models/cariModel';
import CariList from '@/components/cari/CariList';
import ExcelIndirButton from '@/components/ExcelIndirButton';
import { cariBakiyeleriExcelAction } from '@/actions/excelActions';
import { oturumAl } from '@/lib/auth';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CariListPage() {
  const oturum = await oturumAl();

  if (!oturum || !['admin', 'personel'].includes(oturum.rol)) {
    redirect('/');
  }

  const cariler = await cariBakiyeListesi();

  return (
    <div className="p-6 mx-2 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Cariler</h1>

        <div className="flex flex-wrap items-center justify-around gap-4">

          {oturum.rol === 'admin' && (
            <>
              <ExcelIndirButton action={cariBakiyeleriExcelAction}>
                📊 Excel İndir
              </ExcelIndirButton>

              <Link
                href="/cariler/yeni"
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                + Yeni Cari
              </Link>
            </>
          )}

          <Link
            href="/kasap_restoran"
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Kasap Restoran
          </Link>
        </div>
      </div>

      <CariList cariler={cariler} rol={oturum.rol} />
    </div>
  );
}

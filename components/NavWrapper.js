'use client';

import { usePathname } from 'next/navigation';
import Nav from './Nav';

const GIZLI_SAYFALAR = ['/kasap_restoran', '/mutfak', '/cariler'];

export default function NavWrapper({ kullanici }) {
  const path = usePathname();

  // Personel sadece kendi yetkili olduğu sayfalarda çalışır.
  const gizle =
    kullanici?.rol !== 'admin' &&
    GIZLI_SAYFALAR.some((p) => path === p || path.startsWith(`${p}/`));


  if (gizle) return null;

  return <Nav kullanici={kullanici} />;
}
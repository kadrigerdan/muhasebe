import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

export function sifreHashle(sifre) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(sifre), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function sifreDogrula(sifre, kayitli) {
  if (!kayitli || !kayitli.includes(':')) return false;
  const [salt, hash] = kayitli.split(':');
  const test = scryptSync(String(sifre), salt, 64).toString('hex');
  try {
    return timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
  } catch {
    return false;
  }
}
/** Türkçe büyük/küçük harf ve aksan farkı gözetmeden arama için metni sadeleştirir (İ/ı, Ş/ş ...). */
export function searchKey(value: string | null | undefined): string {
  return (value ?? '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}

/** "Mehmet Ali Demir" -> "MD": ilk ve son adın baş harfleri */
export function initialsOf(fullName: string | null | undefined): string {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toLocaleUpperCase('tr-TR');
}

/** TC kimlik no alanının altındaki uyarı, sorun yoksa null */
export function tcknError(tckn: string | null | undefined): string | null {
  if (!tckn) return 'TC kimlik numarasını yazın.';
  return tckn.length === 11 ? null : `11 hane olmalı, şu an ${tckn.length} hane.`;
}

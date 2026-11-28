import jsQR from 'jsqr';
import { QrisParsedInfo } from '../types';

interface TlvEntry {
  tag: string;
  value: string;
}

function parseTlv(input: string): TlvEntry[] {
  const entries: TlvEntry[] = [];
  let idx = 0;
  while (idx + 4 <= input.length) {
    const tag = input.slice(idx, idx + 2);
    const lenStr = input.slice(idx + 2, idx + 4);
    const len = Number.parseInt(lenStr, 10);
    if (Number.isNaN(len) || len < 0 || idx + 4 + len > input.length) {
      break;
    }
    const value = input.slice(idx + 4, idx + 4 + len);
    entries.push({ tag, value });
    idx += 4 + len;
  }
  return entries;
}

function verifyCrc16Ccitt(payload: string): boolean {
  const idx = payload.lastIndexOf('6304');
  if (idx === -1 || idx + 8 > payload.length) return false;
  const dataToHash = payload.slice(0, idx + 4);
  const expectedCrc = payload.slice(idx + 4, idx + 8).toUpperCase();

  let crc = 0xffff;
  for (let i = 0; i < dataToHash.length; i++) {
    crc ^= dataToHash.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  const computed = crc.toString(16).toUpperCase().padStart(4, '0');
  return computed === expectedCrc;
}

const KNOWN_ACQUIRERS: Record<string, string> = {
  'ID.CO.GOPAY.WWW': 'GoPay',
  'ID.DANA.WWW': 'DANA',
  'ID.CO.OVO.WWW': 'OVO',
  'ID.CO.SHOPEE.WWW': 'ShopeePay',
  'ID.LINKAJA.WWW': 'LinkAja',
  'COM.NOBUBANK.WWW': 'Nobu Bank',
  'ID.CO.BCA.WWW': 'BCA',
  'ID.CO.BRI.WWW': 'BRI',
  'ID.CO.BNI.WWW': 'BNI',
  'ID.CO.BANKMANDIRI.WWW': 'Mandiri',
  'ID.CO.CIMBNIAGA.WWW': 'CIMB Niaga',
  'ID.CO.PERMATA.WWW': 'Permata Bank',
  'ID.CO.BTN.WWW': 'BTN',
  'ID.CO.DANAMON.WWW': 'Danamon',
  'ID.CO.QRIS.WWW': 'QRIS Nasional',
  'COM.TELKOMSEL.WWW': 'Telkomsel',
  'ID.CO.PAYFAZZ.WWW': 'Payfazz',
  'ID.CO.FLIP.WWW': 'Flip',
  'COM.MIDTRANS.WWW': 'Midtrans',
  'COM.XENDIT.WWW': 'Xendit',
};

function formatAcquirerDomain(domain: string): string {
  const upper = domain.trim().toUpperCase();
  if (KNOWN_ACQUIRERS[upper]) return KNOWN_ACQUIRERS[upper];
  const cleaned = upper
    .replace(/^(ID\.CO\.|COM\.|ID\.|CO\.)/, '')
    .replace(/\.WWW$/, '');
  return cleaned || domain;
}

export function parseQrisPayload(rawPayload: string): QrisParsedInfo {
  const trimmed = rawPayload.trim();
  const entries = parseTlv(trimmed);

  let formatIndicator = '';
  let countryCode = '';
  let merchantName = '';
  let merchantCity = '';
  let nmid = '';
  let acquirer = '';

  for (const entry of entries) {
    if (entry.tag === '00') formatIndicator = entry.value;
    if (entry.tag === '58') countryCode = entry.value;
    if (entry.tag === '59') merchantName = entry.value.trim();
    if (entry.tag === '60') merchantCity = entry.value.trim();

    const tagNum = Number.parseInt(entry.tag, 10);
    if (tagNum >= 26 && tagNum <= 51) {
      const subEntries = parseTlv(entry.value);
      for (const sub of subEntries) {
        if (sub.tag === '00' && sub.value && !acquirer && entry.tag !== '51') {
          acquirer = formatAcquirerDomain(sub.value);
        }
        if (entry.tag === '51') {
          if (sub.tag === '02' && sub.value) {
            nmid = sub.value.trim();
          }
          if (sub.tag === '00' && sub.value && !acquirer) {
            acquirer = formatAcquirerDomain(sub.value);
          }
        }
      }
    }
  }

  const crcOk = verifyCrc16Ccitt(trimmed);
  const isValidQris =
    formatIndicator === '01' &&
    (countryCode.toUpperCase() === 'ID' || Boolean(nmid) || crcOk);

  return {
    rawPayload: trimmed,
    isValidQris,
    merchantName: merchantName || undefined,
    merchantCity: merchantCity || undefined,
    nmid: nmid || undefined,
    acquirer: acquirer || undefined,
    scannedAt: Date.now(),
  };
}

export function decodeQrFromCanvas(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return code?.data?.trim() || null;
}

export async function decodeQrFromImageDataUrl(
  dataUrl: string
): Promise<QrisParsedInfo | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      const maxDim = 1000;
      let { width, height } = img;
      if (width > height && width > maxDim) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else if (height > maxDim) {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const raw = decodeQrFromCanvas(canvas);
      resolve(raw ? parseQrisPayload(raw) : null);
    };
    img.src = dataUrl;
  });
}

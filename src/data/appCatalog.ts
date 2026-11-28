import { AppCatalogItem } from '../types';

export const APP_CATALOG: AppCatalogItem[] = [
  // STREAMING APP
  {
    name: 'Youku',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '3 bulan', priceLabel: '25k' },
          { duration: '1 tahun', priceLabel: '45k' },
        ],
      },
    ],
  },
  {
    name: 'HBO Max',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Standar 5U',
        items: [
          { duration: '1 hari', priceLabel: '4k' },
          { duration: '3 hari', priceLabel: '8k' },
          { duration: '7 hari', priceLabel: '10k' },
          { duration: '1 bulan', priceLabel: '20k' },
        ],
      },
      {
        planName: 'Ultimate 4U Anlim',
        items: [
          { duration: '1 hari', priceLabel: '8k' },
          { duration: '3 hari', priceLabel: '16k' },
          { duration: '7 hari', priceLabel: '22k' },
          { duration: '1 bulan', priceLabel: '45k' },
        ],
      },
      {
        planName: 'Ultimate 8U',
        items: [
          { duration: '1 hari', priceLabel: '6k' },
          { duration: '3 hari', priceLabel: '12k' },
          { duration: '7 hari', priceLabel: '18k' },
          { duration: '1 bulan', priceLabel: '28k' },
        ],
      },
    ],
  },
  {
    name: 'Viki Plus',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '60k' },
        ],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '40k' }],
      },
    ],
  },
  {
    name: 'Dramabox',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 bulan', priceLabel: '25k' }],
      },
    ],
  },
  {
    name: 'Prime Video',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing 4U',
        items: [
          { duration: '1 hari', priceLabel: '4k' },
          { duration: '3 hari', priceLabel: '8k' },
          { duration: '7 hari', priceLabel: '12k' },
          { duration: '1 bulan', priceLabel: '15k' },
        ],
      },
      {
        planName: 'Sharing 3U',
        items: [{ duration: '1 bulan', priceLabel: '20k' }],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '35k' }],
      },
    ],
  },
  {
    name: 'Viu',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Private',
        items: [
          { duration: '1 hari', priceLabel: '3k' },
          { duration: '3 hari', priceLabel: '6k' },
          { duration: '7 hari', priceLabel: '10k' },
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '2 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '25k' },
          { duration: '6 bulan', priceLabel: '30k' },
          { duration: '1 tahun', priceLabel: '40k' },
          { duration: 'Lifetime', priceLabel: '55k' },
        ],
      },
    ],
  },
  {
    name: 'iQIYI',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Premium 8U',
        items: [
          { duration: '1 hari', priceLabel: '6k' },
          { duration: '3 hari', priceLabel: '9k' },
          { duration: '7 hari', priceLabel: '12k' },
          { duration: '1 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '30k' },
          { duration: '1 tahun', priceLabel: '40k' },
        ],
      },
      {
        planName: 'Sharing 4U',
        items: [{ duration: '1 bulan', priceLabel: '30k' }],
      },
    ],
  },
  {
    name: 'Netflix',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Premium 1P1U',
        items: [
          { duration: '1 hari', priceLabel: '6k' },
          { duration: '3 hari', priceLabel: '12k' },
          { duration: '7 hari', priceLabel: '18k' },
          { duration: '1 bulan', priceLabel: '45k' },
        ],
      },
      {
        planName: 'Premium 1P2U',
        items: [
          { duration: '1 hari', priceLabel: '4k' },
          { duration: '3 hari', priceLabel: '10k' },
          { duration: '7 hari', priceLabel: '14k' },
          { duration: '1 bulan', priceLabel: '30k' },
        ],
      },
      {
        planName: 'Semi Private',
        items: [{ duration: '1 bulan', priceLabel: '55k' }],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '200k' }],
      },
    ],
  },
  {
    name: 'MovieBox',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing Andro',
        items: [
          { duration: '1 bulan', priceLabel: '6k' },
          { duration: '2 bulan', priceLabel: '11k' },
          { duration: '3 bulan', priceLabel: '17k' },
        ],
      },
      {
        planName: 'Sharing iOS',
        items: [
          { duration: '1 bulan', priceLabel: '13k' },
          { duration: '2 bulan', priceLabel: '25k' },
        ],
      },
    ],
  },
  {
    name: 'WeTV',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing 6U',
        items: [
          { duration: '1 hari', priceLabel: '5k' },
          { duration: '3 hari', priceLabel: '7k' },
          { duration: '7 hari', priceLabel: '10k' },
          { duration: '1 bulan', priceLabel: '14k' },
        ],
      },
      {
        planName: 'Sharing 3U',
        items: [{ duration: '1 bulan', priceLabel: '25k' }],
      },
    ],
  },
  {
    name: 'Vidio Platinum',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Private TV',
        items: [
          { duration: '1 hari', priceLabel: '8k' },
          { duration: '3 hari', priceLabel: '12k' },
          { duration: '7 hari', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '35k' },
        ],
      },
      {
        planName: 'Private Mobile',
        items: [
          { duration: '1 hari', priceLabel: '10k' },
          { duration: '3 hari', priceLabel: '15k' },
          { duration: '7 hari', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '40k' },
        ],
      },
      {
        planName: 'Private Alldev',
        items: [
          { duration: '1 hari', priceLabel: '12k' },
          { duration: '3 hari', priceLabel: '18k' },
          { duration: '7 hari', priceLabel: '25k' },
          { duration: '1 bulan', priceLabel: '55k' },
        ],
      },
    ],
  },
  {
    name: 'RCTI+',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 bulan', priceLabel: '30k' }],
      },
      {
        planName: 'Private',
        items: [
          { duration: '1 minggu', priceLabel: '24k' },
          { duration: '1 bulan', priceLabel: '35k' },
        ],
      },
    ],
  },
  {
    name: 'Loklok',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing 4U Basic',
        items: [
          { duration: '1 hari', priceLabel: '5k' },
          { duration: '3 hari', priceLabel: '10k' },
          { duration: '7 hari', priceLabel: '15k' },
          { duration: '1 bulan', priceLabel: '25k' },
        ],
      },
      {
        planName: 'Private Basic',
        items: [{ duration: '1 bulan', priceLabel: '60k' }],
      },
      {
        planName: 'Sharing Std 5U',
        items: [{ duration: '1 bulan', priceLabel: '30k' }],
      },
    ],
    notes:
      'BASIC hanya bisa login HP/Tab/PC dan tidak bisa nonton short video. STANDAR bisa login HP/Tab/PC/TV dan bisa nonton short video.',
  },
  {
    name: 'Disney+ Hotstar',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing 8U (1P2U)',
        items: [
          { duration: '1 hari', priceLabel: '5k' },
          { duration: '3 hari', priceLabel: '12k' },
          { duration: '5 hari', priceLabel: '15k' },
          { duration: '1 minggu', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '35k' },
        ],
      },
      {
        planName: 'Sharing Premium 4U (1P1U)',
        items: [
          { duration: '1 hari', priceLabel: '10k' },
          { duration: '3 hari', priceLabel: '16k' },
          { duration: '5 hari', priceLabel: '20k' },
          { duration: '1 minggu', priceLabel: '25k' },
          { duration: '1 bulan', priceLabel: '60k' },
        ],
      },
    ],
  },
  {
    name: 'Bstation',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '3 bulan', priceLabel: '25k' },
          { duration: '1 tahun', priceLabel: '45k' },
        ],
      },
    ],
  },
  {
    name: 'Vision+',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Vision Sport+Bein (2U)',
        items: [
          { duration: '1 hari', priceLabel: '8k' },
          { duration: '3 hari', priceLabel: '12k' },
          { duration: '7 hari', priceLabel: '15k' },
          { duration: '1 bulan', priceLabel: '25k' },
        ],
      },
      {
        planName: 'Private',
        items: [
          { duration: '1 hari', priceLabel: '10k' },
          { duration: '3 hari', priceLabel: '15k' },
          { duration: '7 hari', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '30k' },
        ],
      },
    ],
  },
  {
    name: 'Crunchyroll',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '30k' },
          { duration: '1 tahun', priceLabel: '40k' },
        ],
      },
    ],
  },
  {
    name: 'Melolo',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 bulan', priceLabel: '20k' }],
      },
    ],
  },
  {
    name: 'Catchplay',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '10k' },
          { duration: '3 bulan', priceLabel: '25k' },
          { duration: '1 tahun', priceLabel: '30k' },
        ],
      },
    ],
  },
  {
    name: 'GagaOOLala',
    category: 'Streaming App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 bulan', priceLabel: '20k' }],
      },
    ],
  },

  // MUSIC APP
  {
    name: 'YouTube Premium',
    category: 'Music App',
    plans: [
      {
        planName: 'Famplan (Invite)',
        items: [
          { duration: '1 bulan', priceLabel: '10k' },
          { duration: '2 bulan', priceLabel: '18k' },
          { duration: '3 bulan', priceLabel: '26k' },
          { duration: '4 bulan', priceLabel: '32k' },
          { duration: '6 bulan', priceLabel: '40k' },
        ],
      },
      {
        planName: 'Mixplan',
        items: [{ duration: '3 bulan', priceLabel: '40k' }],
      },
      {
        planName: 'Indplan No Renew',
        items: [
          { duration: '1 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '60k' },
        ],
      },
    ],
    notes:
      'Indplan: email cust wajib fresh, 3 bulan only acc seller. Famplan: hanya bisa di-invite 2x dalam 1 tahun. Mixplan = Indplan + Famplan.',
  },
  {
    name: 'Spotify',
    category: 'Music App',
    plans: [
      {
        planName: 'Spotify Famplan',
        items: [
          { duration: '1 hari', priceLabel: '6k' },
          { duration: '3 hari', priceLabel: '10k' },
          { duration: '7 hari', priceLabel: '18k' },
          { duration: '1 bulan', priceLabel: '25k' },
          { duration: '2 bulan', priceLabel: '50k' },
        ],
      },
      {
        planName: 'Spotify Indplan',
        items: [
          { duration: '1 bulan', priceLabel: '35k' },
          { duration: '2 bulan', priceLabel: '55k' },
        ],
      },
    ],
    notes:
      'Jika terjadi backfree 2x atau sudah digaransi hampir 2x lalu backfree lagi, opsinya hanya move ke apk lain dan tidak bisa refund.',
  },
  {
    name: 'Apple Music',
    category: 'Music App',
    plans: [
      {
        planName: 'Famplan',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '2 bulan', priceLabel: '25k' },
        ],
      },
      {
        planName: 'Indplan',
        items: [{ duration: '1 bulan', priceLabel: '15k' }],
      },
    ],
  },

  // EDITING APP
  {
    name: 'Lightroom',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 tahun', priceLabel: '40k' }],
      },
    ],
  },
  {
    name: 'DazzCam iOS',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: 'Lifetime', priceLabel: '30k' }],
      },
    ],
  },
  {
    name: 'PicsArt',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '2 bulan', priceLabel: '20k' },
          { duration: '3 bulan', priceLabel: '25k' },
        ],
      },
      {
        planName: 'Private',
        items: [
          { duration: '1 minggu', priceLabel: '7k' },
          { duration: '1 bulan', priceLabel: '25k' },
          { duration: '2 bulan', priceLabel: '30k' },
          { duration: '3 bulan', priceLabel: '35k' },
        ],
      },
    ],
  },
  {
    name: 'Meitu',
    category: 'Editing App',
    plans: [
      {
        planName: 'Private',
        items: [
          { duration: '7 hari', priceLabel: '15k' },
          { duration: '14 hari', priceLabel: '25k' },
          { duration: '1 bulan', priceLabel: '45k' },
        ],
      },
    ],
  },
  {
    name: 'InShot',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 tahun', priceLabel: '40k' }],
      },
    ],
  },
  {
    name: 'VSCO',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 tahun', priceLabel: '35k' }],
      },
    ],
  },
  {
    name: 'Canva Pro',
    category: 'Editing App',
    plans: [
      {
        planName: 'Member',
        items: [
          { duration: '1 hari', priceLabel: '3k' },
          { duration: '2 hari', priceLabel: '4k' },
          { duration: '3 hari', priceLabel: '5k' },
          { duration: '5 hari', priceLabel: '6k' },
          { duration: '7 hari', priceLabel: '7k' },
          { duration: '1 bulan', priceLabel: '12k' },
          { duration: '2 bulan', priceLabel: '14k' },
          { duration: '3 bulan', priceLabel: '17k' },
          { duration: '4 bulan', priceLabel: '20k' },
          { duration: '5 bulan', priceLabel: '24k' },
          { duration: '6 bulan', priceLabel: '27k' },
          { duration: '1 tahun (gar 6 bln)', priceLabel: '35k' },
          { duration: '1 tahun (fullgar)', priceLabel: '40k' },
        ],
      },
      {
        planName: 'Lifetime (tidak bisa designer)',
        items: [
          { duration: 'Garansi 6 bulan', priceLabel: '34k' },
          { duration: 'Garansi 12 bulan', priceLabel: '40k' },
        ],
      },
    ],
    notes: 'Canva designer +1k (harian) / +2k (bulanan).',
  },
  {
    name: 'OldRoll',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: 'Lifetime', priceLabel: '30k' }],
      },
    ],
  },
  {
    name: 'CapCut Pro',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing 3U (Mobile Only)',
        items: [
          { duration: '1 hari', priceLabel: '5k' },
          { duration: '3 hari', priceLabel: '10k' },
          { duration: '1 minggu', priceLabel: '15k' },
          { duration: '1 bulan', priceLabel: '33k' },
        ],
      },
      {
        planName: 'Sharing 2U',
        items: [
          { duration: '1 hari', priceLabel: '7k' },
          { duration: '3 hari', priceLabel: '15k' },
          { duration: '1 minggu', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '43k' },
        ],
      },
      {
        planName: 'Private',
        items: [
          { duration: '1 hari', priceLabel: '10k' },
          { duration: '3 hari', priceLabel: '18k' },
          { duration: '1 minggu', priceLabel: '25k' },
          { duration: '1 bulan', priceLabel: '55k' },
        ],
      },
    ],
  },
  {
    name: 'Alight Motion',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing (Opsi 1)',
        items: [
          { duration: '1 bulan', priceLabel: '10k' },
          { duration: '3 bulan', priceLabel: '20k' },
          { duration: '6 bulan', priceLabel: '25k' },
          { duration: '1 tahun', priceLabel: '30k' },
        ],
      },
      {
        planName: 'Sharing (Opsi 2)',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '3 bulan', priceLabel: '30k' },
          { duration: '6 bulan', priceLabel: '35k' },
          { duration: '1 tahun', priceLabel: '40k' },
        ],
      },
    ],
    notes: 'Device Android +2k.',
  },
  {
    name: 'Procreate',
    category: 'Editing App',
    plans: [
      {
        planName: 'iPhone',
        items: [{ duration: 'Lifetime', priceLabel: '30k' }],
      },
      {
        planName: 'iPad',
        items: [{ duration: 'Lifetime', priceLabel: '35k' }],
      },
    ],
  },
  {
    name: 'Remini iOS',
    category: 'Editing App',
    plans: [
      {
        planName: 'iOS',
        items: [{ duration: '1 tahun', priceLabel: '40k' }],
      },
    ],
  },
  {
    name: 'Kilonotes',
    category: 'Editing App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: 'Lifetime', priceLabel: '35k' }],
      },
    ],
  },
  {
    name: 'iFake',
    category: 'Editing App',
    plans: [
      {
        planName: 'iOS',
        items: [{ duration: 'Lifetime', priceLabel: '20k' }],
      },
      {
        planName: 'Android',
        items: [{ duration: 'Lifetime', priceLabel: '25k' }],
      },
    ],
  },
  {
    name: 'Wink',
    category: 'Editing App',
    plans: [
      {
        planName: 'iOS',
        items: [{ duration: '7 hari', priceLabel: '25k' }],
      },
      {
        planName: 'Android',
        items: [{ duration: '7 hari', priceLabel: '25k' }],
      },
    ],
  },

  // EDU APP
  {
    name: 'iLovePDF',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '1 tahun', priceLabel: '35k' },
        ],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '35k' }],
      },
    ],
  },
  {
    name: 'GoodNotes',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: 'Lifetime (gar 6 bulan)', priceLabel: '30k' }],
      },
    ],
  },
  {
    name: 'DeepL',
    category: 'Edu App',
    plans: [
      {
        planName: 'Private',
        items: [
          { duration: '7 hari', priceLabel: '20k' },
          { duration: '14 hari', priceLabel: '30k' },
        ],
      },
    ],
  },
  {
    name: 'Zoom',
    category: 'Edu App',
    plans: [
      {
        planName: 'Private',
        items: [
          { duration: '14 hari', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '30k' },
        ],
      },
    ],
  },
  {
    name: 'CamScanner',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '6 bulan', priceLabel: '20k' },
          { duration: '1 tahun', priceLabel: '40k' },
        ],
      },
    ],
  },
  {
    name: 'QuillBot',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 hari', priceLabel: '10k' },
          { duration: '3 hari', priceLabel: '15k' },
          { duration: '7 hari', priceLabel: '20k' },
          { duration: '1 bulan', priceLabel: '30k' },
        ],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '70k' }],
      },
    ],
  },
  {
    name: 'Grammarly',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [{ duration: '1 bulan', priceLabel: '20k' }],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '55k' }],
      },
    ],
  },
  {
    name: 'ibisPaint iOS',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '6 bulan', priceLabel: '30k' },
          { duration: '1 tahun (fullgar)', priceLabel: '40k' },
        ],
      },
    ],
  },
  {
    name: 'ChatGPT',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing 5U · Plan Go',
        items: [
          { duration: '1 hari', priceLabel: '6k' },
          { duration: '3 hari', priceLabel: '10k' },
          { duration: '5 hari', priceLabel: '13k' },
          { duration: '7 hari', priceLabel: '15k' },
          { duration: '1 bulan', priceLabel: '40k' },
        ],
      },
      {
        planName: 'Sharing 8U · Plan Plus',
        items: [{ duration: '1 bulan', priceLabel: '50k' }],
      },
      {
        planName: 'Private · Plan Go',
        items: [
          { duration: '1 bulan (fullgar)', priceLabel: '110k' },
          { duration: '1 bulan (nogar)', priceLabel: '80k' },
        ],
      },
      {
        planName: 'Private · Plan Plus',
        items: [
          { duration: '1 bulan (fullgar)', priceLabel: '200k' },
          { duration: '1 bulan (nogar)', priceLabel: '170k' },
        ],
      },
    ],
  },
  {
    name: 'MS 365',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '10k' },
          { duration: '3 bulan', priceLabel: '25k' },
          { duration: '6 bulan', priceLabel: '55k' },
        ],
      },
    ],
  },
  {
    name: 'Duolingo Super',
    category: 'Edu App',
    plans: [
      {
        planName: 'Famplan',
        items: [
          { duration: '7 hari', priceLabel: '15k' },
          { duration: '1 bulan', priceLabel: '20k' },
        ],
      },
      {
        planName: 'Head',
        items: [{ duration: '14 hari', priceLabel: '20k' }],
      },
    ],
  },
  {
    name: 'Claude Pro',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing 3U',
        items: [
          { duration: '1 hari', priceLabel: '40k' },
          { duration: '3 hari', priceLabel: '60k' },
          { duration: '7 hari', priceLabel: '80k' },
          { duration: '1 bulan', priceLabel: '170k' },
        ],
      },
      {
        planName: 'Sharing 5U',
        items: [
          { duration: '1 hari', priceLabel: '35k' },
          { duration: '3 hari', priceLabel: '50k' },
          { duration: '7 hari', priceLabel: '70k' },
          { duration: '1 bulan', priceLabel: '150k' },
        ],
      },
      {
        planName: 'Private',
        items: [
          { duration: '1 hari', priceLabel: '50k' },
          { duration: '3 hari', priceLabel: '100k' },
          { duration: '7 hari', priceLabel: '125k' },
          { duration: '1 bulan', priceLabel: '175k' },
        ],
      },
    ],
  },
  {
    name: 'Gemini',
    category: 'Edu App',
    plans: [
      {
        planName: 'Famplan',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '2 bulan', priceLabel: '25k' },
          { duration: '3 bulan', priceLabel: '35k' },
          { duration: '4 bulan', priceLabel: '45k' },
          { duration: '1 tahun', priceLabel: '55k' },
        ],
      },
    ],
  },
  {
    name: 'Perplexity AI',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing 8U',
        items: [
          { duration: '7 hari', priceLabel: '23k' },
          { duration: '1 bulan', priceLabel: '40k' },
        ],
      },
    ],
  },
  {
    name: 'WPS Office',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '20k' },
          { duration: '1 tahun', priceLabel: '30k' },
        ],
      },
    ],
  },
  {
    name: 'Scribd',
    category: 'Edu App',
    plans: [
      {
        planName: 'Sharing 3U',
        items: [{ duration: '1 bulan', priceLabel: '15k' }],
      },
      {
        planName: 'Private',
        items: [{ duration: '1 bulan', priceLabel: '35k' }],
      },
    ],
  },

  // CEKI & LAIN-LAIN
  {
    name: 'Wattpad',
    category: 'Ceki & Lain-lain',
    plans: [
      {
        planName: 'Sharing',
        items: [
          { duration: '1 bulan', priceLabel: '15k' },
          { duration: '1 tahun', priceLabel: '35k' },
        ],
      },
    ],
  },
  {
    name: 'GetContact',
    category: 'Ceki & Lain-lain',
    plans: [
      {
        planName: 'APK Premium',
        items: [{ duration: '1 bulan', priceLabel: '15k' }],
      },
      {
        planName: 'Jasa Cek (tidak bisa inrush)',
        items: [
          { duration: '1x cek', priceLabel: '1k' },
          { duration: '2x cek', priceLabel: '2k' },
        ],
      },
    ],
  },
  {
    name: 'Cek Turnitin',
    category: 'Ceki & Lain-lain',
    plans: [
      {
        planName: 'Tampilan Lama',
        items: [
          { duration: 'Standar', priceLabel: '10k' },
          { duration: '>100 hal', priceLabel: '+500p' },
          { duration: '>200 hal', priceLabel: '+1k' },
        ],
      },
      {
        planName: 'Tampilan Baru',
        items: [
          { duration: 'Standar', priceLabel: '12k' },
          { duration: '>100 hal', priceLabel: '+500p' },
          { duration: '>200 hal', priceLabel: '+1k' },
        ],
      },
    ],
  },
  {
    name: 'Cek AI',
    category: 'Ceki & Lain-lain',
    plans: [
      {
        planName: 'By GPTZero',
        items: [
          { duration: '250 - 50k karakter', priceLabel: '5k' },
          { duration: '50k - 100k karakter', priceLabel: '7k' },
          { duration: '100k - 150k karakter', priceLabel: '10k' },
        ],
      },
      {
        planName: 'By QuillBot',
        items: [{ duration: '1x Check', priceLabel: '5k' }],
      },
    ],
  },
];

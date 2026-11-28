import React, { useMemo, useState } from 'react';
import {
  ArcElement,
  Chart as ChartJS,
  ChartData,
  ChartOptions,
  Legend,
  Tooltip,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { Offer } from '../types';

ChartJS.register(ArcElement, Tooltip, Legend);

interface OfferPieChartProps {
  offers: Offer[];
  onSelectApp?: (appName: string) => void;
}

type ChartMode = 'apps' | 'accountTypes';

interface SliceData {
  label: string;
  count: number;
  percentage: number;
  color: string;
  isAggregate?: boolean;
}

const CHART_COLORS = [
  '#7A284A', // Cherry Maroon
  '#ECA9C4', // Rose Pink
  '#6CAEE0', // Soft Baby Blue
  '#F2C94C', // Butter Gold
  '#B66581', // Dusty Rose
  '#D9C7D0', // Neutral muted (Lainnya)
];

export const OfferPieChart: React.FC<OfferPieChartProps> = ({ offers, onSelectApp }) => {
  const [mode, setMode] = useState<ChartMode>('apps');

  const slices = useMemo<SliceData[]>(() => {
    if (offers.length === 0) return [];

    const counts = new Map<string, { label: string; count: number }>();
    for (const offer of offers) {
      const raw = (mode === 'apps' ? offer.appName : offer.accountType).trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label: raw, count: 1 });
      }
    }

    const sorted = Array.from(counts.values()).sort((a, b) => b.count - a.count);
    const total = offers.length;
    const maxSlices = 5;

    const top = sorted.slice(0, maxSlices);
    const rest = sorted.slice(maxSlices);
    const restSum = rest.reduce((acc, item) => acc + item.count, 0);

    const mapped: SliceData[] = top.map((item, idx) => ({
      label: item.label,
      count: item.count,
      percentage: Math.round((item.count / total) * 100),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }));

    if (restSum > 0) {
      mapped.push({
        label: 'Lainnya',
        count: restSum,
        percentage: Math.round((restSum / total) * 100),
        color: CHART_COLORS[5],
        isAggregate: true,
      });
    }

    return mapped;
  }, [offers, mode]);

  const chartData = useMemo<ChartData<'doughnut'>>(
    () => ({
      labels: slices.map((s) => s.label),
      datasets: [
        {
          data: slices.map((s) => s.count),
          backgroundColor: slices.map((s) => s.color),
          borderColor: '#FFFFFF',
          borderWidth: 2,
          hoverOffset: 8,
        },
      ],
    }),
    [slices]
  );

  const chartOptions = useMemo<ChartOptions<'doughnut'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: true,
      cutout: '62%',
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: '#352630',
          titleColor: '#FFFBF7',
          bodyColor: '#F8DDE8',
          padding: 10,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: (ctx) => {
              const idx = ctx.dataIndex;
              const slice = slices[idx];
              if (!slice) return '';
              return ` ${slice.count} penawaran (${slice.percentage}%)`;
            },
          },
        },
      },
      onClick: (_event, elements) => {
        if (mode !== 'apps' || !onSelectApp || elements.length === 0) return;
        const idx = elements[0].index;
        const slice = slices[idx];
        if (slice && !slice.isAggregate) {
          onSelectApp(slice.label);
        }
      },
      onHover: (event, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (!target) return;
        if (mode === 'apps' && elements.length > 0) {
          const slice = slices[elements[0].index];
          target.style.cursor = slice && !slice.isAggregate ? 'pointer' : 'default';
        } else {
          target.style.cursor = 'default';
        }
      },
    }),
    [mode, onSelectApp, slices]
  );

  return (
    <section
      aria-label="Distribusi penawaran"
      className="p-6 rounded-2xl bg-white border border-[#EFE1E7] shadow-[0_4px_18px_-6px_rgba(122,40,74,0.05)] space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#7A284A]">
            Distribusi Penawaran
          </h2>
          <p className="text-xs text-[#755F6D] mt-0.5">
            {mode === 'apps'
              ? 'Aplikasi yang paling banyak ditawarkan di seluruh database'
              : 'Sebaran jenis akun di seluruh penawaran supplier'}
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F8DDE8]/45 border border-[#EFE1E7] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('apps')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'apps'
                ? 'bg-white text-[#7A284A] shadow-xs'
                : 'text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            Aplikasi Terbanyak
          </button>
          <button
            type="button"
            onClick={() => setMode('accountTypes')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'accountTypes'
                ? 'bg-white text-[#7A284A] shadow-xs'
                : 'text-[#755F6D] hover:text-[#352630]'
            }`}
          >
            Jenis Akun
          </button>
        </div>
      </div>

      {offers.length === 0 || slices.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#755F6D]">
          Belum ada penawaran untuk ditampilkan dalam grafik.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Chart.js Doughnut Canvas */}
          <div className="md:col-span-5 flex items-center justify-center">
            <div className="relative w-52 h-52">
              <Doughnut data={chartData} options={chartOptions} />

              {/* Center Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
                <span className="font-display text-2xl font-bold text-[#352630] tabular-nums leading-none">
                  {offers.length}
                </span>
                <span className="text-[11px] font-medium text-[#755F6D] mt-1">
                  Total Penawaran
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Legend */}
          <div className="md:col-span-7 divide-y divide-[#EFE1E7] border border-[#EFE1E7] rounded-2xl overflow-hidden">
            {slices.map((slice) => {
              const canClick = mode === 'apps' && !slice.isAggregate && onSelectApp;
              return (
                <div
                  key={slice.label}
                  onClick={() => {
                    if (canClick) onSelectApp(slice.label);
                  }}
                  className={`px-4 py-3 flex items-center justify-between gap-3 bg-white transition-colors ${
                    canClick ? 'hover:bg-[#F8DDE8]/30 cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-sm font-medium text-[#352630] truncate">
                      {slice.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs shrink-0 tabular-nums">
                    <span className="font-mono font-semibold text-[#352630]">
                      {slice.count} penawaran
                    </span>
                    <span className="text-[#755F6D] w-9 text-right">
                      {slice.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

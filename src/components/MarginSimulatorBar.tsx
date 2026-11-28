import React, { useState } from 'react';
import { Calculator, Check, Copy, Download, Sparkles } from 'lucide-react';
import { MarginConfig } from '../utils/storage';

interface MarginSimulatorBarProps {
  marginConfig: MarginConfig;
  onMarginConfigChange: (next: MarginConfig) => void;
  totalExportCount: number;
  onExportCsv: () => void;
  onCopyPricelist: () => Promise<boolean>;
  onApplyMarginToOffers?: () => Promise<void> | void;
  applyButtonLabel?: string;
  applyBusy?: boolean;
}

const PERCENT_PRESETS = [10, 15, 20, 25, 30, 50];

export const MarginSimulatorBar: React.FC<MarginSimulatorBarProps> = ({
  marginConfig,
  onMarginConfigChange,
  totalExportCount,
  onExportCsv,
  onCopyPricelist,
  onApplyMarginToOffers,
  applyButtonLabel,
  applyBusy = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyPricelist();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="p-3.5 rounded-2xl bg-white border border-[#EFE1E7] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#7A284A] shrink-0" />
            <span className="text-xs font-bold text-[#352630] whitespace-nowrap">
              Kalkulator Margin
            </span>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <button
              type="button"
              role="switch"
              aria-checked={marginConfig.enabled}
              aria-label="Hitung otomatis saran harga jual dari harga modal"
              onClick={() =>
                onMarginConfigChange({ ...marginConfig, enabled: !marginConfig.enabled })
              }
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                marginConfig.enabled ? 'bg-[#7A284A]' : 'bg-[#DFC7D2]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  marginConfig.enabled ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
            <span className="text-xs font-semibold text-[#7A284A] whitespace-nowrap">
              Otomatis hitung saran Harga Jual
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={totalExportCount === 0}
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#352630] bg-[#FFFBF7] hover:bg-[#F8DDE8]/60 border border-[#EFE1E7] rounded-xl transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#1C5480]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#7A284A]" />
            )}
            <span>{copied ? 'Tersalin!' : 'Salin Pricelist'}</span>
          </button>

          <button
            type="button"
            disabled={totalExportCount === 0}
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1C5480] bg-[#DCEEFF] hover:bg-[#DCEEFF]/80 border border-[#B6D9FA] rounded-xl transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="tabular-nums">Export CSV ({totalExportCount})</span>
          </button>
        </div>
      </div>

      {marginConfig.enabled && (
        <div className="pt-2.5 border-t border-[#EFE1E7] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-xl bg-[#FFFBF7] border border-[#EFE1E7] p-0.5">
              <button
                type="button"
                onClick={() =>
                  onMarginConfigChange({
                    ...marginConfig,
                    mode: 'percent',
                    value: marginConfig.mode === 'nominal' ? 25 : marginConfig.value,
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  marginConfig.mode === 'percent'
                    ? 'bg-[#7A284A] text-white'
                    : 'text-[#755F6D] hover:text-[#352630]'
                }`}
              >
                + Persen (%)
              </button>
              <button
                type="button"
                onClick={() =>
                  onMarginConfigChange({
                    ...marginConfig,
                    mode: 'nominal',
                    value: marginConfig.mode === 'percent' ? 5000 : marginConfig.value,
                  })
                }
                className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  marginConfig.mode === 'nominal'
                    ? 'bg-[#7A284A] text-white'
                    : 'text-[#755F6D] hover:text-[#352630]'
                }`}
              >
                + Nominal (Rp)
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl focus-within:border-[#7A284A]">
              <span className="text-[#755F6D] font-semibold">
                {marginConfig.mode === 'nominal' ? '+ Rp' : 'Markup'}
              </span>
              <input
                type="number"
                min={0}
                max={marginConfig.mode === 'percent' ? 1000 : undefined}
                step={marginConfig.mode === 'nominal' ? 500 : 1}
                value={marginConfig.value}
                onChange={(e) =>
                  onMarginConfigChange({
                    ...marginConfig,
                    value: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                aria-label="Nilai markup simulasi"
                className="w-16 bg-transparent font-mono font-bold text-[#7A284A] tabular-nums focus:outline-none text-right"
              />
              {marginConfig.mode === 'percent' && (
                <span className="text-[#755F6D] font-semibold">%</span>
              )}
            </div>

            {marginConfig.mode === 'percent' && (
              <div className="flex flex-wrap items-center gap-1">
                {PERCENT_PRESETS.map((pct) => {
                  const active = marginConfig.value === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        onMarginConfigChange({
                          ...marginConfig,
                          mode: 'percent',
                          value: pct,
                        })
                      }
                      className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                        active
                          ? 'bg-[#7A284A] text-white border-[#7A284A]'
                          : 'bg-[#FFFBF7] text-[#755F6D] border-[#EFE1E7] hover:border-[#ECA9C4] hover:text-[#7A284A]'
                      }`}
                    >
                      +{pct}%
                    </button>
                  );
                })}
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 text-[#755F6D]">
              <span>Bulatkan:</span>
              <select
                aria-label="Pembulatan harga jual"
                value={marginConfig.rounding}
                onChange={(e) =>
                  onMarginConfigChange({
                    ...marginConfig,
                    rounding: e.target.value as MarginConfig['rounding'],
                  })
                }
                className="px-2.5 py-1.5 text-xs font-semibold bg-[#FFFBF7] border border-[#EFE1E7] rounded-xl text-[#352630] focus:outline-none cursor-pointer"
              >
                <option value="none">Tepat</option>
                <option value="500">Rp 500</option>
                <option value="1000">Rp 1.000</option>
              </select>
            </div>
          </div>

          {onApplyMarginToOffers && marginConfig.mode === 'percent' && totalExportCount > 0 && (
            <button
              type="button"
              disabled={applyBusy}
              onClick={() => void onApplyMarginToOffers()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#7A284A] hover:bg-[#611E3A] rounded-xl transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{applyButtonLabel || 'Simpan Saran ke Daftar'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

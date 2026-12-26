import { Clock, Megaphone, Power } from 'lucide-react';
import type { FormEvent } from 'react';
import type { AdConfig, AdSlotConfig, FunnelSettings } from '../../types/funnel';

interface AdSlotMeta {
  slotId: string;
  label: string;
  variant: string;
}

interface AdSectionGroup {
  title: string;
  description: string;
  slots: AdSlotMeta[];
}

const AD_SECTIONS: AdSectionGroup[] = [
  {
    title: 'Home Page',
    description: 'Placements shown on the main catalog browsing page.',
    slots: [
      {
        slotId: 'home-mid-native',
        label: 'Home Mid Native Banner',
        variant: 'Native (160px)',
      },
    ],
  },
  {
    title: 'Movie Detail Page',
    description: 'Placements shown on /movie/:slug pages.',
    slots: [
      {
        slotId: 'movie-top-banner',
        label: 'Movie Top Banner',
        variant: 'Banner (90px)',
      },
      {
        slotId: 'movie-native',
        label: 'Under Download Buttons',
        variant: 'Native (160px)',
      },
      {
        slotId: 'movie-related-native',
        label: 'Above Related Titles',
        variant: 'Native (160px)',
      },
    ],
  },
  {
    title: 'Download Step 1 (Checking)',
    description: 'Placements shown on /dl/step-1.',
    slots: [
      {
        slotId: 'step1-top-banner',
        label: 'Step 1 Top Banner',
        variant: 'Banner (90px)',
      },
      {
        slotId: 'step1-interstitial',
        label: 'Step 1 Center Box',
        variant: 'Interstitial (250px)',
      },
      {
        slotId: 'step1-sticky-bottom',
        label: 'Step 1 Bottom Banner',
        variant: 'Bottom (70px)',
      },
    ],
  },
  {
    title: 'Download Step 2 (Preparing)',
    description: 'Placements shown on /dl/step-2.',
    slots: [
      {
        slotId: 'step2-top-banner',
        label: 'Step 2 Top Banner',
        variant: 'Banner (90px)',
      },
      {
        slotId: 'step2-interstitial',
        label: 'Step 2 Center Box',
        variant: 'Interstitial (250px)',
      },
      {
        slotId: 'step2-sticky-bottom',
        label: 'Step 2 Bottom Banner',
        variant: 'Bottom (70px)',
      },
    ],
  },
  {
    title: 'Download Step 3 (Server Selection)',
    description: 'Placements shown on /dl/step-3.',
    slots: [
      {
        slotId: 'step3-top-banner',
        label: 'Step 3 Top Banner',
        variant: 'Banner (90px)',
      },
      {
        slotId: 'step3-sticky-bottom',
        label: 'Step 3 Bottom Banner',
        variant: 'Bottom (70px)',
      },
    ],
  },
  {
    title: 'Download Step 4 (Final Download)',
    description: 'Placements shown on /dl/step-4.',
    slots: [
      {
        slotId: 'step4-top-banner',
        label: 'Step 4 Top Banner',
        variant: 'Banner (90px)',
      },
      {
        slotId: 'step4-native',
        label: 'Step 4 Center Native',
        variant: 'Native (160px)',
      },
      {
        slotId: 'step4-sticky-bottom',
        label: 'Step 4 Bottom Banner',
        variant: 'Bottom (70px)',
      },
    ],
  },
];

interface AdminAdsManagerProps {
  adConfig: AdConfig;
  isSaving: boolean;
  onChange: (next: AdConfig) => void;
  onSave: (e: FormEvent) => void;
  timerSettings: FunnelSettings;
  isSavingTimers: boolean;
  onTimersChange: (next: FunnelSettings) => void;
  onSaveTimers: (e: FormEvent) => void;
}

export function AdminAdsManager({
  adConfig,
  isSaving,
  onChange,
  onSave,
  timerSettings,
  isSavingTimers,
  onTimersChange,
  onSaveTimers,
}: AdminAdsManagerProps) {
  const adsEnabled = adConfig.adsEnabled !== false;

  const getSlot = (slotId: string): AdSlotConfig =>
    adConfig.slots?.[slotId] ?? {
      enabled: true,
      scriptUrl: '',
      imageUrl: '',
      clickUrl: '',
    };

  const updateSlot = (slotId: string, patch: Partial<AdSlotConfig>) => {
    const current = getSlot(slotId);
    onChange({
      ...adConfig,
      slots: {
        ...(adConfig.slots ?? {}),
        [slotId]: { ...current, ...patch },
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Download Step Timer Settings */}
      <form
        onSubmit={onSaveTimers}
        className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
              <Clock className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
              Download Step Timer Settings (Seconds)
            </h2>
            <p className="mt-0.5 text-xs text-[#A1A1AA]">
              Set how long visitors wait on each ad-supported download step
              before continuing.
            </p>
          </div>
          <button
            type="submit"
            disabled={isSavingTimers}
            className="rounded-xl bg-[#27272A] px-3.5 py-1.5 text-xs font-semibold text-[#FAFAFA] transition-colors hover:bg-[#E11D48] disabled:opacity-60"
          >
            {isSavingTimers ? 'Saving...' : 'Save Timers'}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ['step1Seconds', 'Step 1 (s)'],
              ['step2Seconds', 'Step 2 (s)'],
              ['step3Seconds', 'Step 3 (s)'],
              ['step4Seconds', 'Step 4 (s)'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label
                htmlFor={`timer-${key}`}
                className="mb-1 block text-xs text-[#A1A1AA]"
              >
                {label}
              </label>
              <input
                id={`timer-${key}`}
                type="number"
                min={0}
                max={60}
                value={timerSettings[key]}
                onChange={(e) =>
                  onTimersChange({
                    ...timerSettings,
                    [key]: Number(e.target.value),
                  })
                }
                className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
              />
            </div>
          ))}
        </div>
      </form>

      <form onSubmit={onSave} className="space-y-6">
      {/* Header & Master Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#FAFAFA]">
            <Megaphone className="h-4 w-4 text-[#E11D48]" aria-hidden="true" />
            Ads Manager (Zero-Redeploy)
          </h2>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Control global Popunder, Social Bar, Direct Link, and every page
            banner slot from one place.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange({ ...adConfig, adsEnabled: !adsEnabled })}
            aria-pressed={adsEnabled}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              adsEnabled
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-[#27272A] text-[#A1A1AA]'
            }`}
          >
            <Power className="h-3.5 w-3.5" aria-hidden="true" />
            {adsEnabled ? 'All Ads: ON' : 'All Ads: OFF'}
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save Ad Settings'}
          </button>
        </div>
      </div>

      {/* Global High-Revenue Ads */}
      <section className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
          Global High-Revenue Ads (Popunder, Social Bar &amp; Smartlink)
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ad-popunder-url"
              className="mb-1 block text-xs text-[#A1A1AA]"
            >
              Popunder / OnClick URL (Adsterra / Monetag)
            </label>
            <input
              id="ad-popunder-url"
              type="url"
              value={adConfig.popunderUrl}
              onChange={(e) =>
                onChange({ ...adConfig, popunderUrl: e.target.value })
              }
              placeholder="https://..."
              className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
            />
          </div>
          <div>
            <label
              htmlFor="ad-direct-link"
              className="mb-1 block text-xs text-[#A1A1AA]"
            >
              Step 4 Direct Link / Smartlink URL
            </label>
            <input
              id="ad-direct-link"
              type="url"
              value={adConfig.directLinkUrl}
              onChange={(e) =>
                onChange({ ...adConfig, directLinkUrl: e.target.value })
              }
              placeholder="https://..."
              className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
            />
          </div>
          <div>
            <label
              htmlFor="ad-social-bar"
              className="mb-1 block text-xs text-[#A1A1AA]"
            >
              Social Bar / In-Page Push Script URL (.js)
            </label>
            <input
              id="ad-social-bar"
              type="url"
              value={adConfig.socialBarScriptUrl}
              onChange={(e) =>
                onChange({ ...adConfig, socialBarScriptUrl: e.target.value })
              }
              placeholder="https://.../invoke.js"
              className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
            />
          </div>
          <div>
            <label
              htmlFor="ad-popunder-cooldown"
              className="mb-1 block text-xs text-[#A1A1AA]"
            >
              Popunder Cooldown (Seconds)
            </label>
            <input
              id="ad-popunder-cooldown"
              type="number"
              min={1}
              max={86400}
              value={adConfig.popunderCooldownSeconds}
              onChange={(e) =>
                onChange({
                  ...adConfig,
                  popunderCooldownSeconds: Number(e.target.value),
                })
              }
              className="h-9 w-full rounded-xl border border-white/10 bg-[#27272A] px-3 font-mono text-xs text-[#FAFAFA] outline-none focus:border-[#E11D48]"
            />
          </div>
        </div>
      </section>

      {/* Per-Page Slot Controls */}
      <div className="space-y-4">
        {AD_SECTIONS.map((section) => (
          <section
            key={section.title}
            className="rounded-2xl border border-white/10 bg-[#18181B] p-4 sm:p-5"
          >
            <div className="mb-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[#FAFAFA]">
                {section.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#A1A1AA]">
                {section.description}
              </p>
            </div>

            <div className="space-y-3">
              {section.slots.map((slot) => {
                const slotCfg = getSlot(slot.slotId);
                return (
                  <div
                    key={slot.slotId}
                    className="rounded-xl border border-white/10 bg-[#09090B]/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-[#FAFAFA]">
                          {slot.label}
                        </span>
                        <span className="ml-2 rounded-md bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                          {slot.slotId} • {slot.variant}
                        </span>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#A1A1AA]">
                        <input
                          type="checkbox"
                          checked={slotCfg.enabled}
                          onChange={(e) =>
                            updateSlot(slot.slotId, {
                              enabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#E11D48]"
                        />
                        {slotCfg.enabled ? 'Visible' : 'Hidden'}
                      </label>
                    </div>

                    <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`slot-script-${slot.slotId}`}
                          className="mb-1 block text-[11px] text-[#A1A1AA]"
                        >
                          Ad Network Script URL (.js)
                        </label>
                        <input
                          id={`slot-script-${slot.slotId}`}
                          type="url"
                          value={slotCfg.scriptUrl ?? ''}
                          onChange={(e) =>
                            updateSlot(slot.slotId, {
                              scriptUrl: e.target.value,
                            })
                          }
                          placeholder="https://.../invoke.js"
                          className="h-8 w-full rounded-lg border border-white/10 bg-[#18181B] px-2.5 font-mono text-[11px] text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`slot-img-${slot.slotId}`}
                          className="mb-1 block text-[11px] text-[#A1A1AA]"
                        >
                          Sponsor Image URL (Optional)
                        </label>
                        <input
                          id={`slot-img-${slot.slotId}`}
                          type="url"
                          value={slotCfg.imageUrl ?? ''}
                          onChange={(e) =>
                            updateSlot(slot.slotId, {
                              imageUrl: e.target.value,
                            })
                          }
                          placeholder="https://.../banner.png"
                          className="h-8 w-full rounded-lg border border-white/10 bg-[#18181B] px-2.5 font-mono text-[11px] text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`slot-click-${slot.slotId}`}
                          className="mb-1 block text-[11px] text-[#A1A1AA]"
                        >
                          Sponsor Click URL (Optional)
                        </label>
                        <input
                          id={`slot-click-${slot.slotId}`}
                          type="url"
                          value={slotCfg.clickUrl ?? ''}
                          onChange={(e) =>
                            updateSlot(slot.slotId, {
                              clickUrl: e.target.value,
                            })
                          }
                          placeholder="https://..."
                          className="h-8 w-full rounded-lg border border-white/10 bg-[#18181B] px-2.5 font-mono text-[11px] text-[#FAFAFA] outline-none focus:border-[#E11D48]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </form>
    </div>
  );
}

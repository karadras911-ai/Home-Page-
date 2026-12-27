/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import BrandTypewriter from './components/BrandTypewriter';
import CarvedTechIcons from './components/CarvedTechIcons';
import LoginPanel from './components/LoginPanel';
import MonitorWall from './components/MonitorWall';
import PbrBackdrop from './components/PbrBackdrop';
import ScannerPlatform from './components/ScannerPlatform';
import SecudexLogo from './components/SecudexLogo';
import VerifyFlowPanel from './components/VerifyFlowPanel';
import {
  advanceStage,
  type ActiveVerificationRecord,
  type ViewMode,
} from './lib/secudex';
import type { PedestalGeometry } from './lib/pedestalRelief';

const INITIAL_RECORDS: ActiveVerificationRecord[] = [
  {
    id: '№ 168',
    contractTitle: 'Договор поставки № 168',
    email: 'p.ivanov@mail.ru',
    fileName: 'postavka_168.pdf',
    tariff: 'STANDART',
    guaranteeLabel: '250 000 ₽',
    stageIndex: 1,
    createdAtLabel: 'сегодня, 12:40',
  },
  {
    id: '№ 142',
    contractTitle: 'Договор поставки № 142',
    email: 'p.ivanov@mail.ru',
    fileName: 'postavka_142.pdf',
    tariff: 'CORPORATE_10',
    guaranteeLabel: '2 000 000 ₽',
    stageIndex: 3,
    createdAtLabel: '2 авг. 2026 г.',
  },
];

export default function App() {
  const [view, setView] = useState<ViewMode>('home');
  const [records, setRecords] = useState<ActiveVerificationRecord[]>(INITIAL_RECORDS);
  const [pendingFileName, setPendingFileName] = useState('');
  const [pedestal, setPedestal] = useState<PedestalGeometry | null>(null);

  function handleOpenVerify(initialFileName?: string) {
    setPendingFileName(initialFileName || '');
    setView('verify');
  }

  function handleRecordCreated(record: ActiveVerificationRecord) {
    setRecords((prev) => [record, ...prev]);
  }

  function handleRecordAdvanced(id: string) {
    setRecords((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, stageIndex: advanceStage(item.stageIndex) } : item
      )
    );
  }

  if (view === 'verify') {
    return (
      <VerifyFlowPanel
        onBack={() => setView('home')}
        records={records}
        onRecordCreated={handleRecordCreated}
        onRecordAdvanced={handleRecordAdvanced}
        initialFileName={pendingFileName}
      />
    );
  }

  if (view === 'login') {
    return (
      <LoginPanel
        onBack={() => setView('home')}
        onGoToVerify={() => handleOpenVerify()}
        records={records}
      />
    );
  }

  return (
    <main
      data-testid="quadrant-home"
      className="relative grid min-h-screen w-full grid-cols-1 overflow-x-clip bg-[#120c26] lg:h-dvh lg:min-h-0 lg:overflow-hidden lg:grid-cols-2 lg:grid-rows-2"
    >
      {/* Single seamless fullscreen WebGL PBR slab with true 3D concave skate-ramp cross divider + Q2 pedestal */}
      <PbrBackdrop showCross pedestal={pedestal} />

      {/* Top-Left Quadrant: Angular Convex 3D Platform with Carved Debossed Logo + 4 Carved Tech Icons + Wide Recessed Silver-Rimmed Frame */}
      <section
        aria-label="О сервисе SECUDEX"
        className="relative z-10 flex flex-col justify-start pb-8 pl-5 pr-6 pt-5 sm:pl-7 sm:pr-8 sm:pt-7 lg:h-full lg:min-h-0 lg:justify-center lg:pb-[50px] lg:pl-7 lg:pr-[50px] lg:pt-5 [@media(min-height:820px)]:lg:justify-start [@media(min-height:820px)]:lg:pb-[52px] [@media(min-height:820px)]:lg:pr-[52px] [@media(min-height:820px)]:lg:pt-8"
      >
        <div className="flex w-full max-w-[660px] flex-col items-start justify-start">
          {/* Top lockup row: Compact SECUDEX convex platform + 4 carved background tech sockets */}
          <div className="flex w-full flex-wrap items-center gap-3 sm:gap-4 lg:flex-nowrap lg:gap-4">
            <div
              data-testid="logo-convex-platform"
              className="logo-convex-platform relative inline-flex w-fit max-w-full shrink-0 items-center justify-center overflow-hidden rounded-[5px] p-[7px]"
            >
              {/* Mitered 4-wall convex outer bevel shading (top/left sunlit, bottom/right shadowed) */}
              <div aria-hidden="true" className="logo-convex-wall-top pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="logo-convex-wall-left pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="logo-convex-wall-bottom pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="logo-convex-wall-right pointer-events-none absolute inset-0" />
              <div aria-hidden="true" className="logo-convex-lip-bevel pointer-events-none absolute inset-0 rounded-[5px]" />

              {/* Flat angular raised platform face carrying the carved debossed SECUDEX cavities */}
              <div className="logo-convex-face relative z-10 rounded-[2px] px-3 py-1.5 sm:px-3.5 sm:py-2 lg:px-3.5 lg:py-2">
                <SecudexLogo
                  debossed
                  iridescent
                  className="w-[min(46vw,176px)] sm:w-[200px] lg:w-[clamp(162px,22.5vh,228px)]"
                />
              </div>
            </div>

            <CarvedTechIcons onAction={() => handleOpenVerify()} />
          </div>

          {/* Wide recessed angular dark-neon typewriter cavity with thin silver edge contour */}
          <div className="mt-4 w-full sm:mt-4 lg:mt-[clamp(14px,2.2vh,24px)]">
            <BrandTypewriter />
          </div>
        </div>

        {/* Mobile subtle concave horizontal divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,transparent_0%,rgba(10,6,24,0.45)_65%,rgba(3,1,9,0.92)_100%)] lg:hidden"
        />
      </section>

      {/* Top-Right Quadrant: Deeply Recessed 3D Shaft Apertures Carved into the PBR Slab */}
      <div className="relative z-10 min-h-[380px] overflow-hidden lg:min-h-0">
        <MonitorWall onPedestalChange={setPedestal} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,transparent_0%,rgba(10,6,24,0.45)_65%,rgba(3,1,9,0.92)_100%)] lg:hidden"
        />
      </div>

      {/* Bottom-Left Quadrant: Milled Smoked-Titanium Architectural Specimen Bay */}
      <section
        aria-label="Резервная секция"
        data-testid="demo-quadrant"
        className="relative z-10 flex min-h-[240px] flex-col justify-between overflow-hidden p-6 sm:p-8 lg:min-h-0 lg:pb-5 lg:pl-8 lg:pr-[52px] lg:pt-[50px] [@media(min-height:820px)]:lg:pb-8 [@media(min-height:820px)]:lg:pl-10 [@media(min-height:820px)]:lg:pr-16 [@media(min-height:820px)]:lg:pt-16"
      >
        <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-[linear-gradient(148deg,rgba(7,5,18,0.68)_0%,rgba(16,12,36,0.48)_58%,rgba(34,24,72,0.28)_100%)] shadow-[inset_6px_8px_28px_rgba(2,1,8,0.82),inset_1px_1px_2px_rgba(2,1,8,0.92),inset_-1px_-1px_1px_rgba(210,204,245,0.14),0_1px_0_rgba(220,214,255,0.06)]">
          {/* Precision brushed metallic recessed plate sheen + corner architectural registration ticks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_80%_at_76%_80%,rgba(92,72,174,0.08)_0%,transparent_64%)]"
          />
          <span aria-hidden="true" className="pointer-events-none absolute left-5 top-5 h-3 w-3 border-l border-t border-white/[0.10]" />
          <span aria-hidden="true" className="pointer-events-none absolute right-5 top-5 h-3 w-3 border-r border-t border-white/[0.08]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-5 left-5 h-3 w-3 border-b border-l border-white/[0.08]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-5 right-5 h-3 w-3 border-b border-r border-white/[0.12]" />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,transparent_0%,rgba(10,6,24,0.45)_65%,rgba(3,1,9,0.92)_100%)] lg:hidden"
        />
      </section>

      {/* Bottom-Right Quadrant: Enlarged Unobstructed Violet Scanner Dock */}
      <div className="relative z-10 min-h-0 overflow-hidden">
        <ScannerPlatform
          onStartCheck={handleOpenVerify}
          onOpenLogin={() => setView('login')}
        />
      </div>
    </main>
  );
}

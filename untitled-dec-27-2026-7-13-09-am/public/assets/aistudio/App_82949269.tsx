/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import BrandTypewriter from './components/BrandTypewriter';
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
      className="relative grid min-h-screen w-full grid-cols-1 overflow-x-clip bg-[#120c26] lg:h-screen lg:min-h-[660px] lg:grid-cols-2 lg:grid-rows-2"
    >
      {/* Single seamless fullscreen WebGL PBR slab with true 3D concave skate-ramp cross divider */}
      <PbrBackdrop showCross />

      {/* Top-Left Quadrant: Iridescent 9s Logo + Fast White Shimmering Typewriter */}
      <section
        aria-label="О сервисе SECUDEX"
        className="relative z-10 flex flex-col justify-center overflow-hidden px-7 py-10 sm:px-12 lg:px-14"
      >
        <div className="flex flex-col justify-center">
          <SecudexLogo
            iridescent
            className="w-64 sm:w-80 lg:w-[375px] xl:w-[425px]"
          />

          <div className="mt-8 sm:mt-10">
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
        <MonitorWall />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,transparent_0%,rgba(10,6,24,0.45)_65%,rgba(3,1,9,0.92)_100%)] lg:hidden"
        />
      </div>

      {/* Bottom-Left Quadrant: Recessed Architectural Demo Chamber */}
      <section
        aria-label="Демонстрация"
        data-testid="demo-quadrant"
        className="relative z-10 flex min-h-[260px] flex-col justify-between overflow-hidden p-6 sm:p-8 lg:min-h-0 lg:pb-8 lg:pl-10 lg:pr-16 lg:pt-16"
      >
        <div className="flex h-full flex-col justify-between rounded-[24px] bg-[linear-gradient(145deg,rgba(12,7,28,0.44)_0%,rgba(28,18,56,0.28)_62%,rgba(74,50,140,0.16)_100%)] p-6 shadow-[inset_4px_6px_22px_rgba(5,2,16,0.68),inset_-2px_-2px_12px_rgba(167,139,250,0.14),0_1px_0_rgba(210,198,255,0.08)] sm:p-8">
          <div className="text-xs font-medium text-[#b8addb]">Демонстрация</div>

          <div className="my-4 max-w-sm">
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#f3efff] sm:text-xl">
              Скоро здесь будет демонстрация
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#b2a7d6]">
              Раздел пока свободен. Позднее здесь появится интерактивный пример готовой проверки
              договора.
            </p>
          </div>

          <div className="text-xs text-[#9b8fc4]">Раздел готовится</div>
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

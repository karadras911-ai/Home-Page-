import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceStage,
  createVerificationRecord,
  getTariffById,
  MONITORS,
  PIPELINE_STAGES,
  TARIFF_OPTIONS,
  validateLoginDraft,
  validateVerificationDraft,
} from './secudex';

test('MONITORS and PIPELINE_STAGES define all 4 stages consistently', () => {
  assert.equal(MONITORS.length, 4);
  assert.equal(PIPELINE_STAGES.length, 4);
  assert.deepEqual(
    MONITORS.map((m) => m.title),
    [...PIPELINE_STAGES]
  );
});

test('getTariffById returns matching tariff option', () => {
  assert.equal(TARIFF_OPTIONS.length, 2);
  assert.equal(getTariffById('STANDART').guaranteeLabel, '250 000 ₽');
  assert.equal(getTariffById('CORPORATE_10').guaranteeLabel, '2 000 000 ₽');
});

test('advanceStage increments and clamps within pipeline bounds', () => {
  assert.equal(advanceStage(0), 1);
  assert.equal(advanceStage(2), 3);
  assert.equal(advanceStage(3), 3);
  assert.equal(advanceStage(99), 3);
  assert.equal(advanceStage(-2), 0);
});

test('validateVerificationDraft rejects invalid fields and accepts valid input', () => {
  const empty = validateVerificationDraft({
    contractTitle: ' ',
    email: '',
    fileName: '',
    tariff: 'STANDART',
  });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.contractTitle);
  assert.ok(empty.errors.email);

  const badEmail = validateVerificationDraft({
    contractTitle: 'Договор аренды',
    email: 'not-an-email',
    fileName: 'lease.pdf',
    tariff: 'CORPORATE_10',
  });
  assert.equal(badEmail.valid, false);
  assert.equal(badEmail.errors.contractTitle, undefined);
  assert.ok(badEmail.errors.email);

  const ok = validateVerificationDraft({
    contractTitle: 'Договор поставки № 170',
    email: 'legal@company.ru',
    fileName: 'postavka.pdf',
    tariff: 'CORPORATE_10',
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});
});

test('createVerificationRecord builds trimmed record with selected tariff guarantee', () => {
  const rec = createVerificationRecord(
    {
      contractTitle: '  Договор подряда № 171  ',
      email: '  ceo@company.ru ',
      fileName: '  podryad.docx ',
      tariff: 'CORPORATE_10',
    },
    171,
    'сегодня, 14:20'
  );
  assert.equal(rec.id, '№ 171');
  assert.equal(rec.contractTitle, 'Договор подряда № 171');
  assert.equal(rec.email, 'ceo@company.ru');
  assert.equal(rec.fileName, 'podryad.docx');
  assert.equal(rec.guaranteeLabel, '2 000 000 ₽');
  assert.equal(rec.stageIndex, 0);
  assert.equal(rec.createdAtLabel, 'сегодня, 14:20');
});

test('validateLoginDraft checks email format and password length', () => {
  const invalid = validateLoginDraft({ email: 'bad', password: '123' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.password);

  const valid = validateLoginDraft({ email: 'p.ivanov@mail.ru', password: 'secret' });
  assert.equal(valid.valid, true);
});

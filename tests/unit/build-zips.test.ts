import assert from 'node:assert/strict';
import test from 'node:test';
import { readZips, toJson } from '../../tools/build_zips.ts';

/** One line as GeoNames writes it: country, code, place, state, four unused columns, latitude, longitude. */
const line = (code: string, state: string) => `US\t${code}\tSpringfield\t${state}\t\t\t\t\t\t39.801234\t-89.6437\t4`;

test('a ZIP code keeps its place, state and rounded position', () => {
  assert.deepEqual(readZips(line('62701', 'Illinois')), { '62701': ['Springfield', 'Illinois', 39.8012, -89.6437] });
});

test('a ZIP code without a state is kept', () => {
  assert.equal(readZips(line('09001', ''))['09001'][1], null);
});

test('the file lists the codes in order, also codes that start with a zero', () => {
  const zips = readZips(`${line('62701', 'Illinois')}\n${line('01001', 'Massachusetts')}\n`);

  assert.ok(toJson(zips).startsWith('{"01001":'));
});

test('a broken line stops the build', () => {
  assert.throws(() => readZips('US\t62701\tSpringfield'), /Broken line/);
});

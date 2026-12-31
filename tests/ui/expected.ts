import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

type Search = { what: string; type: string; see: string };

/** The texts and numbers the browser tests expect, read from expected.yaml. */
export const expected: {
  firstExample: string;
  found: Search[];
  refused: Search[];
  formats: string[];
  languages: { name: string; starts: string }[];
  csv: { what: string; content: string; see: string }[];
  route: { distance: string };
  countryCode: { heading: string; file: string };
  offline: { city: string; zipPlace: string };
  list: { allFound: string; places: string; atLimit: string; overLimit: string; withFormula: string; formulaCell: string; copied: string };
  messages: { zipListMissing: string };
} = parse(readFileSync(new URL('expected.yaml', import.meta.url), 'utf8'));

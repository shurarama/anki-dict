import type { WordEntry } from './types';
import { escapeHtml } from './utils';

const DEFAULT_TAGS = ['cambridge-dictionary', 'anki-dict-extension'];
const MAX_EXAMPLES_PER_DEFINITION = 3;

export function generateAnkiCSV(words: WordEntry[], tags: string[] = DEFAULT_TAGS): string {
  const header = [
    '# separator:tab',
    '# html:true',
    `# tags:${tags.join(' ')}`,
    'Word\tBritish Pronunciation\tAmerican Pronunciation\tBritish Audio\tAmerican Audio\tDefinitions\tExamples\tSource'
  ].join('\n');

  const rows = words.map(word => formatWordRow(word));

  return '\uFEFF' + header + '\n' + rows.join('\n');
}

export const CAMBRIDGE_BASE = 'https://dictionary.cambridge.org';

export function getFullAudioUrl(audioUrl: string | undefined): string {
  if (!audioUrl) return '';
  return audioUrl.startsWith('http') ? audioUrl : `${CAMBRIDGE_BASE}${audioUrl}`;
}

function formatWordRow(word: WordEntry): string {
  const ukPron = word.pronunciations.uk?.ipa || '';
  const usPron = word.pronunciations.us?.ipa || '';
  const ukAudio = getFullAudioUrl(word.pronunciations.uk?.audioUrl);
  const usAudio = getFullAudioUrl(word.pronunciations.us?.audioUrl);

  const fields = [
    word.word,
    ukPron,
    usPron,
    ukAudio,
    usAudio,
    escapeCSVField(formatDefinitions(word)),
    '', // Keep the legacy Examples column in the Anki field order.
    word.sourceUrl
  ];

  return fields.join('\t');
}

export function formatDefinitions(word: WordEntry): string {
  return word.definitions
    .map(def => {
      const parts: string[] = [];

      parts.push(`<b>${escapeHtml(def.partOfSpeech)}</b>`);

      if (def.level) {
        parts.push(` <span class="level">(${escapeHtml(def.level)})</span>`);
      }

      if (def.category) {
        parts.push(`<br><b>${escapeHtml(def.category)}:</b>`);
      }

      parts.push(`<br>${escapeHtml(def.meaning)}`);

      const examples = def.examples.slice(0, MAX_EXAMPLES_PER_DEFINITION);
      if (examples.length > 0) {
        const listItems = examples.map(ex => `<li>${escapeHtml(ex)}</li>`).join('');
        parts.push(`<div class="ad-examples"><ul>${listItems}</ul></div>`);
      }

      return `<div>${parts.join('')}</div>`;
    })
    .join('<br>');
}

function escapeCSVField(text: string): string {
  if (text.includes('\t') || text.includes('\n') || text.includes('"')) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

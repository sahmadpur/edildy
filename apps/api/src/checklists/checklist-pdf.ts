import { type ChecklistContent, countItems, hasRules, isLikert, type Item, numberItems } from '@edildy/contracts';
import { interpolate, type Language, translationsFor } from '@edildy/i18n';
import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import { formatInstant } from '../reports/export/report-table';
import { renderPdf } from '../reports/pdf/pdf-document';

/** Brand navy and the Edildy mark (the ring and check of packages/brand/src/logo.ts, inlined: the API does not depend on brand). */
const NAVY = '#021B2B';
const BLUE = '#005E8C';
const MARK = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M51.05 21 A22 22 0 1 1 37.32 10.65" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/><path d="M19 34 L29 44 L52 12" fill="none" stroke="${color}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export interface ChecklistPdfData {
  tenantName: string;
  timezone: string;
  locale: Language;
  name: string;
  description: string | null;
  /** The category key, or null. */
  category: string | null;
  status: 'active' | 'deactivated';
  requiresAudit: boolean;
  /** null: the draft is printed, nothing is published yet. */
  version: { number: number; publishedAt: Date | null; publishedBy: string | null } | null;
  content: ChecklistContent;
  generatedAt: Date;
}

/**
 * The checklist as a branded A4 PDF (owner feedback of 5 Dec 2026, point 4): a navy Edildy band, the checklist's
 * metadata, then every numbered question with its type, whether it is required, its options and its photo/video rules.
 */
export function checklistPdfDefinition(d: ChecklistPdfData): TDocumentDefinitions {
  const T = translationsFor(d.locale);
  const P = T.checklists.pdf;
  const numbers = numberItems(d.content);
  const yesNo = (b: boolean) => (b ? P.yes : P.no);
  const meta: [string, string][] = [
    [P.organization, d.tenantName],
    [T.checklists.version, d.version ? interpolate(P.version, { number: d.version.number }) : P.draft],
    [P.status, P.statuses[d.status]],
    ...(d.category ? ([[P.category, (T.checklists.categories as Record<string, string>)[d.category] ?? d.category]] as [string, string][]) : []),
    ...(d.version?.publishedAt ? ([[P.publishedAt, formatInstant(d.version.publishedAt, d.timezone)]] as [string, string][]) : []),
    ...(d.version?.publishedBy ? ([[P.publishedBy, d.version.publishedBy]] as [string, string][]) : []),
    [P.sections, String(d.content.sections.filter((s) => s.title.trim()).length)],
    [P.questions, String(countItems(d.content))],
    [P.scoring, yesNo(d.content.scoring.enabled)],
    [P.auditRequired, yesNo(d.requiresAudit)],
    ...(d.description ? ([[P.description, d.description]] as [string, string][]) : []),
  ];

  const typeName = (item: Item) => (isLikert(item) ? T.checklists.builder.likert : T.checklists.itemTypes[item.type]);
  const details = (item: Item): Content[] => {
    const lines: Content[] = [{ text: item.required ? P.required : P.optional, style: 'muted' }];
    if ('options' in item) {
      const labels = item.options.map((o, i) => ('label' in o ? o.label : T.checklists.builder.fixedOptions[o.key]) || `#${i + 1}`);
      lines.push({ ul: labels, margin: [0, 2, 0, 0] });
    }
    if (item.type === 'number' && item.unit) lines.push({ text: item.unit, style: 'muted' });
    const level = (l: 'none' | 'optional' | 'required') => T.checklists.builder.evidence[l];
    if (item.evidence.photo !== 'none') lines.push({ text: interpolate(P.photo, { level: level(item.evidence.photo) }), style: 'muted' });
    if (item.evidence.video !== 'none') lines.push({ text: interpolate(P.video, { level: level(item.evidence.video) }), style: 'muted' });
    if (item.evidence.liveOnly) lines.push({ text: P.liveOnly, style: 'muted' });
    return lines;
  };
  const rows = (items: Item[], depth: number, parent: string | null): TableCell[][] =>
    items.flatMap((item) => {
      const n = numbers.get(item.id) ?? '';
      const question: Content[] = [{ text: [{ text: `${n}. `, bold: true, color: BLUE }, { text: item.label }], margin: [depth * 12, 0, 0, 0] }];
      if (parent) question.push({ text: interpolate(P.followUpOf, { n: parent }), style: 'muted', margin: [depth * 12, 0, 0, 0] });
      if (item.helpText) question.push({ text: item.helpText, style: 'muted', margin: [depth * 12, 0, 0, 0] });
      const own: TableCell[] = [{ stack: question }, { text: typeName(item) }, { stack: details(item) }];
      const follow = hasRules(item) ? item.rules.flatMap((r) => r.then.followUps) : [];
      return [own, ...rows(follow, depth + 1, n)];
    });

  const content: Content[] = [
    {
      table: {
        widths: ['*'],
        body: [
          [
            {
              fillColor: NAVY,
              margin: [14, 12, 14, 12],
              columns: [
                { svg: MARK('#FFFFFF'), width: 26 },
                { text: 'Edildy', color: '#FFFFFF', fontSize: 16, bold: true, margin: [8, 3, 0, 0], width: 'auto' },
                { text: P.title, color: '#FFFFFF', fontSize: 10, alignment: 'right', margin: [0, 7, 0, 0] },
              ],
            },
          ],
        ],
      },
      layout: 'noBorders',
    },
    { text: d.name, style: 'name' },
    { table: { widths: [130, '*'], body: meta.map(([k, v]): TableCell[] => [{ text: k, bold: true }, { text: v }]) }, layout: 'lightHorizontalLines' },
  ];
  if (d.content.instructions) content.push({ text: P.instructions, style: 'section' }, { text: d.content.instructions });
  for (const section of d.content.sections) {
    if (section.title.trim()) content.push({ text: section.title, style: 'section' });
    if (section.instructions) content.push({ text: section.instructions, style: 'muted', margin: [0, 0, 0, 4] });
    const head = [P.question, P.type, P.details].map((t): TableCell => ({ text: t, bold: true, fillColor: '#EEF3F6' }));
    content.push({ table: { headerRows: 1, widths: ['50%', '18%', '32%'], body: [head, ...rows(section.items, 0, null)] }, layout: 'lightHorizontalLines', margin: [0, 4, 0, 0] });
  }

  return {
    pageSize: 'A4',
    pageMargins: [28, 28, 28, 40],
    info: { title: d.name, creator: 'Edildy' },
    defaultStyle: { font: 'NotoSans', fontSize: 9 },
    styles: {
      name: { fontSize: 15, bold: true, color: NAVY, margin: [0, 12, 0, 8] },
      section: { fontSize: 11, bold: true, color: NAVY, margin: [0, 14, 0, 4] },
      muted: { color: '#666666', fontSize: 8 },
    },
    footer: (current, total) => ({
      columns: [
        { width: '*', text: `Edildy · ${P.generatedAt}: ${formatInstant(d.generatedAt, d.timezone)}` },
        { width: 'auto', text: interpolate(P.page, { page: current, pages: total }), alignment: 'right' },
      ],
      margin: [28, 10, 28, 0],
      fontSize: 7,
      color: '#666666',
    }),
    content,
  };
}

export function buildChecklistPdf(d: ChecklistPdfData): Promise<Buffer> {
  return renderPdf(checklistPdfDefinition(d));
}

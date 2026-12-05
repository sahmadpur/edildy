import { az } from '@edildy/i18n';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/page-header';
import { Input } from '@/components/ui/input';

/** The terms in the order the page lists them; the texts live in the `glossary` namespace of each language. */
const TERMS = Object.keys(az.glossary.items) as (keyof typeof az.glossary.items)[];

/** Lüğət (owner feedback of 5 Dec 2026, point 27): every term with a plain definition, filtered as you type. */
export function GlossaryPage() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(i18n.language);
    if (!q) return TERMS;
    return TERMS.filter((k) => `${t(`glossary.items.${k}.term`)} ${t(`glossary.items.${k}.def`)}`.toLocaleLowerCase(i18n.language).includes(q));
  }, [query, t, i18n.language]);
  return (
    <div className="grid gap-4">
      <PageHeader title={t('glossary.title')} description={t('glossary.intro')} />
      <div className="relative max-w-sm">
        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
        <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('glossary.search')} aria-label={t('glossary.search')} />
      </div>
      {shown.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('glossary.empty')}</p>
      ) : (
        <dl className="bg-card divide-y rounded-xl border">
          {shown.map((k) => (
            <div key={k} className="grid gap-1 px-5 py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
              <dt className="font-semibold">{t(`glossary.items.${k}.term`)}</dt>
              <dd className="text-muted-foreground max-w-3xl text-sm leading-relaxed">{t(`glossary.items.${k}.def`)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

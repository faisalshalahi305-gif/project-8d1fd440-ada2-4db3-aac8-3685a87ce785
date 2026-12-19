import { createFileRoute } from '@tanstack/react-router';
import { ListOrdered } from 'lucide-react';
import { Shell, useDashboard, Loading, ErrorNotice, MathText } from '@/components/training/shared';
import { arabic, metadata } from '@/lib/model';

export const Route = createFileRoute('/rules')({
  head: () => metadata('القواعد', 'فهرس قواعد الباب الأول كاملة، مرتبة بالأرقام من ١ إلى ١٨٧.'),
  component: Rules,
});

function Rules() {
  const dashboard = useDashboard();
  return <Shell title="القواعد" description="أسماء قواعد الباب الأول وأرقامها، لتختار منها ما تريد في اختبارك.">
    <ErrorNotice error={dashboard.error} />
    <section className="panel rules-directory">
      <div className="panel-title"><ListOrdered /><h2>قواعد الباب الأول <span className="count-badge">{arabic(dashboard.data?.rules.length ?? 0)} قاعدة</span></h2></div>
      {dashboard.isPending ? <Loading /> : dashboard.data?.rules.map(rule => <div className="rule-summary" key={rule.id}>
        <span className="rule-number">{arabic(rule.number)}</span>
        <div><strong><MathText>{rule.title}</MathText></strong></div>
      </div>)}
    </section>
  </Shell>;
}

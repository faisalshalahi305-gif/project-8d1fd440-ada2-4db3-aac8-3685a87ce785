import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { mathToTex, presentQuestion } from '@/lib/math-format';
import type { Question } from '@/lib/model';

export function MathValue({ value, display = false }: { value: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(mathToTex(value), {
    displayMode: display,
    throwOnError: false,
    strict: false,
    output: 'htmlAndMathml',
  }), [value, display]);
  return <span dir="ltr" className={display ? 'math-display' : 'math-inline'} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function AnswerMath({ value }: { value: string }) {
  if (!/^[\d.\-+*/^()a-z,،\s]+$/.test(value)) return <span className="math-text" dir="auto">{value}</span>;
  return <MathValue value={value} />;
}

export function QuestionContent({ question, heading = 'h1' }: { question: Pick<Question, 'text' | 'expression'>; heading?: 'h1' | 'h3' }) {
  const presentation = presentQuestion(question);
  const Heading = heading;
  return <div className="question-content">
    <Heading className="question-prompt" dir="rtl">{presentation.prompt}</Heading>
    <div className="equation-box" aria-label="المعادلة">
      {presentation.expressions.map((expression, index) => <div className="equation-item" key={`${expression.value}-${index}`}>
        {expression.label && <span className="equation-label">{expression.label}</span>}
        <MathValue value={expression.value} display />
      </div>)}
    </div>
  </div>;
}

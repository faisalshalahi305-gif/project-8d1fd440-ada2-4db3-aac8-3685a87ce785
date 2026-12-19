import { describe, expect, it } from 'vitest';
import { mathToTex, presentQuestion } from '@/lib/math-format';

describe('العرض الرياضي', () => {
  it('يعرض الكسر ببسط فوق مقام', () => {
    expect(mathToTex('2/3 + 4/(5+1)')).toContain('\\frac{2}{3}');
    expect(mathToTex('(2/3)/(4/5)')).toContain('\\frac{\\left(\\frac{2}{3}\\right)}{\\left(\\frac{4}{5}\\right)}');
  });
  it('يعرض الجذور والأسس والمتغيرات العربية', () => {
    expect(mathToTex('√(25)+∛(27)')).toContain('\\sqrt');
    expect(mathToTex('√(25)+∛(27)')).toContain('\\sqrt[3]');
    expect(mathToTex('س²+2^3')).toContain('\\text{س}');
    expect(mathToTex('س²+2^3')).toContain('^{2}');
  });
  it('يفصل نص السؤال عن الكسر', () => {
    const part = presentQuestion({ text: 'أوجد قيمة 2/3 + 4/3.', expression: '2/3+4/3' });
    expect(part.prompt).toBe('أوجد قيمة');
    expect(part.expressions[0]?.value).toBe('2/3 + 4/3');
  });
  it('يفصل قيمتي المقارنة', () => {
    const part = presentQuestion({ text: 'قارن بين القيمة الأولى 2/3 والقيمة الثانية 3/4.', expression: 'compare(2/3,3/4)' });
    expect(part.expressions.map(item => item.value)).toEqual(['2/3', '3/4']);
  });
  it('يفصل معادلة المجهول', () => {
    const part = presentQuestion({ text: 'إذا كان س/2 = 3/4، فأوجد س.', expression: '2*3/4' });
    expect(part.expressions[0]?.value).toBe('س/2 = 3/4');
    expect(part.prompt).toContain('فأوجد س');
  });
  it('يعرض المعطى والمطلوب الكسري في السؤال الشرطي', () => {
    const part = presentQuestion({ text: 'إذا كان س+2/س=10، أوجد س²+4/س².', expression: '10^2-4' });
    expect(part.expressions.map(item => item.value)).toEqual(['س+2/س=10', 'س²+4/س²']);
    expect(part.prompt).not.toContain('س²');
    expect(mathToTex(part.expressions[1]?.value ?? '')).toContain('\\frac{4}{');
  });
});

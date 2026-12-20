import { describe, expect, it } from 'vitest';
import { decimalFraction, mathToTex, preferFractionAnswers, presentQuestion, splitMathContent } from '@/lib/math-format';

describe('العرض الرياضي', () => {
  it('يعرض خمسة فوق أربعة ولا يغير قيمة الإجابة المخزنة', () => {
    expect(decimalFraction('1.25')).toEqual({ numerator: 5, denominator: 4 });
    expect(mathToTex('1.25', true)).toBe('\\frac{5}{4}');
    expect(mathToTex('2.45454545', true)).toBe('\\frac{27}{11}');
    expect(mathToTex('-0.83333333', true)).toBe('-\\frac{5}{6}');
  });
  it('يحافظ على الأعداد العشرية في أسئلة التحويل والأعداد العشرية', () => {
    expect(preferFractionAnswers({ text: 'حوّل الكسر 5/4 إلى عدد عشري', expression: '5/4' })).toBe(false);
    expect(preferFractionAnswers({ text: 'أوجد قيمة 5/4', expression: '5/4' })).toBe(true);
    expect(mathToTex('1.25')).toBe('1.25');
  });
  it('يعرض الجذور والقيمة المطلقة والمتباينات والمتغيرات والصيغة العلمية', () => {
    expect(mathToTex('٣^٢ + ٥/٤')).toBe('{3}^{2} + \\frac{5}{4}');
    expect(mathToTex('x^2 + y^2')).toBe('{x}^{2} + {y}^{2}');
    expect(mathToTex('|-5| ≤ √(25)')).toBe('\\left|-5\\right| \\leq \\sqrt{\\left(25\\right)}');
    expect(mathToTex('1e-8')).toContain('\\times {10}^{');
    expect(mathToTex('\\(\\frac{5}{4}\\)')).toBe('\\frac{5}{4}');
  });
  it('لا يفقد الأقواس المربعة في خطوات الحل', () => {
    const input = '[11 × (2 + 3)] ÷ [11 × 3] = 5/3';
    expect(splitMathContent(input)).toEqual([{ kind: 'math', value: input }]);
    expect(mathToTex(input)).toContain('\\left[');
    expect(mathToTex(input)).toContain('\\frac{5}{3}');
    expect(mathToTex('+ 1) ÷ 2')).not.toContain('\\text');
  });
  it('يعرض الجذر المطلوب لا التعبير الحسابي البديل', () => {
    expect(presentQuestion({ text: 'أوجد ∛(8^24).', expression: '8^8' })).toEqual({ prompt: 'أوجد', expressions: [{ value: '∛(8^24)' }] });
  });
  it('يعزل الصيغة عن الكلمات بعد علامة المساواة', () => {
    expect(splitMathContent('2س=المجموع')).toEqual([{ kind: 'math', value: '2س=' }, { kind: 'text', value: 'المجموع' }]);
    expect(splitMathContent('x^2 + y^2')).toEqual([{ kind: 'math', value: 'x^2 + y^2' }]);
  });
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
  it('يستخرج الكسور والأسس من الحل العربي المختلط', () => {
    const parts = splitMathContent('مجموع الفرديات = 9^2 = 81. ثم 2/7 + 4/7 = 6/7.');
    const math = parts.filter(part => part.kind === 'math').map(part => part.value);
    expect(math).toContain('9^2 = 81');
    expect(math).toContain('2/7 + 4/7 = 6/7');
    expect(mathToTex(math[1] ?? '')).toContain('\\frac{2}{7}');
  });
  it('يحافظ على النص العربي ولا يرسله إلى محلل الرياضيات', () => {
    const parts = splitMathContent('الأعداد الصحيحة من 1 إلى 10 موجبة.');
    expect(parts.filter(part => part.kind === 'text').map(part => part.value).join('')).toContain('الأعداد الصحيحة من ');
    expect(parts.filter(part => part.kind === 'text').map(part => part.value).join('')).toContain(' إلى ');
  });
});

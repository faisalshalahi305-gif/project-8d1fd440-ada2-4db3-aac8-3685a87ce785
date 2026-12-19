import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MathText } from '@/components/training/MathContent';

describe('عرض النص الرياضي المختلط', () => {
  it('يرسم الكسر والأس بعناصرهما العلمية داخل الحل', () => {
    const { container } = render(<MathText>الناتج 2/7 + 4/7 = 6/7، والأس 3^2 = 9.</MathText>);
    expect(container.querySelector('mfrac')).not.toBeNull();
    expect(container.querySelector('msup')).not.toBeNull();
    expect(container.textContent).toContain('الناتج');
  });
});

import type { Question } from './model';

type Token = { value: string; kind: 'number' | 'arabic' | 'word' | 'symbol' };

function tokenize(input: string): Token[] {
  const normalized = input
    .replace(/[−–]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/¹/g, '^1')
    .replace(/⁴/g, '^4');
  const tokens: Token[] = [];
  let index = 0;
  while (index < normalized.length) {
    const rest = normalized.slice(index);
    const space = rest.match(/^\s+/);
    if (space) { index += space[0].length; continue; }
    const number = rest.match(/^\d+(?:\.\d+)?/);
    if (number) { tokens.push({ value: number[0], kind: 'number' }); index += number[0].length; continue; }
    const word = rest.match(/^[a-z]+/i);
    if (word) { tokens.push({ value: word[0], kind: 'word' }); index += word[0].length; continue; }
    const arabic = rest.match(/^[\u0600-\u06FF]/);
    if (arabic) { tokens.push({ value: arabic[0], kind: 'arabic' }); index += 1; continue; }
    const ellipsis = rest.match(/^(?:\.\.\.|…)/);
    if (ellipsis) { tokens.push({ value: '...', kind: 'symbol' }); index += ellipsis[0].length; continue; }
    const symbol = rest.match(/^[+\-*/×·÷^=<>≤≥()%{},،[\]|√∛]/);
    if (symbol) { tokens.push({ value: symbol[0], kind: 'symbol' }); index += 1; continue; }
    throw new Error(`رمز رياضي غير مدعوم: ${rest[0] ?? ''}`);
  }
  return tokens;
}

class TexParser {
  private position = 0;
  constructor(private readonly tokens: Token[]) {}

  parse() {
    const result = this.expression(0);
    if (this.position !== this.tokens.length) throw new Error('صيغة رياضية غير مكتملة');
    return result;
  }

  private peek(): Token | undefined;
  private peek(value: string): boolean;
  private peek(value?: string): Token | boolean | undefined {
    const token = this.tokens[this.position];
    return value === undefined ? token : token?.value === value;
  }

  private take(value?: string) {
    const token = this.tokens[this.position];
    if (!token || (value !== undefined && token.value !== value)) throw new Error('صيغة رياضية غير مكتملة');
    this.position += 1;
    return token;
  }

  private expression(minPrecedence: number): string {
    let left = this.unary();
    while (this.position < this.tokens.length) {
      const token = this.peek();
      if (!token) break;
      const explicit = ['+', '-', '*', '×', '·', '/', '÷', '=', '<', '>', '≤', '≥', ',', '،'].includes(token.value);
      const implicit = this.startsPrimary(token);
      const precedence = [',', '،'].includes(token.value) ? 1
        : ['=', '<', '>', '≤', '≥'].includes(token.value) ? 5
          : ['+', '-'].includes(token.value) ? 10
            : ['*', '×', '·', '/', '÷'].includes(token.value) || implicit ? 20 : 0;
      if ((!explicit && !implicit) || precedence < minPrecedence) break;
      if (explicit) this.take();
      const right = this.expression(precedence + 1);
      if (token.value === '/') left = `\\frac{${left}}{${right}}`;
      else if (token.value === '÷') left = `${left} \\div ${right}`;
      else if (['*', '×', '·'].includes(token.value)) left = `${left} \\times ${right}`;
      else if (token.value === '<') left = `${left} < ${right}`;
      else if (token.value === '>') left = `${left} > ${right}`;
      else if (token.value === '≤') left = `${left} \\leq ${right}`;
      else if (token.value === '≥') left = `${left} \\geq ${right}`;
      else if ([',', '،'].includes(token.value)) left = `${left},\\quad ${right}`;
      else if (implicit) left = `${left}\\,${right}`;
      else left = `${left} ${token.value} ${right}`;
    }
    return left;
  }

  private unary(): string {
    if (this.peek('+') || this.peek('-')) {
      const sign = this.take().value;
      return `${sign}${this.unary()}`;
    }
    return this.power();
  }

  private power(): string {
    const base = this.primary();
    if (this.peek('^')) {
      this.take('^');
      return `{${base}}^{${this.unary()}}`;
    }
    return base;
  }

  private startsPrimary(token: Token) {
    return token.kind !== 'symbol' || ['(', '[', '{', '√', '∛'].includes(token.value);
  }

  private primary(): string {
    const token = this.take();
    if (token.kind === 'number') return token.value;
    if (token.kind === 'arabic') return `\\text{${token.value}}`;
    if (token.kind === 'word') return this.fn(token.value);
    if (token.value === '...') return '\\cdots';
    if (token.value === '(' || token.value === '[' || token.value === '{') {
      const close = token.value === '(' ? ')' : token.value === '[' ? ']' : '}';
      const inner = this.expression(0);
      this.take(close);
      if (token.value === '{') return inner;
      return token.value === '(' ? `\\left(${inner}\\right)` : `\\left[${inner}\\right]`;
    }
    if (token.value === '|') {
      const inner = this.expression(0);
      this.take('|');
      return `\\left|${inner}\\right|`;
    }
    if (token.value === '√' || token.value === '∛') {
      const inner = this.primary();
      return token.value === '√' ? `\\sqrt{${inner}}` : `\\sqrt[3]{${inner}}`;
    }
    throw new Error('صيغة رياضية غير مدعومة');
  }

  private fn(name: string): string {
    const lower = name.toLowerCase();
    const known = ['sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'round', 'gcd', 'lcm', 'mod', 'max', 'min', 'compare'];
    if (!known.includes(lower)) throw new Error('دالة رياضية غير مدعومة');
    this.take('(');
    const args: string[] = [];
    if (!this.peek(')')) {
      do {
        args.push(this.expression(2));
        if (!this.peek(',') && !this.peek('،')) break;
        this.take();
      } while (true);
    }
    this.take(')');
    if (lower === 'sqrt') return `\\sqrt{${args[0] ?? ''}}`;
    if (lower === 'cbrt') return `\\sqrt[3]{${args[0] ?? ''}}`;
    if (lower === 'abs') return `\\left|${args[0] ?? ''}\\right|`;
    if (lower === 'floor') return `\\left\\lfloor${args[0] ?? ''}\\right\\rfloor`;
    if (lower === 'ceil') return `\\left\\lceil${args[0] ?? ''}\\right\\rceil`;
    return `\\operatorname{${lower}}\\left(${args.join(',\\,')}\\right)`;
  }
}

function fallbackTex(input: string) {
  return `\\text{${input.replace(/[{}\\]/g, '').replace(/%/g, '\\%').replace(/#/g, '\\#').replace(/&/g, '\\&').replace(/_/g, '\\_')}}`;
}

export function mathToTex(input: string) {
  try { return new TexParser(tokenize(input.trim())).parse(); }
  catch { return fallbackTex(input); }
}

export type QuestionPresentation = { prompt: string; expressions: { label?: string; value: string }[] };

const clean = (value: string) => value.trim().replace(/^[:\s]+|[.\s]+$/g, '');

export function presentQuestion(question: Pick<Question, 'text' | 'expression'>): QuestionPresentation {
  const text = question.text.trim();
  let match = text.match(/قارن بين القيمة الأولى\s*:?[\s]*(.+?)\s*،?\s*والقيمة الثانية\s*:?[\s]*(.+?)[.؟]?$/);
  if (match?.[1] && match[2]) {
    return {
      prompt: clean(text.replace(match[1], '').replace(match[2], '')),
      expressions: [{ label: 'القيمة الأولى', value: clean(match[1]) }, { label: 'القيمة الثانية', value: clean(match[2]) }],
    };
  }
  match = text.match(/(?:أوجد قيمة|أوجد القيمة العددية لـ)\s+(.+?)[.؟]?$/);
  if (match?.[1]) return { prompt: clean(text.replace(match[1], '')), expressions: [{ value: clean(match[1]) }] };
  match = text.match(/حوّل الكسر\s+(.+?)\s+إلى عدد عشري/);
  if (match?.[1]) return { prompt: clean(text.replace(match[1], '')), expressions: [{ value: clean(match[1]) }] };
  match = text.match(/أوجد باقي قسمة(?: العدد)?\s+(.+?)\s+على\s+(\d+)/);
  if (match?.[1] && match[2]) return { prompt: clean(text.replace(match[1], '').replace(match[2], '')), expressions: [{ value: `${clean(match[1])} ÷ ${match[2]}` }] };
  match = text.match(/هل يقبل العدد\s+(.+?)\s+القسمة على\s+(\d+)/);
  if (match?.[1] && match[2]) return { prompt: clean(text.replace(match[1], '').replace(match[2], '')), expressions: [{ value: `${clean(match[1])} ÷ ${match[2]}` }] };
  match = text.match(/أوجد الحل الموجب للمعادلة\s+(.+?)[.؟]?$/);
  if (match?.[1]) return { prompt: clean(text.replace(match[1], '')), expressions: [{ value: clean(match[1]) }] };
  match = text.match(/إذا كان\s+(.+?)،\s*(.+)$/);
  if (match?.[1] && match[2]) {
    const condition = clean(match[1]).replace(/\s+و\s+/g, '، ');
    const goal = match[2];
    const expressions: { label?: string; value: string }[] = [{ label: 'المعطى', value: condition }];
    const comparison = goal.match(/قارن\s+(.+?)\s+مع\s+(.+?)[.؟]?$/);
    const target = goal.match(/(?:أوجد|احسب)\s+(.+?)[.؟]?$/);
    let promptGoal = goal;
    if (comparison?.[1] && comparison[2]) {
      expressions.push({ label: 'القيمة الأولى', value: clean(comparison[1]) }, { label: 'القيمة الثانية', value: clean(comparison[2]) });
      promptGoal = goal.replace(comparison[1], '').replace(comparison[2], '');
    } else if (target?.[1] && /[0-9√∛^²³/+*×÷=\-|]/.test(target[1])) {
      expressions.push({ label: 'المطلوب', value: clean(target[1]) });
      promptGoal = goal.replace(target[1], '');
    }
    return { prompt: clean(`إذا كان: ${promptGoal}`), expressions };
  }
  match = text.match(/قارن\s+(.+?)\s+مع\s+(.+?)[.؟]?$/);
  if (match?.[1] && match[2]) {
    return { prompt: clean(text.replace(match[1], '').replace(match[2], '')), expressions: [{ value: clean(match[1]) }, { value: clean(match[2]) }] };
  }
  match = text.match(/:\s*([^.؟]+)[.؟]?$/);
  if (match?.[1] && /\d/.test(match[1])) return { prompt: clean(text.replace(match[1], '')), expressions: [{ value: clean(match[1]) }] };
  return { prompt: text, expressions: [{ value: question.expression }] };
}

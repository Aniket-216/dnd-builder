import { sanitizeColor, sanitizeEnum, sanitizeInt, sanitizeText, sanitizeUrl } from './sanitize'

describe('sanitizeUrl', () => {
  it.each([
    ['https://example.com/a?b=1', 'https://example.com/a?b=1'],
    ['http://example.com', 'http://example.com/'],
    ['  https://example.com  ', 'https://example.com/'],
  ])('accepts %s', (input, expected) => {
    expect(sanitizeUrl(input)).toBe(expected)
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    '//evil.example.com',
    '/relative/path',
    'https://user:pass@example.com',
    `https://example.com/${'a'.repeat(3000)}`,
    '',
    42,
    null,
  ])('rejects %j', (input) => {
    expect(sanitizeUrl(input)).toBeUndefined()
  })
})

describe('sanitizeText', () => {
  it('strips control and bidi-override characters but keeps newlines and tabs', () => {
    expect(sanitizeText('a\u0000b\u202Ec\nd\te', 100)).toBe('abc\nd\te')
  })

  it('caps the length', () => {
    expect(sanitizeText('abcdef', 3)).toBe('abc')
  })

  it('keeps markup as plain text (escaping happens when React renders it)', () => {
    expect(sanitizeText('<b>hi</b>', 100)).toBe('<b>hi</b>')
  })

  it('rejects non-strings', () => {
    expect(sanitizeText({ toString: () => 'x' }, 10)).toBeUndefined()
  })
})

describe('sanitizeColor', () => {
  it('accepts #rrggbb and normalises case', () => {
    expect(sanitizeColor('#AABBCC')).toBe('#aabbcc')
  })

  it('accepts transparent only when allowed', () => {
    expect(sanitizeColor('transparent')).toBeUndefined()
    expect(sanitizeColor('transparent', true)).toBe('transparent')
  })

  it.each([
    'red',
    '#fff',
    'url(https://evil.example/x)',
    '#000000; background: url(x)',
    'expression(alert(1))',
    'var(--x)',
  ])('rejects %j', (input) => {
    expect(sanitizeColor(input, true)).toBeUndefined()
  })
})

describe('sanitizeInt / sanitizeEnum', () => {
  it('rounds and clamps finite numbers, rejects the rest', () => {
    expect(sanitizeInt(7.6, 0, 10)).toBe(8)
    expect(sanitizeInt(99, 0, 10)).toBe(10)
    expect(sanitizeInt(Number.NaN, 0, 10)).toBeUndefined()
    expect(sanitizeInt(Number.POSITIVE_INFINITY, 0, 10)).toBeUndefined()
    expect(sanitizeInt('5', 0, 10)).toBeUndefined()
  })

  it('accepts only listed values', () => {
    expect(sanitizeEnum('left', ['left', 'right'])).toBe('left')
    expect(sanitizeEnum('top', ['left', 'right'])).toBeUndefined()
  })
})

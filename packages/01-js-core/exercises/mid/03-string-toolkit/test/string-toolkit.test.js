import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import {
  capitalizeWords,
  countWords,
  slugify,
  template,
  truncate,
} from '../src/index.js'

describe('slugify', () => {
  describe('correctness', () => {
    it('lowercases, dashes spaces, strips punctuation', () => {
      expect(slugify('Hello, World!')).toBe('hello-world')
      expect(slugify('The Quick Brown Fox')).toBe('the-quick-brown-fox')
    })
    it('collapses consecutive dashes from stripped punctuation', () => {
      expect(slugify('a -- b')).toBe('a-b')
      expect(slugify('a & b & c')).toBe('a-b-c')
    })
    it('keeps unicode digits', () => {
      expect(slugify('Product 123')).toBe('product-123')
      expect(slugify('v2 Release')).toBe('v2-release')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('is empty for the empty string', () => {
      expect(slugify('')).toBe('')
    })
    it('treats tabs, newlines and carriage returns as whitespace', () => {
      expect(slugify('\tHello\nWorld\r')).toBe('hello-world')
    })
    it('trims literal dash boundaries', () => {
      expect(slugify('---Hello---')).toBe('hello')
      expect(slugify('  Version ٢ -- 3  ')).toBe('version-٢-3')
    })
    it('handles leading/trailing/multiple spaces', () => {
      expect(slugify('  Hello   World  ')).toBe('hello-world')
    })
    it('preserves unicode letters (not ASCII-only)', () => {
      expect(slugify('Café Münchën')).toBe('café-münchën')
      expect(slugify('Ñandú Grande')).toBe('ñandú-grande')
    })
    it('drops underscores and emoji/symbols', () => {
      expect(slugify('foo_bar')).toBe('foobar')
      expect(slugify('hi 😀 there')).toBe('hi-there')
    })
    it('is empty when nothing survives (punctuation-only / dash-only)', () => {
      expect(slugify('!!!')).toBe('')
      expect(slugify('---')).toBe('')
      expect(slugify('   ')).toBe('')
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(slugify, 'Hello, World!')
    })
  })
})

describe('truncate', () => {
  describe('correctness', () => {
    it('cuts and appends the ellipsis within max', () => {
      expect(truncate('hello world', 8)).toBe('hello w…')
      expect(truncate('hello world', 8)).toHaveLength(8)
    })
    it('leaves short strings untouched', () => {
      expect(truncate('hi', 8)).toBe('hi')
    })
    it('leaves an exactly-max string untouched', () => {
      expect(truncate('exactly8', 8)).toBe('exactly8')
    })
    it('accepts a custom ellipsis and still budgets it into max', () => {
      expect(truncate('hello world', 7, '...')).toBe('hell...')
      expect(truncate('hello world', 7, '...')).toHaveLength(7)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty string is returned unchanged', () => {
      expect(truncate('', 5)).toBe('')
    })
    it('when ellipsis length equals max, the result is just the ellipsis', () => {
      expect(truncate('hello', 3, '...')).toBe('...')
      expect(truncate('hello', 3, '...')).toHaveLength(3)
    })
    it('one char over max triggers truncation', () => {
      expect(truncate('abcdef', 5)).toBe('abcd…')
      expect(truncate('abcdef', 5)).toHaveLength(5)
    })
    it('never exceeds max when the ellipsis does not fit', () => {
      // `max - ellipsis.length` goes negative here, and slice(0, -n) counts from the END
      // — a naive implementation returns MORE of the string the smaller max gets.
      expect(truncate('hello', 0)).toBe('')
      expect(truncate('hello', 1)).toBe('…')
      expect(truncate('hello', 2, '...')).toBe('..')
      for (const max of [0, 1, 2, 3]) {
        expect(truncate('hello world', max, '...').length).toBeLessThanOrEqual(max)
      }
    })
    it('rejects a max that is not a non-negative integer', () => {
      expect(() => truncate('hello', -1)).toThrow(RangeError)
      expect(() => truncate('hello', 1.5)).toThrow(RangeError)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(truncate, 'hello world', 8)
    })
  })
})

describe('capitalizeWords', () => {
  describe('correctness', () => {
    it('title-cases each word', () => {
      expect(capitalizeWords('the quick fox')).toBe('The Quick Fox')
    })
    it('lower-cases the tail of already-upper words', () => {
      expect(capitalizeWords('the QUICK fox')).toBe('The Quick Fox')
      expect(capitalizeWords('HELLO WORLD')).toBe('Hello World')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty string is empty', () => {
      expect(capitalizeWords('')).toBe('')
    })
    it('normalizes surrounding and repeated whitespace to single spaces', () => {
      expect(capitalizeWords('  the   quick  fox ')).toBe('The Quick Fox')
    })
    it('treats tabs and newlines as separators', () => {
      expect(capitalizeWords('the\tquick\nfox')).toBe('The Quick Fox')
    })
    it('capitalizes single-character words', () => {
      expect(capitalizeWords('a b c')).toBe('A B C')
    })
    it('is unicode-aware for the leading letter', () => {
      expect(capitalizeWords('münchën café')).toBe('Münchën Café')
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(capitalizeWords, 'the QUICK fox')
    })
  })
})

describe('countWords', () => {
  describe('correctness', () => {
    it('counts whitespace-separated tokens', () => {
      expect(countWords('one two three')).toBe(3)
      expect(countWords('single')).toBe(1)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty and whitespace-only strings are 0', () => {
      expect(countWords('')).toBe(0)
      expect(countWords('   ')).toBe(0)
    })
    it('ignores leading/trailing/repeated whitespace', () => {
      expect(countWords('  one   two three ')).toBe(3)
    })
    it('counts tabs and newlines as separators', () => {
      expect(countWords('one\ttwo\nthree')).toBe(3)
    })
    it('keeps punctuation attached to its token', () => {
      expect(countWords('hello, world!')).toBe(2)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(countWords, '  one   two three ')
    })
  })
})

describe('template', () => {
  describe('correctness', () => {
    it('substitutes placeholders', () => {
      expect(template('Hi {{name}}!', { name: 'Ada' })).toBe('Hi Ada!')
      expect(template('{{a}}-{{b}}', { a: 'x', b: 'y' })).toBe('x-y')
    })
    it('substitutes a repeated placeholder every time', () => {
      expect(template('{{a}}{{a}}{{a}}', { a: 'z' })).toBe('zzz')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty template yields empty string', () => {
      expect(template('', {})).toBe('')
    })
    it('replaces a missing key with an empty string', () => {
      expect(template('Hi {{name}}!', {})).toBe('Hi !')
      expect(template('{{a}}{{b}}', { a: 'x' })).toBe('x')
    })
    it('stringifies falsy-but-present values (0, false, "")', () => {
      expect(template('n={{n}}', { n: 0 })).toBe('n=0')
      expect(template('b={{b}}', { b: false })).toBe('b=false')
      expect(template('e={{e}}', { e: '' })).toBe('e=')
    })
    it('a key present but explicitly undefined renders "undefined"', () => {
      expect(template('{{x}}', { x: undefined })).toBe('undefined')
    })
    it('leaves placeholders that are not \\w+ literal (dots, spaces)', () => {
      expect(template('{{a.b}}', { 'a.b': 'x' })).toBe('{{a.b}}')
      expect(template('{{ name }}', { name: 'x' })).toBe('{{ name }}')
    })
    it('resolves own keys only — inherited members never leak into output', () => {
      // `key in vars` walks the prototype chain, so {{constructor}} would render
      // "function Object() { [native code] }" straight into the output.
      const vars = Object.create({ inherited: 'secret' })
      vars.name = 'Ada'
      expect(template('{{name}}/{{inherited}}/{{constructor}}/{{toString}}', vars)).toBe(
        'Ada///',
      )
    })
    it('treats an own "__proto__" key as an ordinary variable', () => {
      expect(template('{{__proto__}}', JSON.parse('{"__proto__":"safe"}'))).toBe('safe')
    })
    it('accepts a null-prototype vars object', () => {
      const vars = Object.freeze(Object.assign(Object.create(null), { name: 'Ada' }))
      expect(template('{{name}} {{missing}}', vars)).toBe('Ada ')
      expect(vars.name).toBe('Ada')
    })
    it('inserts replacement text literally ($& and $1 are not expanded)', () => {
      // The second argument to String#replace treats $& / $1 / $$ as patterns; a
      // callback-based implementation is immune, a string-concat one is not.
      expect(template('{{x}}/{{x}}/{{y}}', { x: '$&', y: '$1/$$' })).toBe('$&/$&/$1/$$')
    })
    it('does not recursively expand substituted text', () => {
      // A second pass would let user data inject placeholders — template injection.
      expect(template('{{a}}', { a: '{{b}}', b: 'X' })).toBe('{{b}}')
    })
    it('leaves text with no placeholders unchanged', () => {
      expect(template('nothing to do', { a: 1 })).toBe('nothing to do')
    })
  })

  describe('purity', () => {
    it('does not mutate the vars object (frozen vars still render)', () => {
      const vars = deepFreeze({ name: 'Ada' })
      expect(template('Hi {{name}}!', vars)).toBe('Hi Ada!')
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(template, 'Hi {{name}}!', { name: 'Ada' })
    })
  })
})

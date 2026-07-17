import { describe, expect, it } from 'vitest'
import {
  capitalizeWords,
  countWords,
  slugify,
  template,
  truncate,
} from '../src/index.js'

describe('string-toolkit — normal cases', () => {
  it('slugify lowercases, dashes spaces, strips punctuation', () => {
    expect(slugify('Hello, World!')).toBe('hello-world')
    expect(slugify('The Quick Brown Fox')).toBe('the-quick-brown-fox')
  })

  it('slugify collapses consecutive dashes', () => {
    expect(slugify('a -- b')).toBe('a-b')
    expect(slugify('a & b & c')).toBe('a-b-c')
  })

  it('truncate cuts and appends the ellipsis within max', () => {
    expect(truncate('hello world', 8)).toBe('hello w…')
    expect(truncate('hello world', 8).length).toBe(8)
  })

  it('truncate leaves short strings untouched', () => {
    expect(truncate('hi', 8)).toBe('hi')
    expect(truncate('exactly8', 8)).toBe('exactly8')
  })

  it('truncate accepts a custom ellipsis', () => {
    expect(truncate('hello world', 7, '...')).toBe('hell...')
    expect(truncate('hello world', 7, '...').length).toBe(7)
  })

  it('capitalizeWords title-cases each word', () => {
    expect(capitalizeWords('the quick fox')).toBe('The Quick Fox')
    expect(capitalizeWords('the QUICK fox')).toBe('The Quick Fox')
  })

  it('countWords counts tokens', () => {
    expect(countWords('one two three')).toBe(3)
    expect(countWords('single')).toBe(1)
  })

  it('template substitutes placeholders', () => {
    expect(template('Hi {{name}}!', { name: 'Ada' })).toBe('Hi Ada!')
    expect(template('{{a}}-{{b}}', { a: 'x', b: 'y' })).toBe('x-y')
  })
})

describe('string-toolkit — edge cases', () => {
  it('handles the empty string', () => {
    expect(slugify('')).toBe('')
    expect(truncate('', 5)).toBe('')
    expect(capitalizeWords('')).toBe('')
    expect(countWords('')).toBe(0)
    expect(template('', {})).toBe('')
  })

  it('slugify handles leading/trailing/multiple spaces', () => {
    expect(slugify('  Hello   World  ')).toBe('hello-world')
  })

  it('capitalizeWords normalizes surrounding and repeated whitespace', () => {
    expect(capitalizeWords('  the   quick  fox ')).toBe('The Quick Fox')
  })

  it('countWords ignores leading/trailing/repeated whitespace', () => {
    expect(countWords('  one   two three ')).toBe(3)
    expect(countWords('   ')).toBe(0)
  })

  it('template replaces a missing key with an empty string', () => {
    expect(template('Hi {{name}}!', {})).toBe('Hi !')
    expect(template('{{a}}{{b}}', { a: 'x' })).toBe('x')
  })

  it('slugify preserves unicode letters', () => {
    expect(slugify('Café Münchën')).toBe('café-münchën')
    expect(slugify('Ñandú Grande')).toBe('ñandú-grande')
  })
})

import { describe, expect, it } from 'vitest'
import { initials, slug, titleCase, truncate } from '../src/index.js'

describe('initials', () => {
  it('takes the first letter of each word, uppercased', () => {
    expect(initials('Ada Lovelace')).toBe('AL')
  })
  it('works for several representative names', () => {
    expect(initials('grace hopper')).toBe('GH')
    expect(initials('Alan Mathison Turing')).toBe('AMT')
  })
  it('returns a single initial for a one-word name', () => {
    expect(initials('Cher')).toBe('C')
  })
  it('returns an empty string for an empty name', () => {
    expect(initials('')).toBe('')
  })
  it('returns an empty string for an all-whitespace name', () => {
    expect(initials(' \t\n  ')).toBe('')
  })
  it('ignores extra whitespace between and around words', () => {
    expect(initials('  ada   lovelace  ')).toBe('AL')
  })
})

describe('slug', () => {
  it('lowercases and turns spaces into dashes', () => {
    expect(slug('Hello World')).toBe('hello-world')
  })
  it('works for several representative inputs', () => {
    expect(slug('My First Post')).toBe('my-first-post')
    expect(slug('ALREADY UPPER')).toBe('already-upper')
  })
  it('trims edge whitespace so there is no leading or trailing dash', () => {
    expect(slug('  Foo Bar  ')).toBe('foo-bar')
  })
  it('collapses runs of whitespace into a single dash', () => {
    expect(slug('a   b')).toBe('a-b')
  })
  it('preserves punctuation while collapsing tabs and newlines', () => {
    expect(slug('  Hello,\tWorld!\nAgain?  ')).toBe('hello,-world!-again?')
  })
})

describe('truncate', () => {
  it('appends an ellipsis when the string is longer than n', () => {
    expect(truncate('hello world', 5)).toBe('hello…')
  })
  it('returns the string unchanged when it is not longer than n', () => {
    expect(truncate('hi', 5)).toBe('hi')
  })
  it('returns the string unchanged when its length is exactly n', () => {
    expect(truncate('hello', 5)).toBe('hello')
  })
  it('keeps exactly n characters before the ellipsis', () => {
    expect(truncate('abcdef', 3)).toBe('abc…')
  })
  it('returns only the ellipsis for a non-empty string when n is zero', () => {
    expect(truncate('hello', 0)).toBe('…')
  })
})

describe('titleCase', () => {
  it('uppercases the first letter of each word', () => {
    expect(titleCase('hello world')).toBe('Hello World')
  })
  it('lowercases the rest of each word', () => {
    // Not just "capitalize first letter" — the tail must be lowered too.
    expect(titleCase('hELLO wORLD')).toBe('Hello World')
  })
  it('works for several representative inputs', () => {
    expect(titleCase('the quick brown fox')).toBe('The Quick Brown Fox')
    expect(titleCase('ada')).toBe('Ada')
  })
  it('returns an empty string for an empty input', () => {
    expect(titleCase('')).toBe('')
  })
})

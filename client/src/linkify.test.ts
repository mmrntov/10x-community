// Web addresses in user text (specs/extras.md, section 2, and test 3-4).
import { describe, expect, test } from 'vitest'
import { linkify } from './linkify'

const links = (text: string) => linkify(text).filter((piece) => 'href' in piece).map((piece) => piece.text)

describe('linkify', () => {
  test('an address becomes a link, and the text around it stays', () => {
    expect(linkify('ראו https://react.dev עכשיו')).toEqual([
      { text: 'ראו ' }, { text: 'https://react.dev', href: 'https://react.dev/' }, { text: ' עכשיו' },
    ])
  })

  test('punctuation at the end is not part of the link', () => {
    expect(links('https://a.b/c.')).toEqual(['https://a.b/c'])
    expect(links('מעולה https://a.b/c!?')).toEqual(['https://a.b/c'])
  })

  test('a ")" from outside the address is left out, and one that belongs to it stays', () => {
    expect(links('(https://a.b/c)')).toEqual(['https://a.b/c'])
    expect(links('https://en.wikipedia.org/wiki/Tree_(data_structure)')).toEqual(['https://en.wikipedia.org/wiki/Tree_(data_structure)'])
  })

  test('upper-case HTTPS, http, and an address after a line break', () => {
    expect(links('HTTPS://A.B')).toEqual(['HTTPS://A.B'])
    expect(links('http://a.b')).toEqual(['http://a.b'])
    expect(links('a\nhttps://a.b')).toEqual(['https://a.b'])
  })

  test('the href is the checked address, and the shown text is the original', () => {
    expect(linkify('HTTPS://A.B')).toEqual([{ text: 'HTTPS://A.B', href: 'https://a.b/' }])
  })

  test('anything that is not an http(s) address with a host stays text', () => {
    for (const text of ['https://', 'javascript:alert(1)', 'javascript:https://x', 'data:text/html,<b>x</b>', '<b>x</b>', 'xhttps://a.b']) {
      expect(linkify(text)).toEqual([{ text }])
    }
  })

  test('quotes and hidden direction marks at the end are left out', () => {
    expect(links('"https://a.b"')).toEqual(['https://a.b'])
    expect(links('https://a.b» ו-https://c.d\u200F')).toEqual(['https://a.b', 'https://c.d'])
  })

  test('an address with a user name before "@" stays text', () => {
    expect(linkify('https://google.com@evil.com')).toEqual([{ text: 'https://google.com@evil.com' }])
  })

  test('many ")" at the end are quick', () => {
    const start = performance.now()
    expect(links(`https://a.b${')'.repeat(20_000)}`)).toEqual(['https://a.b'])
    expect(performance.now() - start).toBeLessThan(1000)
  })

  test('two addresses in one text', () => {
    expect(links('https://a.b ו-https://c.d')).toEqual(['https://a.b', 'https://c.d'])
  })
})

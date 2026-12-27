import { Fragment } from 'react'
import { linkify, type Piece } from '../linkify'

/** User text with its web addresses as links. Everything else stays text, never HTML (specs/extras.md). */
export function LinkifiedText({ text, pieces = linkify(text) }: { text: string; pieces?: Piece[] }) {
  return pieces.map((piece, index) =>
    'href' in piece ? (
      <a key={index} href={piece.href} dir="ltr" target="_blank" rel="noopener noreferrer nofollow"
        className="font-medium text-brand underline wrap-anywhere hover:text-brand-dark"
        // A link inside a post card must not also open the post.
        onClick={(event) => event.stopPropagation()} onAuxClick={(event) => event.stopPropagation()}>
        {piece.text}
      </a>
    ) : (
      <Fragment key={index}>{piece.text}</Fragment>
    ),
  )
}

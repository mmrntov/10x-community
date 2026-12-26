/** The text to show for a failed action: the server's Hebrew message, or a general one. */
export const errorMessage = (failure: unknown) => (failure instanceof Error ? failure.message : 'משהו השתבש. נסה שוב.')

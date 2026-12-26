/** "תגובה אחת", "3 תגובות": in Hebrew, one is written as a word. */
export const countText = (amount: number, one: string, many: string) => (amount === 1 ? one : `${amount} ${many}`)

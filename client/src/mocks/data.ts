// All mock data for stage 1, in one place (specs/stage-1.md). Screens never import this file directly.
import type { Comment, Like, Post, User } from './types'

export const users: User[] = [
  { id: 'u1', name: 'דנה לוי', avatarUrl: '/avatars/u1.svg', bio: 'מפתחת Frontend, לומדת לבנות עם AI.' },
  {
    id: 'u2',
    name: 'אלכסנדרה מרים בן־דוד ויינשטיין־רוזנבלום מקריית שמונה העליונה',
    avatarUrl: '/avatars/u2.svg',
    bio: 'שם ארוך במיוחד, כדי לבדוק שהוא נשבר כמו שצריך.',
  },
  { id: 'u3', name: 'Noam Cohen', avatarUrl: null, bio: null },
  { id: 'u4', name: 'מיכל אברהם', avatarUrl: '/avatars/u4.svg', bio: 'עוד לא פרסמתי כלום, אבל אני קוראת הכול.' },
  { id: 'u5', name: 'יוסי מזרחי', avatarUrl: '/avatars/u5.svg', bio: 'Backend, מסדי נתונים ו-DevOps.' },
]

/** The signed-in user until stage 3 adds real sign-in: the first user in the list. */
export const currentUserId = users[0].id

export const posts: Post[] = [
  { id: 'p1', authorId: 'u2', minutesAgo: 12, content: 'סיימתי היום את התרגיל של ה-subagents. מי עוד הצליח לגרום ל-reviewer למצוא באגים אמיתיים?' },
  { id: 'p2', authorId: 'u5', minutesAgo: 45, content: 'זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בת' },
  {
    id: 'p3',
    authorId: 'u3',
    minutesAgo: 90,
    content: 'מילה ארוכה בלי רווחים: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  },
  { id: 'p4', authorId: 'u3', minutesAgo: 180, content: 'Just shipped my first Claude Code workflow with plan mode. Highly recommended!' },
  { id: 'p5', authorId: 'u1', minutesAgo: 300, content: 'שלושה דברים שלמדתי השבוע:\n1. לכתוב אפיון לפני הקוד.\n2. branch לכל שינוי.\n3. לתת ל-agent לבדוק את עצמו.' },
  { id: 'p6', authorId: 'u5', minutesAgo: 420, content: 'מישהו יודע איך מריצים Prisma migrations ב-WSL?' },
  { id: 'p7', authorId: 'u2', minutesAgo: 600, content: 'הפרומפט הכי שימושי שלי: "לפני שאתה כותב קוד, תגיד לי מה אתה הולך לשנות".' },
  { id: 'p8', authorId: 'u1', minutesAgo: 1440, content: 'שאלה לכולם: Tailwind או CSS רגיל?' },
  { id: 'p9', authorId: 'u3', minutesAgo: 2880, content: 'בניתי מסך התחברות עם Google. לקח לי שלוש שעות, ואת רובן על הגדרות.' },
  { id: 'p10', authorId: 'u5', minutesAgo: 4320, content: 'טיפ: npm run check לפני כל commit חוסך הרבה כאב ראש.' },
  { id: 'p11', authorId: 'u2', minutesAgo: 10080, content: 'שבוע ראשון בקורס! מתרגשת.' },
  { id: 'p12', authorId: 'u1', minutesAgo: 20160, content: 'שלום לכולם, אני דנה 👋' },
]

export const comments: Comment[] = [
  { id: 'c1', postId: 'p1', authorId: 'u1', minutesAgo: 10, content: 'כן! הוא מצא אצלי בדיקה שתמיד עוברת.' },
  { id: 'c2', postId: 'p1', authorId: 'u3', minutesAgo: 9, content: 'Same here, it caught a missing edge case.' },
  { id: 'c3', postId: 'p1', authorId: 'u5', minutesAgo: 8, content: 'אצלי הוא בעיקר תיקן ניסוחים 😅' },
  { id: 'c4', postId: 'p1', authorId: 'u4', minutesAgo: 6, content: 'איך כתבתם את ההוראות שלו?' },
  { id: 'c5', postId: 'p1', authorId: 'u2', minutesAgo: 5, content: 'הוראות קצרות: אפיון, באגים, אבטחה וקריאות.' },
  { id: 'c6', postId: 'p1', authorId: 'u1', minutesAgo: 2, content: 'תודה, אנסה.' },
  { id: 'c7', postId: 'p2', authorId: 'u1', minutesAgo: 40, content: 'קראתי עד הסוף 🙂' },
  { id: 'c8', postId: 'p2', authorId: 'u3', minutesAgo: 30, content: 'TL;DR?' },
  { id: 'c9', postId: 'p3', authorId: 'u5', minutesAgo: 80, content: 'זה שובר אצלך את המסך?' },
  { id: 'c10', postId: 'p5', authorId: 'u4', minutesAgo: 200, content: 'מסכימה עם כל השלושה.' },
]

export const likes: Like[] = [
  { postId: 'p1', userId: 'u1' },
  { postId: 'p1', userId: 'u3' },
  { postId: 'p1', userId: 'u5' },
  { postId: 'p2', userId: 'u1' },
  { postId: 'p2', userId: 'u2' },
  { postId: 'p3', userId: 'u4' },
  { postId: 'p4', userId: 'u1' },
  { postId: 'p4', userId: 'u2' },
  { postId: 'p5', userId: 'u2' },
  { postId: 'p5', userId: 'u3' },
  { postId: 'p5', userId: 'u4' },
  { postId: 'p7', userId: 'u5' },
  { postId: 'p8', userId: 'u3' },
  { postId: 'p9', userId: 'u1' },
  { postId: 'p10', userId: 'u2' },
]

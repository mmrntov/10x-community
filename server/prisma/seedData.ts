// Seed data (specs/stage-2.md, "נתוני בסיס"). Users, comments and likes are the stage 1 mock data.
// Times are minutes before the moment the seed runs.
export type SeedUser = { id: string; name: string; avatarUrl: string | null; bio: string | null; email: string }
export type SeedPost = { id: string; authorId: string; minutesAgo: number; content: string }
export type SeedComment = SeedPost & { postId: string }
export type SeedLike = { postId: string; userId: string }

export const users: SeedUser[] = [
  { id: 'seed-u1', email: 'dana@example.com', name: 'דנה לוי', avatarUrl: '/avatars/u1.svg', bio: 'מפתחת Frontend, לומדת לבנות עם AI.' },
  {
    id: 'seed-u2',
    email: 'alexandra@example.com',
    name: 'אלכסנדרה מרים בן־דוד ויינשטיין־רוזנבלום מקריית שמונה העליונה',
    avatarUrl: '/avatars/u2.svg',
    bio: 'שם ארוך במיוחד, כדי לבדוק שהוא נשבר כמו שצריך.',
  },
  { id: 'seed-u3', email: 'noam@example.com', name: 'Noam Cohen', avatarUrl: null, bio: null },
  { id: 'seed-u4', email: 'michal@example.com', name: 'מיכל אברהם', avatarUrl: '/avatars/u4.svg', bio: 'עוד לא פרסמתי כלום, אבל אני קוראת הכול.' },
  { id: 'seed-u5', email: 'yossi@example.com', name: 'יוסי מזרחי', avatarUrl: '/avatars/u5.svg', bio: 'Backend, מסדי נתונים ו-DevOps.' },
]

export const posts: SeedPost[] = [
  { id: 'seed-p1', authorId: 'seed-u2', minutesAgo: 12, content: 'סיימתי היום את התרגיל של ה-subagents. מי עוד הצליח לגרום ל-reviewer למצוא באגים אמיתיים?' },
  { id: 'seed-p2', authorId: 'seed-u5', minutesAgo: 45, content: 'זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בת' },
  {
    id: 'seed-p3',
    authorId: 'seed-u3',
    minutesAgo: 90,
    content: 'מילה ארוכה בלי רווחים: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  },
  { id: 'seed-p4', authorId: 'seed-u3', minutesAgo: 180, content: 'Just shipped my first Claude Code workflow with plan mode. Highly recommended!' },
  { id: 'seed-p5', authorId: 'seed-u1', minutesAgo: 300, content: 'שלושה דברים שלמדתי השבוע:\n1. לכתוב אפיון לפני הקוד.\n2. branch לכל שינוי.\n3. לתת ל-agent לבדוק את עצמו.' },
  { id: 'seed-p6', authorId: 'seed-u5', minutesAgo: 420, content: 'מישהו יודע איך מריצים Prisma migrations ב-WSL?' },
  { id: 'seed-p7', authorId: 'seed-u2', minutesAgo: 600, content: 'הפרומפט הכי שימושי שלי: "לפני שאתה כותב קוד, תגיד לי מה אתה הולך לשנות".' },
  { id: 'seed-p8', authorId: 'seed-u1', minutesAgo: 1440, content: 'שאלה לכולם: Tailwind או CSS רגיל?' },
  { id: 'seed-p9', authorId: 'seed-u3', minutesAgo: 2880, content: 'בניתי מסך התחברות עם Google. לקח לי שלוש שעות, ואת רובן על הגדרות.' },
  { id: 'seed-p10', authorId: 'seed-u5', minutesAgo: 4320, content: 'טיפ: npm run check לפני כל commit חוסך הרבה כאב ראש.' },
  { id: 'seed-p11', authorId: 'seed-u2', minutesAgo: 10080, content: 'שבוע ראשון בקורס! מתרגשת.' },
  { id: 'seed-p12', authorId: 'seed-u1', minutesAgo: 20160, content: 'שלום לכולם, אני דנה 👋' },
  { id: 'seed-p13', authorId: 'seed-u5', minutesAgo: 25920, content: 'שאלה על Express 5: מישהו כבר עבר מ-4? מה נשבר לכם?' },
  { id: 'seed-p14', authorId: 'seed-u3', minutesAgo: 27360, content: 'Reminder: never commit your .env file. Ask me how I know.' },
  { id: 'seed-p15', authorId: 'seed-u2', minutesAgo: 28800, content: 'עשיתי היום את הסקירה הראשונה שלי עם subagent. הוא מצא שלוש בעיות שלא ראיתי.' },
  { id: 'seed-p16', authorId: 'seed-u1', minutesAgo: 30240, content: 'מה ההבדל בין PUT ל-PATCH? מצאתי עשרה הסברים שונים.' },
  { id: 'seed-p17', authorId: 'seed-u5', minutesAgo: 31680, content: 'PostgreSQL ב-Neon עלה תוך דקה. ממליץ.' },
  { id: 'seed-p18', authorId: 'seed-u2', minutesAgo: 33120, content: 'כתבתי אפיון של עמוד אחד לפני הקוד, והקוד יצא פשוט יותר. מפתיע.' },
  { id: 'seed-p19', authorId: 'seed-u3', minutesAgo: 34560, content: 'Tip: run the tests before you ask the agent to fix them. It saves a round.' },
  { id: 'seed-p20', authorId: 'seed-u1', minutesAgo: 36000, content: 'מישהו רוצה לתרגל איתי סקירת קוד ביום חמישי?' },
  { id: 'seed-p21', authorId: 'seed-u5', minutesAgo: 37440, content: 'למדתי היום מה זה cascade delete. מחקתי פוסט, והתגובות נעלמו איתו.' },
  { id: 'seed-p22', authorId: 'seed-u2', minutesAgo: 38880, content: 'הטיפ שלי לשבוע: לבקש מה-agent להסביר מה הוא עומד לעשות, לפני שהוא עושה.' },
  { id: 'seed-p23', authorId: 'seed-u3', minutesAgo: 40320, content: 'Hebrew and English in the same post? dir=auto handles it.' },
  { id: 'seed-p24', authorId: 'seed-u1', minutesAgo: 41760, content: 'סיכום שיעור 2 אצלי במחברת. מי שרוצה, תכתבו לי.' },
  { id: 'seed-p25', authorId: 'seed-u5', minutesAgo: 43200, content: 'פוסט ראשון שלי פה. Backend זה הבית שלי.' },
]

export const comments: SeedComment[] = [
  { id: 'seed-c1', postId: 'seed-p1', authorId: 'seed-u1', minutesAgo: 10, content: 'כן! הוא מצא אצלי בדיקה שתמיד עוברת.' },
  { id: 'seed-c2', postId: 'seed-p1', authorId: 'seed-u3', minutesAgo: 9, content: 'Same here, it caught a missing edge case.' },
  { id: 'seed-c3', postId: 'seed-p1', authorId: 'seed-u5', minutesAgo: 8, content: 'אצלי הוא בעיקר תיקן ניסוחים 😅' },
  { id: 'seed-c4', postId: 'seed-p1', authorId: 'seed-u4', minutesAgo: 6, content: 'איך כתבתם את ההוראות שלו?' },
  { id: 'seed-c5', postId: 'seed-p1', authorId: 'seed-u2', minutesAgo: 5, content: 'הוראות קצרות: אפיון, באגים, אבטחה וקריאות.' },
  { id: 'seed-c6', postId: 'seed-p1', authorId: 'seed-u1', minutesAgo: 2, content: 'תודה, אנסה.' },
  { id: 'seed-c7', postId: 'seed-p2', authorId: 'seed-u1', minutesAgo: 40, content: 'קראתי עד הסוף 🙂' },
  { id: 'seed-c8', postId: 'seed-p2', authorId: 'seed-u3', minutesAgo: 30, content: 'TL;DR?' },
  { id: 'seed-c9', postId: 'seed-p3', authorId: 'seed-u5', minutesAgo: 80, content: 'זה שובר אצלך את המסך?' },
  { id: 'seed-c10', postId: 'seed-p5', authorId: 'seed-u4', minutesAgo: 200, content: 'מסכימה עם כל השלושה.' },
]

export const likes: SeedLike[] = [
  { postId: 'seed-p1', userId: 'seed-u1' },
  { postId: 'seed-p1', userId: 'seed-u3' },
  { postId: 'seed-p1', userId: 'seed-u5' },
  { postId: 'seed-p2', userId: 'seed-u1' },
  { postId: 'seed-p2', userId: 'seed-u2' },
  { postId: 'seed-p3', userId: 'seed-u4' },
  { postId: 'seed-p4', userId: 'seed-u1' },
  { postId: 'seed-p4', userId: 'seed-u2' },
  { postId: 'seed-p5', userId: 'seed-u2' },
  { postId: 'seed-p5', userId: 'seed-u3' },
  { postId: 'seed-p5', userId: 'seed-u4' },
  { postId: 'seed-p7', userId: 'seed-u5' },
  { postId: 'seed-p8', userId: 'seed-u3' },
  { postId: 'seed-p9', userId: 'seed-u1' },
  { postId: 'seed-p10', userId: 'seed-u2' },
]

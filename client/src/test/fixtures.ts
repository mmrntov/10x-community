// Fake server answers for the screen tests only (specs/stage-2.md): `fetch` is replaced by `fakeFetch`,
// so the screens are tested with loading, errors and empty lists, without a real server.
// The data is the stage 1 sample data. Times are minutes before the fixed test clock (test/clock.ts).
type User = { id: string; name: string; avatarUrl: string | null; bio: string | null }
type StoredPost = { id: string; authorId: string; minutes: number; content: string }
type StoredComment = StoredPost & { postId: string }
type Like = { postId: string; userId: string }

/** The signed-in user of the request being answered, from its token. */
let ME = 'u1'
/** The token every test starts signed in with (test/setup.ts): דנה לוי. */
export const START_TOKEN = 'fake-token-u1'
/** Sign-in details of the fake users. Made-up values, for tests only. */
export const LOGIN = { email: 'dana@example.com', password: 'correct-password' }
export const INVITE_CODE = 'TESTCODE1234'
const PAGE_SIZE = 20

const users: User[] = [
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


const posts: StoredPost[] = [
  { id: 'p1', authorId: 'u2', minutes: 12, content: 'סיימתי היום את התרגיל של ה-subagents. מי עוד הצליח לגרום ל-reviewer למצוא באגים אמיתיים?' },
  { id: 'p2', authorId: 'u5', minutes: 45, content: 'זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בתוך הכרטיס ולא יוצא ממנו. זה פוסט ארוך במיוחד, כדי לבדוק שטקסט ארוך נשבר לשורות בת' },
  {
    id: 'p3',
    authorId: 'u3',
    minutes: 90,
    content: 'מילה ארוכה בלי רווחים: aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  },
  { id: 'p4', authorId: 'u3', minutes: 180, content: 'Just shipped my first Claude Code workflow with plan mode. Highly recommended!' },
  { id: 'p5', authorId: 'u1', minutes: 300, content: 'שלושה דברים שלמדתי השבוע:\n1. לכתוב אפיון לפני הקוד.\n2. branch לכל שינוי.\n3. לתת ל-agent לבדוק את עצמו.' },
  { id: 'p6', authorId: 'u5', minutes: 420, content: 'מישהו יודע איך מריצים Prisma migrations ב-WSL?' },
  { id: 'p7', authorId: 'u2', minutes: 600, content: 'הפרומפט הכי שימושי שלי: "לפני שאתה כותב קוד, תגיד לי מה אתה הולך לשנות".' },
  { id: 'p8', authorId: 'u1', minutes: 1440, content: 'שאלה לכולם: Tailwind או CSS רגיל?' },
  { id: 'p9', authorId: 'u3', minutes: 2880, content: 'בניתי מסך התחברות עם Google. לקח לי שלוש שעות, ואת רובן על הגדרות.' },
  { id: 'p10', authorId: 'u5', minutes: 4320, content: 'טיפ: npm run check לפני כל commit חוסך הרבה כאב ראש.' },
  { id: 'p11', authorId: 'u2', minutes: 10080, content: 'שבוע ראשון בקורס! מתרגשת.' },
  { id: 'p12', authorId: 'u1', minutes: 20160, content: 'שלום לכולם, אני דנה 👋' },
]

const comments: StoredComment[] = [
  { id: 'c1', postId: 'p1', authorId: 'u1', minutes: 10, content: 'כן! הוא מצא אצלי בדיקה שתמיד עוברת.' },
  { id: 'c2', postId: 'p1', authorId: 'u3', minutes: 9, content: 'Same here, it caught a missing edge case.' },
  { id: 'c3', postId: 'p1', authorId: 'u5', minutes: 8, content: 'אצלי הוא בעיקר תיקן ניסוחים 😅' },
  { id: 'c4', postId: 'p1', authorId: 'u4', minutes: 6, content: 'איך כתבתם את ההוראות שלו?' },
  { id: 'c5', postId: 'p1', authorId: 'u2', minutes: 5, content: 'הוראות קצרות: אפיון, באגים, אבטחה וקריאות.' },
  { id: 'c6', postId: 'p1', authorId: 'u1', minutes: 2, content: 'תודה, אנסה.' },
  { id: 'c7', postId: 'p2', authorId: 'u1', minutes: 40, content: 'קראתי עד הסוף 🙂' },
  { id: 'c8', postId: 'p2', authorId: 'u3', minutes: 30, content: 'TL;DR?' },
  { id: 'c9', postId: 'p3', authorId: 'u5', minutes: 80, content: 'זה שובר אצלך את המסך?' },
  { id: 'c10', postId: 'p5', authorId: 'u4', minutes: 200, content: 'מסכימה עם כל השלושה.' },
]

const likes: Like[] = [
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

type Post = { id: string; authorId: string; content: string; imageUrl?: string | null; createdAt: string; updatedAt: string }
type Answer = { status: number; body?: unknown }

// The original users, so a profile edit in one test does not reach the next.
const originalUsers = users.map((user) => ({ ...user }))
let state = fresh()
let extraUsers: User[] = []
const allUsers = () => [...users, ...extraUsers]
let failures: { method: string; path: RegExp; answer: Answer }[] = []
let gate: Promise<void> | null = null
let gateFor: RegExp | undefined
let down = false
/** Every request the screens made, as "METHOD /path". */
export const requests: string[] = []

function fresh() {
  const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
  return {
    posts: posts.map(({ minutes, ...post }): Post => ({ ...post, createdAt: at(minutes), updatedAt: at(minutes) })),
    comments: comments.map(({ minutes, ...comment }) => ({ ...comment, createdAt: at(minutes), editedAt: null as string | null })),
    likes: likes.map((like) => ({ ...like })),
    nextId: 1,
    tokens: new Map<string, string>([[START_TOKEN, 'u1']]),
    // u1 follows u2 at the start.
    follows: [{ followerId: 'u1', followingId: 'u2' }],
  }
}

/** Controls for tests. `reset` runs after every test (test/setup.ts). */
export const server = {
  reset() {
    users.splice(0, users.length, ...originalUsers.map((user) => ({ ...user })))
    state = fresh()
    extraUsers = []
    failures = []
    gate = null
    gateFor = undefined
    down = false
    requests.length = 0
  },
  /** The next matching request gets this answer instead. */
  failNext(method: string, path: RegExp, answer: Answer = { status: 500, body: errorBody('server_error', 'משהו השתבש. נסה שוב.') }) {
    failures.push({ method, path, answer })
  },
  /** The server stops answering: fetch fails, like a server that is not running. */
  goDown() {
    down = true
  },
  comeBack() {
    down = false
  },
  /** Requests wait until the returned function is called, to see the loading state. */
  /** Requests wait until the returned function is called. With a pattern, only matching requests wait. */
  hold(only?: RegExp) {
    let release = () => {}
    gate = new Promise((resolve) => (release = () => { gate = null; gateFor = undefined; resolve() }))
    gateFor = only
    return release
  },
  /** Adds older posts by an author, to get more than one page. */
  addOldPosts(count: number, authorId = 'u5') {
    for (let i = 0; i < count; i++) {
      const time = new Date(Date.UTC(2020, 0, 1) - i * 60_000).toISOString()
      state.posts.push({ id: `old${i}`, authorId, content: `פוסט ישן ${i}`, createdAt: time, updatedAt: time })
    }
  },
  /** Many likes on a post, from extra users. */
  addLikes(postId: string, count: number) {
    for (let i = 0; i < count; i++) {
      extraUsers.push({ id: `liker${i}`, name: `אוהד ${i}`, avatarUrl: null, bio: null })
      state.likes.push({ postId, userId: `liker${i}` })
    }
  },
  /** Adds a post with this text at the top of the feed. */
  addPost(content: string, authorId = 'u2', imageUrl: string | null = null) {
    const time = new Date().toISOString()
    state.posts.unshift({ id: `new${state.nextId++}`, authorId, content, imageUrl, createdAt: time, updatedAt: time })
  },
  /** Every token stops working, as when it expires: the next request gets 401. */
  expireTokens() {
    state.tokens.clear()
  },
  /** Who follows whom, instead of the start (u1 follows u2). */
  setFollows(follows: { followerId: string; followingId: string }[]) {
    state.follows = follows
  },
  /** Removes every post, for the empty feed. */
  removeAllPosts() {
    state.posts = []
  },
}

const errorBody = (code: string, message: string) => ({ error: { code, message } })
const notFound: Answer = { status: 404, body: errorBody('not_found', 'לא נמצא.') }
const forbidden: Answer = { status: 403, body: errorBody('forbidden', 'אין לך הרשאה לעשות את זה.') }
const author = (id: string) => {
  const { bio: _bio, ...rest } = allUsers().find((user) => user.id === id)!
  return rest
}
const newest = (a: Post, b: Post) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)

/** Like the server: only an https:// link, or nothing (specs/extras.md, section 3). */
function imageError(value: unknown): Answer | undefined {
  if (value === undefined || value === null) return undefined
  const fail = (message: string) => ({ status: 400, body: errorBody('validation', message) })
  if (typeof value !== 'string') return fail('קישור התמונה צריך להתחיל ב-https://.')
  const address = value.trim()
  if (address === '') return undefined
  let host = ''
  try {
    host = new URL(address).hostname
  } catch { /* not an address */ }
  if (!address.toLowerCase().startsWith('https://') || /\s/u.test(address) || host === '') return fail('קישור התמונה צריך להתחיל ב-https://.')
  if (address.length > 500) return fail('קישור התמונה יכול להיות עד 500 תווים.')
  return undefined
}

function toPost(post: Post) {
  return {
    ...post,
    imageUrl: post.imageUrl ?? null,
    authorId: undefined,
    author: author(post.authorId),
    likeCount: state.likes.filter((like) => like.postId === post.id).length,
    commentCount: state.comments.filter((comment) => comment.postId === post.id).length,
    likedByMe: state.likes.some((like) => like.postId === post.id && like.userId === ME),
  }
}

/** Like the real server: the cursor is the time and id of the last post, so it works after that post is deleted. */
function page(list: Post[], cursor: string | null): Answer {
  const sorted = list.toSorted(newest)
  let rest = sorted
  if (cursor) {
    const [createdAt, id] = cursor.split('|')
    if (!createdAt || !id) return { status: 400, body: errorBody('bad_request', 'הבקשה לא תקינה.') }
    rest = sorted.filter((post) => newest(post, { createdAt, id } as Post) > 0)
  }
  const items = rest.slice(0, PAGE_SIZE)
  const last = items.at(-1)
  const next = rest.length > PAGE_SIZE && last ? `${last.createdAt}|${last.id}` : null
  return { status: 200, body: { items: items.map(toPost), nextCursor: next } }
}

function likeState(postId: string): Answer {
  const { likeCount, likedByMe } = toPost(state.posts.find((post) => post.id === postId)!)
  return { status: 200, body: { likeCount, likedByMe } }
}

function contentError(content: unknown, max: number): Answer | null {
  if (typeof content !== 'string' || content.trim() === '') return { status: 400, body: errorBody('validation', 'צריך לכתוב משהו.') }
  if (content.trim().length > max) {
    return { status: 400, body: errorBody('validation', `אפשר לכתוב עד ${max.toLocaleString('en-US')} תווים.`) }
  }
  return null
}

const unauthorized: Answer = { status: 401, body: errorBody('unauthorized', 'צריך להתחבר.') }
const me = (id: string) => ({
  ...allUsers().find((user) => user.id === id)!,
  email: id === 'u1' ? LOGIN.email : `${id}@example.com`,
  hasPassword: true,
  followingCount: state.follows.filter((item) => item.followerId === id).length,
})
const followState = (id: string) => ({
  followerCount: state.follows.filter((item) => item.followingId === id).length,
  followedByMe: state.follows.some((item) => item.followerId === ME && item.followingId === id),
})

function signIn(userId: string, status = 200): Answer {
  const token = `fake-token-${userId}-${state.nextId++}`
  state.tokens.set(token, userId)
  return { status, body: { token, user: me(userId) } }
}

type Body = { content?: unknown; imageUrl?: unknown; email?: unknown; password?: unknown; name?: unknown; inviteCode?: unknown; credential?: unknown; avatarUrl?: unknown; bio?: unknown; currentPassword?: unknown; newPassword?: unknown }

/** Sign-up and sign-in, like the real server (specs/stage-3.md). */
function authAnswer(method: string, path: string, body: Body, token: string | null): Answer | null {
  if (method === 'POST' && path === '/api/auth/login') {
    const email = String(body.email ?? '').trim().toLowerCase()
    if (email === LOGIN.email && body.password === LOGIN.password) return signIn('u1')
    return { status: 401, body: errorBody('invalid_credentials', 'הדואר או הסיסמה שגויים.') }
  }
  if (method === 'POST' && path === '/api/auth/register') {
    if (String(body.password ?? '').length < 8) return { status: 400, body: errorBody('validation', 'הסיסמה צריכה להיות באורך 8 תווים לפחות.') }
    if (String(body.inviteCode ?? '').replace(/[\s-]/g, '').toUpperCase() !== INVITE_CODE) {
      return { status: 400, body: errorBody('validation', 'קוד ההזמנה לא תקין, או שפג תוקפו.') }
    }
    if (String(body.email ?? '').trim().toLowerCase() === LOGIN.email) return { status: 409, body: errorBody('conflict', 'הכתובת כבר רשומה. אפשר להתחבר.') }
    const user = { id: `nu${state.nextId++}`, name: String(body.name).trim(), avatarUrl: null, bio: null }
    extraUsers.push(user)
    return signIn(user.id, 201)
  }
  if (method === 'POST' && path === '/api/auth/google') {
    // "google-dana" is דנה's Google account; "google-new" is an account with no user yet.
    if (body.credential === 'google-dana') return signIn('u1')
    if (body.credential !== 'google-new') return { status: 401, body: errorBody('invalid_credentials', 'ההתחברות עם Google נכשלה. נסו שוב.') }
    if (!body.inviteCode) return { status: 403, body: errorBody('invite_required', 'כדי להצטרף צריך קוד הזמנה. הכניסו אותו במסך ההרשמה.') }
    if (String(body.inviteCode).replace(/[\s-]/g, '').toUpperCase() !== INVITE_CODE) {
      return { status: 400, body: errorBody('validation', 'קוד ההזמנה לא תקין, או שפג תוקפו.') }
    }
    const user = { id: `nu${state.nextId++}`, name: 'חבר מ-Google', avatarUrl: null, bio: null }
    extraUsers.push(user)
    return signIn(user.id, 201)
  }
  if (method === 'POST' && path === '/api/auth/logout') {
    if (!token || !state.tokens.has(token)) return unauthorized
    state.tokens.delete(token)
    return { status: 204 }
  }
  return null
}

function answer(method: string, url: URL, body: Body, token: string | null): Answer {
  const path = url.pathname
  const auth = authAnswer(method, path, body, token)
  if (auth) return auth
  // Everything else needs a valid token, and acts as its user.
  const userId = token ? state.tokens.get(token) : undefined
  if (!userId) return unauthorized
  ME = userId
  const cursor = url.searchParams.get('cursor')
  const route = (pattern: string) => path.match(new RegExp(`^/api${pattern}$`))?.slice(1).map(decodeURIComponent)
  const findPost = (id: string) => state.posts.find((post) => post.id === id)
  let match: string[] | undefined

  if (method === 'GET' && route('/me')) {
    return { status: 200, body: me(ME) }
  }
  // Like the real server for the checks the screens show; it does not count lengths or attempts.
  if (method === 'PATCH' && route('/me')) {
    const current = allUsers().find((item) => item.id === ME)!
    const name = body.name === undefined ? current.name : String(body.name).trim()
    if (!name) return { status: 400, body: errorBody('validation', 'צריך לכתוב שם.') }
    // A field that is not sent stays as it is.
    const avatar = body.avatarUrl === undefined ? current.avatarUrl : String(body.avatarUrl).trim() || null
    if (avatar && !avatar.startsWith('https://') && avatar !== current.avatarUrl) {
      return { status: 400, body: errorBody('validation', 'קישור התמונה צריך להתחיל ב-https://.') }
    }
    const bio = body.bio === undefined ? current.bio : String(body.bio).trim() || null
    Object.assign(current, { name, avatarUrl: avatar, bio })
    return { status: 200, body: me(ME) }
  }
  if (method === 'PUT' && route('/me/password')) {
    if (body.currentPassword !== LOGIN.password) return { status: 403, body: errorBody('forbidden', 'הסיסמה הנוכחית שגויה.') }
    if (String(body.newPassword ?? '').length < 8) return { status: 400, body: errorBody('validation', 'הסיסמה צריכה להיות באורך 8 תווים לפחות.') }
    for (const [token, userId] of state.tokens) if (userId === ME) state.tokens.delete(token)
    return { status: 200, body: { token: (signIn(ME).body as { token: string }).token } }
  }
  if (method === 'GET' && route('/users')) {
    const byName = new Intl.Collator(['he', 'en'], { sensitivity: 'base' })
    const items = allUsers()
      .map((user) => ({ ...user, followedByMe: followState(user.id).followedByMe }))
      .toSorted((a, b) => byName.compare(a.name, b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    return { status: 200, body: { items } }
  }
  if (method === 'GET' && (match = route('/users/([^/]+)'))) {
    const user = allUsers().find((item) => item.id === match![0])
    if (!user) return notFound
    return {
      status: 200,
      body: {
        ...user,
        postCount: state.posts.filter((post) => post.authorId === user.id).length,
        followingCount: state.follows.filter((item) => item.followerId === user.id).length,
        ...followState(user.id),
      },
    }
  }
  if (method === 'GET' && (match = route('/users/([^/]+)/posts'))) {
    if (!allUsers().some((user) => user.id === match![0])) return notFound
    return page(state.posts.filter((post) => post.authorId === match![0]), cursor)
  }
  if (method === 'GET' && route('/posts')) return page(state.posts, cursor)
  if (method === 'GET' && route('/feed/following')) {
    const followed = new Set(state.follows.filter((item) => item.followerId === ME).map((item) => item.followingId))
    return page(state.posts.filter((post) => followed.has(post.authorId)), cursor)
  }
  if ((match = route('/users/([^/]+)/follow'))) {
    const target = match[0]
    if (!allUsers().some((user) => user.id === target)) return notFound
    if (method === 'PUT') {
      if (target === ME) return { status: 400, body: errorBody('validation', 'אי אפשר לעקוב אחרי עצמך.') }
      if (!followState(target).followedByMe) state.follows.push({ followerId: ME, followingId: target })
      return { status: 200, body: followState(target) }
    }
    if (method === 'DELETE') {
      state.follows = state.follows.filter((item) => !(item.followerId === ME && item.followingId === target))
      return { status: 200, body: followState(target) }
    }
  }
  if (method === 'POST' && route('/posts')) {
    const problem = contentError(body.content, 2000) ?? imageError(body.imageUrl)
    if (problem) return problem
    const now = new Date().toISOString()
    const imageUrl = String(body.imageUrl ?? '').trim() || null
    const post = { id: `new${state.nextId++}`, authorId: ME, content: String(body.content).trim(), imageUrl, createdAt: now, updatedAt: now }
    state.posts.push(post)
    return { status: 201, body: toPost(post) }
  }
  if ((match = route('/posts/([^/]+)'))) {
    const post = findPost(match[0])
    if (!post) return notFound
    if (method === 'GET') return { status: 200, body: toPost(post) }
    if (post.authorId !== ME) return forbidden
    if (method === 'PATCH') {
      const problem = contentError(body.content, 2000) ?? imageError(body.imageUrl)
      if (problem) return problem
      post.content = String(body.content).trim()
      if ('imageUrl' in body) post.imageUrl = String(body.imageUrl ?? '').trim() || null
      post.updatedAt = new Date(Date.now() + 1000).toISOString()
      return { status: 200, body: toPost(post) }
    }
    if (method === 'DELETE') {
      state.posts = state.posts.filter((item) => item.id !== post.id)
      state.comments = state.comments.filter((comment) => comment.postId !== post.id)
      state.likes = state.likes.filter((like) => like.postId !== post.id)
      return { status: 204 }
    }
  }
  if ((match = route('/posts/([^/]+)/comments'))) {
    const postId = match[0]
    if (!findPost(postId)) return notFound
    const view = ({ authorId, ...comment }: (typeof state.comments)[number]) => ({ ...comment, author: author(authorId) })
    if (method === 'GET') {
      const list = state.comments.filter((comment) => comment.postId === postId).toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      return { status: 200, body: list.map(view) }
    }
    if (method === 'POST') {
      const problem = contentError(body.content, 1000)
      if (problem) return problem
      const comment = { id: `nc${state.nextId++}`, postId, authorId: ME, content: String(body.content).trim(), createdAt: new Date().toISOString(), editedAt: null }
      state.comments.push(comment)
      return { status: 201, body: view(comment) }
    }
  }
  if (method === 'PATCH' && (match = route('/comments/([^/]+)'))) {
    const comment = state.comments.find((item) => item.id === match![0])
    if (!comment) return notFound
    if (comment.authorId !== ME) return forbidden
    const problem = contentError(body.content, 1000)
    if (problem) return problem
    const content = String(body.content).trim()
    if (content !== comment.content) Object.assign(comment, { content, editedAt: new Date().toISOString() })
    const { authorId, ...rest } = comment
    return { status: 200, body: { ...rest, author: author(authorId) } }
  }
  if (method === 'DELETE' && (match = route('/comments/([^/]+)'))) {
    const comment = state.comments.find((item) => item.id === match![0])
    if (!comment) return notFound
    if (comment.authorId !== ME && findPost(comment.postId)?.authorId !== ME) return forbidden
    state.comments = state.comments.filter((item) => item.id !== comment.id)
    return { status: 204 }
  }
  if (method === 'GET' && (match = route('/posts/([^/]+)/likes'))) {
    const postId = match[0]
    if (!findPost(postId)) return notFound
    // Likes are kept in the order they were made, so the latest is last.
    const items = state.likes.filter((like) => like.postId === postId).toReversed().slice(0, 200).map((like) => author(like.userId))
    return { status: 200, body: { items } }
  }
  if ((match = route('/posts/([^/]+)/like'))) {
    const postId = match[0]
    if (!findPost(postId)) return notFound
    const mine = (like: Like) => like.postId === postId && like.userId === ME
    if (method === 'PUT') {
      if (!state.likes.some(mine)) state.likes.push({ postId, userId: ME })
      return likeState(postId)
    }
    if (method === 'DELETE') {
      state.likes = state.likes.filter((like) => !mine(like))
      return likeState(postId)
    }
  }
  return notFound
}

/** Stands in for `fetch` in the screen tests. */
export async function fakeFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const url = new URL(String(input), 'http://localhost')
  const method = (init.method ?? 'GET').toUpperCase()
  requests.push(`${method} ${url.pathname}${url.search}`)
  if (gate && (!gateFor || gateFor.test(`${url.pathname}${url.search}`))) {
    // Like a real request: a timeout stops the wait.
    const signal = init.signal
    await Promise.race([
      gate,
      new Promise((_resolve, reject) => {
        if (signal?.aborted) reject(signal.reason)
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true })
      }),
    ])
  }
  if (down) throw new TypeError('Failed to fetch')
  const failure = failures.findIndex((item) => item.method === method && item.path.test(url.pathname))
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : {}
  const header = new Headers(init.headers).get('authorization')
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null
  // Like the real server: a token in the address is not a sign-in.
  if (url.searchParams.has('token')) throw new Error('A token must never be sent in the address')
  const result = failure >= 0 ? failures.splice(failure, 1)[0].answer : answer(method, url, body, token)
  if (result.status === 204) return new Response(null, { status: 204 })
  return new Response(JSON.stringify(result.body), { status: result.status, headers: { 'content-type': 'application/json' } })
}

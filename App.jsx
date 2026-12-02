import { useEffect, useState, useCallback } from 'react'
import { supabase, BUCKET } from './supabase'

const CATS = [
  ['Aqeedah', 'العقيدة'], ['Tafseer', 'التفسير'], ['Hadith', 'الحديث'],
  ['Fiqh', 'الفقه'], ['Arabic Language', 'اللغة العربية'], ['Manhaj', 'المنهج'],
  ['Seerah', 'السيرة'], ['Islamic History', 'التاريخ الإسلامي'],
  ['Scholars and Lectures', 'العلماء والمحاضرات'],
]
const url = (p, dl) => supabase.storage.from(BUCKET).getPublicUrl(p, dl ? { download: true } : undefined).data.publicUrl

export default function App() {
  const [books, setBooks] = useState([])
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [reading, setReading] = useState(null)
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [showUpload, setShowUpload] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('books').select('*').order('created_at', { ascending: false })
    setBooks(data || [])
  }, [])

  useEffect(() => {
    load()
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [load])

  useEffect(() => {
    if (!session) return setIsAdmin(false)
    supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
      .then(({ data }) => setIsAdmin(!!data))
  }, [session])

  const shown = books.filter((b) =>
    (cat === 'All' || b.category === cat) &&
    (b.title + ' ' + b.author).toLowerCase().includes(q.toLowerCase().trim()))

  async function remove(b) {
    if (!confirm(`Delete "${b.title}"? This cannot be undone.`)) return
    await supabase.storage.from(BUCKET).remove([b.file_path])
    await supabase.from('books').delete().eq('id', b.id)
    load()
  }

  return (
    <div className="min-h-screen">
      <header className="pattern border-b-4 border-gold text-cream">
        <div className="mx-auto flex max-w-6xl justify-end gap-2 px-4 pt-3">
          {isAdmin && <button className="btn-gold" onClick={() => setShowUpload(true)}>Upload PDF</button>}
          {session
            ? <button className="btn-line" onClick={() => supabase.auth.signOut()}>Sign out</button>
            : <button className="btn-line" onClick={() => setShowLogin(true)}>Admin</button>}
        </div>
        <div className="px-4 pb-10 pt-4 text-center">
          <p className="font-arabic text-3xl text-gold sm:text-4xl" dir="rtl">بسم الله الرحمن الرحيم</p>
          <h1 className="mt-4 font-display text-5xl font-bold sm:text-7xl">'IlM Library</h1>
          <p className="font-arabic mt-1 text-2xl text-gold-light" dir="rtl">مكتبة العلم</p>
          <p className="mt-2 font-display text-xl italic text-cream/90">A Repository of Islamic Knowledge</p>
          <div className="mx-auto mt-6 max-w-xl">
            <input className="input" type="search" placeholder="Search by title or author" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <nav className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {[['All', 'الكل'], ...CATS].map(([en, ar]) => (
            <button key={en} onClick={() => setCat(en)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${cat === en ? 'border-emerald-deep bg-emerald-deep text-gold-light' : 'border-gold/70 hover:bg-cream-dark'}`}>
              {en} <span className="font-arabic text-base">{ar}</span>
            </button>
          ))}
        </nav>

        {shown.length === 0 ? (
          <p className="py-16 text-center text-lg">{books.length ? 'No books match your search.' : 'No books yet. The admin can upload the first PDF.'}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((b) => {
              const ar = CATS.find((c) => c[0] === b.category)?.[1]
              return (
                <article key={b.id} className="flex flex-col rounded-lg border-2 border-gold/60 bg-cream-dark/50 p-4">
                  <div className="flex items-center justify-between text-sm text-emerald-soft">
                    <span>{b.category}</span><span className="font-arabic text-lg">{ar}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold leading-tight">{b.title}</h2>
                  <p className="mt-1 flex-1">{b.author}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn bg-emerald-deep text-gold-light" onClick={() => setReading(b)}>Read</button>
                    <a className="btn border border-emerald-deep" href={url(b.file_path, true)}>Download</a>
                    {isAdmin && <button className="btn text-red-800 underline" onClick={() => remove(b)}>Delete</button>}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </main>

      <footer className="pattern py-6 text-center text-sm text-cream/80">
        <p className="font-arabic text-xl text-gold" dir="rtl">وَقُل رَّبِّ زِدْنِي عِلْمًا</p>
        <p className="mt-1">'IlM Library — A Repository of Islamic Knowledge</p>
      </footer>

      {reading && <Reader book={reading} onClose={() => setReading(null)} />}
      {showLogin && <Login onClose={() => setShowLogin(false)} />}
      {showUpload && <Upload onClose={() => setShowUpload(false)} onDone={load} />}
    </div>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-full w-full max-w-md overflow-auto rounded-lg border-2 border-gold bg-cream p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-2xl font-bold">{title}</h3>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Reader({ book, onClose }) {
  const file = url(book.file_path)
  const viewer = 'https://mozilla.github.io/pdf.js/web/viewer.html?file=' + encodeURIComponent(file)
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-emerald-deep">
      <div className="flex items-center justify-between gap-2 p-3 text-cream">
        <p className="truncate font-display text-xl">{book.title}</p>
        <div className="flex shrink-0 gap-2">
          <a className="btn-line" href={file} target="_blank" rel="noreferrer">Open</a>
          <a className="btn-line" href={url(book.file_path, true)}>Download</a>
          <button className="btn-gold" onClick={onClose}>Close</button>
        </div>
      </div>
      <iframe title={book.title} src={viewer} className="w-full flex-1 bg-white" />
    </div>
  )
}

function Login({ onClose }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  async function submit() {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    error ? setErr('Wrong email or password.') : onClose()
  }
  return (
    <Modal title="Admin sign in" onClose={onClose}>
      <div className="space-y-3">
        <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p className="text-red-800">{err}</p>}
        <button className="btn-gold w-full" onClick={submit}>Sign in</button>
      </div>
    </Modal>
  )
}

function Upload({ onClose, onDone }) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [category, setCategory] = useState(CATS[0][0])
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit() {
    if (!title.trim() || !author.trim() || !file) return setErr('Add a title, an author and a PDF.')
    if (file.type !== 'application/pdf') return setErr('The file must be a PDF.')
    setBusy(true); setErr('')
    const path = `${category.replace(/\s+/g, '-').toLowerCase()}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '_')}`
    const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'application/pdf' })
    if (up.error) { setBusy(false); return setErr(up.error.message) }
    const ins = await supabase.from('books').insert({ title: title.trim(), author: author.trim(), category, file_path: path })
    if (ins.error) {
      await supabase.storage.from(BUCKET).remove([path])
      setBusy(false); return setErr(ins.error.message)
    }
    await onDone(); onClose()
  }

  return (
    <Modal title="Upload a PDF" onClose={onClose}>
      <div className="space-y-3">
        <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder="Author" value={author} onChange={(e) => setAuthor(e.target.value)} />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATS.map(([en, ar]) => <option key={en} value={en}>{en} — {ar}</option>)}
        </select>
        <input className="input" type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files[0])} />
        {err && <p className="text-red-800">{err}</p>}
        <button className="btn-gold w-full disabled:opacity-50" disabled={busy} onClick={submit}>{busy ? 'Uploading…' : 'Upload'}</button>
      </div>
    </Modal>
  )
}

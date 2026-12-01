import { useEffect, useMemo, useState } from 'react'
import GeneratedImage from './components/GeneratedImage.jsx'
import { deleteGeneratedImage, getGeneratedImage, saveGeneratedImage } from './services/generatedImageStore.js'
import { generateImage } from './services/imageGeneration.js'
import { disconnectPollinations, finishPollinationsAuthorization, getPollinationsAccessToken, startPollinationsAuthorization } from './services/pollinationsAuth.js'
import { generatePollinationsImage } from './services/pollinationsImage.js'
import './App.css'

const STORAGE_KEY = 'sketchprompt.history'
const ENDPOINT_KEY = 'sketchprompt.endpoint'
const DEFAULT_ENDPOINT = import.meta.env.VITE_IMAGE_API_URL || ''
const MAX_HISTORY = 40

const styles = [
  { name: 'Cinematic', icon: '◉' },
  { name: 'Photorealistic', icon: '◈' },
  { name: 'Illustration', icon: '✳' },
  { name: 'Anime', icon: '✦' },
  { name: '3D render', icon: '⬡' },
  { name: 'Watercolor', icon: '❋' },
]

const ratios = [
  { name: 'Square', value: '1:1', icon: 'square' },
  { name: 'Portrait', value: '3:4', icon: 'portrait' },
  { name: 'Landscape', value: '16:9', icon: 'landscape' },
]

const suggestions = [
  'A quiet cabin beneath the northern lights',
  'A curious fox in an enchanted forest',
  'A dreamy coastal village at golden hour',
  'An editorial still life of wildflowers',
]

const inspiration = [
  {
    title: 'After the rain',
    category: 'LANDSCAPE',
    prompt: 'A misty alpine lake at first light, reflections, soft film grain',
    image: 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=85',
    className: 'inspire-tall',
  },
  {
    title: 'Quiet morning',
    category: 'ARCHITECTURE',
    prompt: 'Minimalist concrete house nestled in a lush green hillside',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=85',
    className: '',
  },
  {
    title: 'Wild spirit',
    category: 'WILDLIFE',
    prompt: 'A close-up portrait of a fox in a sunlit woodland',
    image: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?auto=format&fit=crop&w=800&q=85',
    className: '',
  },
  {
    title: 'Blue hour',
    category: 'TRAVEL',
    prompt: 'A quiet Mediterranean street just after sunset',
    image: 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=800&q=85',
    className: '',
  },
  {
    title: 'Soft focus',
    category: 'STILL LIFE',
    prompt: 'Sculptural wildflowers in a ceramic vase, warm afternoon light',
    image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=85',
    className: 'inspire-wide',
  },
]

function Icon({ name, size = 18, className = '' }) {
  const paths = {
    sparkles: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /><path d="m5 2 .8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2Z" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8.6 8.6 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8.6 8.6 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8.6 8.6 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8.6 8.6 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" /></>,
    arrow: <><path d="M7 17 17 7" /><path d="M7 7h10v10" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12" /><path d="M18.4 15a7 7 0 0 1-11.6 2L4 12" /></>,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    chevron: <><path d="m9 18 6-6-6-6" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>,
    wand: <><path d="m15 4 5 5" /><path d="m4 20 11-11" /><path d="m17 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3ZM5 3l.8 2.2L8 6l-2.2.8L5 9l-.8-2.2L2 6l2.2-.8L5 3Zm1 10 .8 2.2L9 16l-2.2.8L6 19l-.8-2.2L3 16l2.2-.8L6 13Z" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  }
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.sparkles}</svg>
}

function readHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch (error) {
    console.warn('Could not read SketchPrompt history from browser storage.', error)
    return []
  }
}

function getStoredEndpoint() {
  try {
    const saved = localStorage.getItem(ENDPOINT_KEY)
    return saved === null ? DEFAULT_ENDPOINT : saved
  } catch (error) {
    console.warn('Could not read the SketchPrompt endpoint from browser storage.', error)
    return DEFAULT_ENDPOINT
  }
}

function Sidebar({ page, historyCount, hasEndpoint, hasPollinationsToken, onNavigate, onOpenSettings }) {
  return (
    <>
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); onNavigate('Create') }}>
        <span className="brand-mark"><Icon name="sparkles" size={20} /></span>
        <span>sketch<span className="brand-light">prompt</span></span>
      </a>
      <div className="workspace-switcher">
        <span className="workspace-avatar">S</span>
        <span className="workspace-label"><strong>My workspace</strong><small>Free plan</small></span>
        <Icon name="chevron" size={15} />
      </div>
      <div className="nav-group">
        <p className="nav-label">WORKSPACE</p>
        {[
          { name: 'Create', icon: 'plus' },
          { name: 'Explore', icon: 'grid' },
          { name: 'History', icon: 'clock', count: historyCount || null },
        ].map((item) => (
          <button key={item.name} className={`nav-item ${page === item.name ? 'active' : ''}`} aria-label={item.name} title={item.name} onClick={() => onNavigate(item.name)}>
            <Icon name={item.icon} size={18} /><span>{item.name}</span>
            {item.count ? <span className="nav-count">{item.count}</span> : null}
          </button>
        ))}
      </div>
      <div className="sidebar-bottom">
        <div className={`provider-mini ${hasPollinationsToken ? 'connected' : hasEndpoint ? 'configured' : ''}`}>
          <span className="provider-dot" />
          <span><strong>{hasPollinationsToken ? 'Pollinations connected' : hasEndpoint ? 'Endpoint configured' : 'Provider not connected'}</strong><small>{hasPollinationsToken ? 'Session authorization' : hasEndpoint ? 'URL is not verified' : 'Set up to generate'}</small></span>
        </div>
        <button className="nav-item settings-link" aria-label="Settings" title="Settings" onClick={onOpenSettings}><Icon name="settings" size={18} /><span>Settings</span></button>
        <div className="sidebar-user"><span className="user-avatar">A</span><span><strong>Artist</strong><small>Personal workspace</small></span><span className="user-more">···</span></div>
      </div>
    </>
  )
}

function App() {
  const [page, setPage] = useState('Create')
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('Cinematic')
  const [ratio, setRatio] = useState('1:1')
  const [endpoint, setEndpoint] = useState(getStoredEndpoint)
  const [endpointDraft, setEndpointDraft] = useState(getStoredEndpoint)
  const [pollinationsToken, setPollinationsToken] = useState(getPollinationsAccessToken)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [history, setHistory] = useState(readHistory)
  const [result, setResult] = useState(null)

  const hasEndpoint = Boolean(endpoint.trim())
  const hasProvider = hasEndpoint || Boolean(pollinationsToken)
  const recent = useMemo(() => history.slice(0, 3), [history])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)))
    } catch {
      window.setTimeout(() => setNotice('Your browser storage is full. Older creations may not be saved.'), 0)
    }
  }, [history])

  useEffect(() => {
    finishPollinationsAuthorization()
      .then((token) => {
        if (token) {
          setPollinationsToken(token)
          setNotice('Pollinations is connected for this browser tab. Image requests use your approved account balance.')
        }
      })
      .catch((authorizationError) => setError(authorizationError.message || 'Pollinations sign-in failed. Please try again.'))
  }, [])

  function navigate(nextPage) {
    setPage(nextPage)
    setMobileNavOpen(false)
    setError('')
  }

  function saveEndpoint(event) {
    event.preventDefault()
    const value = endpointDraft.trim()
    if (value) {
      try {
        const parsedEndpoint = new URL(value, window.location.origin)
        if (!['http:', 'https:'].includes(parsedEndpoint.protocol) || parsedEndpoint.username || parsedEndpoint.password) {
          throw new Error('Unsupported endpoint URL.')
        }
      } catch {
        setError('Enter a valid HTTP(S) endpoint URL without embedded credentials.')
        return
      }
    }
    try {
      localStorage.setItem(ENDPOINT_KEY, value)
    } catch {
      setError('Could not save this setting in browser storage.')
      return
    }
    setEndpoint(value)
    setSettingsOpen(false)
    setError('')
    setNotice(value ? 'Provider endpoint saved. You’re ready to create.' : 'Provider endpoint removed.')
  }

  async function connectPollinations() {
    setError('')
    try {
      await startPollinationsAuthorization()
    } catch (authorizationError) {
      setError(authorizationError.message || 'Could not start Pollinations sign-in.')
    }
  }

  function disconnectPollinationsAccount() {
    disconnectPollinations()
    setPollinationsToken('')
    setError('')
    setNotice('Pollinations was disconnected from this browser tab.')
  }

  async function handleGenerate(event, overrides = {}) {
    event?.preventDefault()
    const cleanPrompt = (overrides.prompt ?? prompt).trim()
    const selectedStyle = overrides.style || style
    const selectedRatio = overrides.aspectRatio || ratio
    if (!cleanPrompt) {
      setError('Add a prompt to get started. Describe anything you can imagine.')
      return
    }
    if (!hasProvider) {
      setError('')
      setEndpointDraft(endpoint)
      setSettingsOpen(true)
      return
    }
    setError('')
    setNotice('')
    setGenerating(true)
    try {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      let item
      if (pollinationsToken) {
        const generated = await generatePollinationsImage({ accessToken: pollinationsToken, prompt: cleanPrompt, style: selectedStyle, aspectRatio: selectedRatio })
        await saveGeneratedImage(id, generated.blob)
        item = {
          id,
          prompt: cleanPrompt,
          style: selectedStyle,
          aspectRatio: selectedRatio,
          imageStorage: 'indexeddb',
          createdAt: new Date().toISOString(),
        }
      } else {
        const generated = await generateImage({ endpoint: endpoint.trim(), prompt: cleanPrompt, style: selectedStyle, aspectRatio: selectedRatio })
        item = {
          id,
          prompt: cleanPrompt,
          style: selectedStyle,
          aspectRatio: selectedRatio,
          imageUrl: generated.imageUrl,
          imageStorage: 'remote',
          createdAt: new Date().toISOString(),
        }
      }
      setResult(item)
      setHistory((previous) => [item, ...previous].slice(0, MAX_HISTORY))
      const expiredImages = history.slice(MAX_HISTORY - 1).filter((entry) => entry.imageStorage === 'indexeddb')
      if (expiredImages.length) {
        Promise.all(expiredImages.map((entry) => deleteGeneratedImage(entry.id)))
          .catch((storageError) => setNotice(storageError.message || 'An older image could not be removed from local storage.'))
      }
    } catch (generationError) {
      setError(generationError.message || 'Image generation failed. Check your provider configuration and try again.')
    } finally {
      setGenerating(false)
    }
  }

  async function downloadImage(item) {
    try {
      let blob
      if (item.imageStorage === 'indexeddb') {
        blob = await getGeneratedImage(item.id)
        if (!blob) throw new Error('This saved image is no longer available in this browser.')
      } else {
        const response = await fetch(item.imageUrl)
        if (!response.ok) throw new Error('The image could not be downloaded. Check the image host’s CORS settings.')
        blob = await response.blob()
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `sketchprompt-${item.id}.${blob.type.includes('webp') ? 'webp' : blob.type.includes('jpeg') ? 'jpg' : 'png'}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (downloadError) {
      setError(downloadError.message || 'Download failed. Please try again.')
    }
  }

  async function removeHistory(id) {
    const item = history.find((entry) => entry.id === id)
    setHistory((previous) => previous.filter((item) => item.id !== id))
    if (result?.id === id) setResult(null)
    if (item?.imageStorage === 'indexeddb') {
      try {
        await deleteGeneratedImage(id)
      } catch (storageError) {
        setError(storageError.message || 'The history entry was removed, but its local image could not be deleted.')
      }
    }
  }

  function fillPrompt(value) {
    setPrompt(value)
    setPage('Create')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openHistoryItem(item) {
    setResult(item)
    setPrompt(item.prompt)
    if (item.style) setStyle(item.style)
    if (item.aspectRatio) setRatio(item.aspectRatio)
    setPage('Create')
    setMobileNavOpen(false)
    setError('')
  }

  function regenerateHistoryItem(item) {
    openHistoryItem(item)
    void handleGenerate(null, item)
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}><Sidebar page={page} historyCount={history.length} hasEndpoint={hasEndpoint} hasPollinationsToken={Boolean(pollinationsToken)} onNavigate={navigate} onOpenSettings={() => { setEndpointDraft(endpoint); setSettingsOpen(true); setMobileNavOpen(false) }} /></aside>
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
          <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{page}</strong></div>
          <div className="topbar-actions"><span className={`connection-pill ${pollinationsToken ? 'online' : hasEndpoint ? 'configured' : ''}`}><span />{pollinationsToken ? 'Pollinations ready' : hasEndpoint ? 'Endpoint configured' : 'Setup required'}</span><button className="top-avatar" aria-label="User profile">A</button></div>
        </header>

        <div className="page-content">
          {notice && <div className="notice-banner"><Icon name="check" size={17} />{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><Icon name="close" size={16} /></button></div>}
          {page === 'Create' && (
            <>
              <section className="page-heading">
                <div><div className="eyebrow"><span className="eyebrow-line" />YOUR CREATIVE STUDIO</div><h1>Turn Your Imagination<br /><span>Into Reality</span></h1><p className="heading-copy">A blank canvas, infinite possibilities. Tell us what you see.</p></div>
                <div className="heading-decoration" aria-hidden="true"><div className="glow-orb" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><span className="orb-sparkle sparkle-one">✦</span><span className="orb-sparkle sparkle-two">✧</span></div>
              </section>

              {!hasProvider && <button className="setup-banner" onClick={() => { setEndpointDraft(endpoint); setSettingsOpen(true) }}>
                <span className="setup-icon"><Icon name="shield" size={19} /></span>
                <span className="setup-copy"><strong>Connect an image provider to start creating</strong><small>Authorize Pollinations securely, or configure a compatible image endpoint.</small></span>
                <span className="setup-action">Connect provider <Icon name="chevron" size={15} /></span>
              </button>}

              <div className="studio-grid">
                <form className="create-panel" onSubmit={handleGenerate}>
                  <div className="panel-title-row"><div><span className="panel-step">01</span><h2>Describe your vision</h2></div><span className="optional-hint">Be as imaginative as you like</span></div>
                  <div className={`prompt-box ${error && !prompt.trim() ? 'prompt-invalid' : ''}`}>
                    <textarea value={prompt} onChange={(event) => { setPrompt(event.target.value); if (error) setError('') }} placeholder="A cinematic scene of a tiny bookstore floating among the clouds, warm sunset light spilling through the windows..." aria-label="Describe the image you want to generate" />
                    <div className="prompt-footer"><span className="prompt-hint"><Icon name="wand" size={14} /> Your imagination is the only limit</span><span className="char-count">{prompt.length} characters</span></div>
                  </div>
                  <div className="field-section"><div className="field-heading"><h3>Choose a style</h3><span>Optional</span></div><div className="style-options" role="group" aria-label="Image style">
                    {styles.map((item) => <button key={item.name} type="button" aria-pressed={style === item.name} className={`style-chip ${style === item.name ? 'selected' : ''}`} onClick={() => setStyle(item.name)}><span className="style-icon">{item.icon}</span>{item.name}{style === item.name && <Icon name="check" size={13} />}</button>)}
                  </div></div>
                  <div className="field-section ratio-section"><div className="field-heading"><h3>Aspect ratio</h3><span>Choose your canvas</span></div><div className="ratio-options" role="group" aria-label="Image aspect ratio">
                    {ratios.map((item) => <button key={item.value} type="button" aria-pressed={ratio === item.value} className={`ratio-option ${ratio === item.value ? 'selected' : ''}`} onClick={() => setRatio(item.value)}><span className={`ratio-glyph ${item.icon}`} /><span>{item.name}</span><small>{item.value}</small></button>)}
                  </div></div>
                  {error && <div className="error-message" role="alert"><span>!</span>{error}</div>}
                  <button className="generate-button" type="submit" disabled={generating}>{generating ? <><span className="button-spinner" />Creating your image...</> : <><Icon name="sparkles" size={18} />Generate image<span className="button-shortcut">↵</span></>}</button>
                  <div className="secure-note"><Icon name="shield" size={14} /> Images are generated by your configured provider</div>
                </form>

                <section className={`preview-panel ${result ? 'has-result' : ''}`} aria-label="Image preview">
                  <div className="preview-top"><div><span className="panel-step">02</span><h2>Your canvas</h2></div>{result && <span className="preview-ratio">{result.aspectRatio}</span>}</div>
                  {generating ? <div className="generation-state" role="status" aria-live="polite"><div className="generation-art"><div className="generation-ring ring-a" /><div className="generation-ring ring-b" /><Icon name="sparkles" size={31} /></div><strong>Creating your vision</strong><span>Great things take a little imagination...</span><div className="loading-track"><span /></div></div>
                    : result ? <div className="result-content"><div className="result-image-frame" style={{ aspectRatio: (result.aspectRatio || ratio).replace(':', ' / ') }}><GeneratedImage className="result-image" item={result} /></div><div className="result-meta"><div><span>YOUR CREATION</span><p>{result.prompt}</p><small>{result.style} · {result.aspectRatio}</small></div></div><div className="result-actions"><button className="download-button" onClick={() => downloadImage(result)}><Icon name="download" size={16} />Download</button><button className="regenerate-button" onClick={handleGenerate}><Icon name="refresh" size={16} />Regenerate</button></div></div>
                    : <div className="empty-canvas"><div className="empty-canvas-frame" style={{ aspectRatio: ratio.replace(':', ' / ') }}><div className="empty-art"><div className="empty-art-square square-back" /><div className="empty-art-square square-front"><span className="empty-mountain mountain-one" /><span className="empty-mountain mountain-two" /><span className="empty-sun" /><span className="empty-star star-a">✦</span><span className="empty-star star-b">✧</span></div><span className="empty-float float-a">✧</span><span className="empty-float float-b">✦</span></div></div><strong>Your next favorite image<br />starts with a thought.</strong><span>Write a prompt and your creation<br />will appear right here.</span></div>}
                </section>
              </div>

              <section className="inspiration-strip"><div className="section-heading"><div><span className="eyebrow">A LITTLE INSPIRATION</span><h2>Not sure where to start?</h2></div><button className="text-link" onClick={() => navigate('Explore')}>Explore the gallery <Icon name="arrow" size={15} /></button></div><div className="suggestion-row">{suggestions.map((item, index) => <button key={item} className="suggestion-chip" onClick={() => fillPrompt(item)}><span className={`suggestion-spark spark-${index}`}>✦</span>{item}<Icon name="arrow" size={13} /></button>)}</div></section>

              {recent.length > 0 && <section className="recent-section"><div className="section-heading"><div><span className="eyebrow">MADE BY YOU</span><h2>Recent creations</h2></div><button className="text-link" onClick={() => navigate('History')}>View history <Icon name="arrow" size={15} /></button></div><div className="mini-gallery">{recent.map((item) => <button className="mini-card" key={item.id} onClick={() => { openHistoryItem(item); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><GeneratedImage item={item} /><span>{item.prompt}</span></button>)}</div></section>}
            </>
          )}

          {page === 'Explore' && <section className="collection-page"><div className="collection-header"><div><div className="eyebrow"><span className="eyebrow-line" />A WORLD OF IDEAS</div><h1>Explore <span>inspiration.</span></h1><p>Beautiful references to spark your next creation.</p></div><button className="collection-create" onClick={() => navigate('Create')}><Icon name="plus" size={16} />Create an image</button></div><div className="inspiration-note"><Icon name="image" size={16} />Curated visual references — these are not AI-generated images.</div><div className="inspiration-grid">{inspiration.map((item) => <article className={`inspiration-card ${item.className}`} key={item.title}><img src={item.image} alt="" loading="lazy" /><div className="inspiration-overlay"><span>{item.category}</span><h3>{item.title}</h3><p>{item.prompt}</p><button onClick={() => fillPrompt(item.prompt)}>Use this prompt <Icon name="arrow" size={14} /></button></div></article>)}</div><div className="collection-footer"><span>Inspired by these references?</span><button className="text-link" onClick={() => navigate('Create')}>Bring your own idea to life <Icon name="arrow" size={15} /></button></div></section>}

          {page === 'History' && <section className="collection-page history-page"><div className="collection-header"><div><div className="eyebrow"><span className="eyebrow-line" />YOUR PERSONAL ARCHIVE</div><h1>Your <span>creations.</span></h1><p>Every image you make, saved right here in your browser.</p></div><button className="collection-create" onClick={() => navigate('Create')}><Icon name="plus" size={16} />Create an image</button></div>{history.length ? <div className="history-grid">{history.map((item) => <article className="history-card" key={item.id}><button className="history-image-button" onClick={() => openHistoryItem(item)}><GeneratedImage item={item} /><span className="history-view">Open in studio <Icon name="arrow" size={14} /></span></button><div className="history-card-info"><div><p>{item.prompt}</p><span>{item.style} · {item.aspectRatio} · {new Date(item.createdAt).toLocaleDateString()}</span></div><button className="history-regenerate" onClick={() => regenerateHistoryItem(item)} aria-label="Regenerate image"><Icon name="refresh" size={16} /></button><button className="history-download" onClick={() => downloadImage(item)} aria-label="Download image"><Icon name="download" size={16} /></button><button className="history-delete" onClick={() => removeHistory(item.id)} aria-label="Delete from history"><Icon name="trash" size={16} /></button></div></article>)}</div> : <div className="history-empty"><div className="history-empty-icon"><Icon name="image" size={25} /></div><h2>Nothing on your canvas yet.</h2><p>Your generated images will live here. They’re saved on this device only.</p><button className="collection-create" onClick={() => navigate('Create')}><Icon name="sparkles" size={16} />Make your first image</button></div>}</section>}
        </div>
      </main>

      {settingsOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSettingsOpen(false) }}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="modal-top"><span className="modal-icon"><Icon name="shield" size={20} /></span><button className="icon-button" aria-label="Close settings" onClick={() => setSettingsOpen(false)}><Icon name="close" /></button></div><div className="modal-heading"><span className="eyebrow">PROVIDER CONNECTION</span><h2 id="settings-title">Connect your image engine.</h2><p>Authorize Pollinations directly, or connect a compatible image endpoint. Never paste a secret API key into this app.</p></div><div className="provider-connect-card"><div className="provider-connect-heading"><strong>Pollinations Pay</strong><span>{pollinationsToken ? 'CONNECTED' : 'USER AUTHORIZATION'}</span></div><p>Sign in and approve access for the image model. The short-lived key stays in this browser tab.</p>{pollinationsToken ? <button className="connect-provider-button connected-button" onClick={disconnectPollinationsAccount}><Icon name="close" size={15} />Forget this tab’s session</button> : <button className="connect-provider-button" onClick={connectPollinations}><Icon name="shield" size={15} />Authorize with Pollinations</button>}<small>This is not a free API key. Image requests use your Pollinations balance; authorization asks for a $1 budget and the image-only model. Review the final amount on Pollinations’ consent screen. Forgetting the session here does not revoke the key—revoke it in your Pollinations account to invalidate it immediately.</small></div>{error && <div className="error-message" role="alert"><span>!</span>{error}</div>}<form onSubmit={saveEndpoint} className="custom-endpoint-form"><label htmlFor="endpoint-input">Or use a compatible endpoint</label><input id="endpoint-input" value={endpointDraft} onChange={(event) => { setEndpointDraft(event.target.value); if (error) setError('') }} placeholder="https://your-secure-proxy.example.com/generate" /><div className="endpoint-help"><Icon name="shield" size={15} /><span>Endpoint URL only—no API keys. It must accept the request contract below and allow browser CORS.</span></div><div className="modal-contract"><strong>Expected endpoint contract</strong><code>POST JSON: prompt, style, aspectRatio</code><code>Respond with: {'{ "url": "https://..." }'}</code><small>Also accepts OpenAI-style data[0].url or data[0].b64_json responses.</small></div><div className="modal-actions"><button type="button" className="cancel-button" onClick={() => setSettingsOpen(false)}>Cancel</button><button type="submit" className="save-button">{endpointDraft.trim() ? 'Save endpoint' : 'Remove endpoint'}</button></div></form></section></div>}
      <footer className="app-footer"><span>Made for the ideas you haven’t had yet.</span><span><Icon name="shield" size={13} /> History saved in this browser · Prompts sent to your provider</span></footer>
    </div>
  )
}

export default App

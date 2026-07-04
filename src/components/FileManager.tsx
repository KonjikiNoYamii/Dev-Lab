import { useState, useMemo } from 'react'
import { File, FileText, Trash2, Plus, Folder, ChevronRight, X } from 'lucide-react'

interface EnvFile {
  path: string
  content: string
}

interface FileManagerProps {
  files: EnvFile[]
  onChange: (files: EnvFile[]) => void
}

function getDirParents(allFiles: EnvFile[]): Set<string> {
  const dirs = new Set<string>()
  for (const f of allFiles) {
    const parts = f.path.split('/').filter(Boolean)
    for (let i = 0; i < parts.length - 1; i++) {
      dirs.add('/' + parts.slice(0, i + 1).join('/'))
    }
  }
  return dirs
}

function basename(p: string) {
  return p.split('/').filter(Boolean).pop() || p
}

function dirname(p: string) {
  const parts = p.split('/').filter(Boolean)
  parts.pop()
  return parts.length ? '/' + parts.join('/') : '/'
}

export default function FileManager({ files, onChange }: FileManagerProps) {
  const [currentDir, setCurrentDir] = useState('/')
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [showNewFile, setShowNewFile] = useState(false)
  const [newFileName, setNewFileName] = useState('')
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const dirs = useMemo(() => getDirParents(files), [files])

  const breadcrumbs = useMemo(() => {
    const parts = currentDir === '/' ? [] : currentDir.split('/').filter(Boolean)
    const crumbs = [{ label: '/', path: '/' }]
    let acc = ''
    for (const p of parts) {
      acc += '/' + p
      crumbs.push({ label: p, path: acc })
    }
    return crumbs
  }, [currentDir])

  const visibleItems = useMemo(() => {
    const subDirs: string[] = []
    const fileItems: EnvFile[] = []

    for (const d of dirs) {
      if (dirname(d) === currentDir) {
        subDirs.push(d)
      }
    }

    for (const f of files) {
      if (dirname(f.path) === currentDir) {
        fileItems.push(f)
      }
    }

    subDirs.sort()
    fileItems.sort((a, b) => a.path.localeCompare(b.path))

    return { dirs: subDirs, files: fileItems }
  }, [files, dirs, currentDir])

  function selectFile(path: string) {
    setSelectedFile(path)
    const f = files.find(f => f.path === path)
    setEditContent(f?.content || '')
  }

  function saveContent() {
    if (!selectedFile) return
    onChange(files.map(f => f.path === selectedFile ? { ...f, content: editContent } : f))
  }

  function handleAddFile() {
    const name = newFileName.trim()
    if (!name) return
    const fullPath = currentDir === '/' ? '/' + name : currentDir + '/' + name
    const exists = files.some(f => f.path === fullPath)
    if (exists) return
    onChange([...files, { path: fullPath, content: '' }])
    setNewFileName('')
    setShowNewFile(false)
  }

  function handleAddFolder() {
    const name = newFolderName.trim()
    if (!name) return
    const fullPath = currentDir === '/' ? '/' + name : currentDir + '/' + name
    // Add a ".empty" marker file so the directory persists
    const markerPath = fullPath + '/.gitkeep'
    const exists = files.some(f => f.path === markerPath)
    if (exists) return
    onChange([...files, { path: markerPath, content: '' }])
    setNewFolderName('')
    setShowNewFolder(false)
  }

  function handleDelete(path: string) {
    onChange(files.filter(f => f.path !== path))
    if (selectedFile === path) {
      setSelectedFile(null)
      setEditContent('')
    }
  }

  function handleDeleteDir(dir: string) {
    onChange(files.filter(f => !f.path.startsWith(dir + '/') && f.path !== dir))
    if (selectedFile && (selectedFile === dir || selectedFile.startsWith(dir + '/'))) {
      setSelectedFile(null)
      setEditContent('')
    }
    // If currently inside the deleted directory, go up
    if (currentDir === dir || currentDir.startsWith(dir + '/')) {
      setCurrentDir(dirname(dir))
    }
  }

  const hasParent = currentDir !== '/'

  return (
    <div style={{ display: 'flex', gap: '1rem', minHeight: '300px' }}>
      {/* Explorer panel */}
      <div style={{
        flex: 1,
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius)',
        background: 'var(--bg)',
        display: 'flex',
        flexDirection: 'column',
        maxHeight: '450px',
        overflow: 'hidden',
      }}>
        {/* Breadcrumb */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.25rem',
          padding: '0.5rem 0.75rem',
          borderBottom: '1px solid var(--border)',
          background: 'var(--card)',
          flexWrap: 'wrap',
          fontSize: '0.8125rem',
        }}>
          {breadcrumbs.map((crumb, i) => (
            <span key={crumb.path} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              {i > 0 && <ChevronRight size={10} style={{ color: 'var(--muted)' }} />}
              <span
                onClick={() => setCurrentDir(crumb.path)}
                style={{
                  cursor: 'pointer',
                  color: i === breadcrumbs.length - 1 ? 'var(--blue-bright)' : 'var(--muted)',
                  fontWeight: i === breadcrumbs.length - 1 ? 600 : 400,
                  padding: '0.125rem 0.25rem',
                  borderRadius: '4px',
                }}
                onMouseEnter={e => {
                  if (i < breadcrumbs.length - 1) (e.currentTarget as HTMLElement).style.background = 'var(--card-hover)'
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = 'transparent'
                }}
              >
                {crumb.label}
              </span>
            </span>
          ))}
        </div>

        {/* File list */}
        <div style={{ flex: 1, overflow: 'auto', padding: '0.25rem 0' }}>
          {hasParent && (
            <div
              onClick={() => setCurrentDir(dirname(currentDir))}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                cursor: 'pointer',
                borderRadius: '4px',
                color: 'var(--muted)',
                fontSize: '0.8125rem',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--card-hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <ChevronRight size={12} />
              <span>..</span>
            </div>
          )}

          {visibleItems.dirs.map(dir => (
            <div
              key={dir}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                cursor: 'pointer',
                borderRadius: '4px',
                fontSize: '0.8125rem',
              }}
              onClick={() => setCurrentDir(dir)}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--card-hover)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <Folder size={14} style={{ color: 'var(--blue-bright)', flexShrink: 0 }} />
              <span style={{ flex: 1, color: 'var(--blue-bright)', fontWeight: 500 }}>{basename(dir)}</span>
              <button
                className="btn-text"
                onClick={e => { e.stopPropagation(); handleDeleteDir(dir) }}
                style={{ padding: '0.125rem', opacity: 0.4, fontSize: '0.75rem' }}
                title="Hapus folder"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}

          {visibleItems.files.map(f => (
            <div
              key={f.path}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                cursor: 'pointer',
                borderRadius: '4px',
                background: selectedFile === f.path ? 'rgba(59,130,246,0.1)' : 'transparent',
                fontSize: '0.8125rem',
              }}
              onClick={() => selectFile(f.path)}
              onMouseEnter={e => {
                if (selectedFile !== f.path) (e.currentTarget as HTMLElement).style.background = 'var(--card-hover)'
              }}
              onMouseLeave={e => {
                if (selectedFile !== f.path) (e.currentTarget as HTMLElement).style.background = 'transparent'
              }}
            >
              {f.path.endsWith('.py') || f.path.endsWith('.js') || f.path.endsWith('.ts') || f.path.endsWith('.go') || f.path.endsWith('.rs') ? (
                <FileText size={14} style={{ flexShrink: 0, color: 'var(--muted)' }} />
              ) : (
                <File size={14} style={{ flexShrink: 0, color: 'var(--muted)' }} />
              )}
              <span style={{
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--fg)',
              }}>
                {basename(f.path)}
              </span>
              <button
                className="btn-text"
                onClick={e => { e.stopPropagation(); handleDelete(f.path) }}
                style={{ padding: '0.125rem', opacity: 0.4, fontSize: '0.75rem' }}
                title="Hapus file"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))}

          {visibleItems.dirs.length === 0 && visibleItems.files.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.8125rem' }}>
              Folder kosong
            </div>
          )}
        </div>

        {/* Bottom toolbar */}
        <div style={{
          display: 'flex',
          gap: '0.25rem',
          padding: '0.5rem 0.75rem',
          borderTop: '1px solid var(--border)',
          background: 'var(--card)',
          flexWrap: 'wrap',
        }}>
          {showNewFile ? (
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', width: '100%' }}>
              <input
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddFile(); if (e.key === 'Escape') { setShowNewFile(false); setNewFileName('') } }}
                placeholder="nama file.js"
                autoFocus
                style={{
                  flex: 1,
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '4px',
                  color: 'var(--fg)',
                  outline: 'none',
                }}
              />
              <button className="btn-primary" onClick={handleAddFile} style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>Buat</button>
              <button className="btn-text" onClick={() => { setShowNewFile(false); setNewFileName('') }} style={{ fontSize: '0.7rem', padding: '0.25rem' }}>Batal</button>
            </div>
          ) : showNewFolder ? (
            <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center', width: '100%' }}>
              <input
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleAddFolder(); if (e.key === 'Escape') { setShowNewFolder(false); setNewFolderName('') } }}
                placeholder="nama folder"
                autoFocus
                style={{
                  flex: 1,
                  padding: '0.25rem 0.5rem',
                  fontSize: '0.75rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '4px',
                  color: 'var(--fg)',
                  outline: 'none',
                }}
              />
              <button className="btn-primary" onClick={handleAddFolder} style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.7rem' }}>Buat</button>
              <button className="btn-text" onClick={() => { setShowNewFolder(false); setNewFolderName('') }} style={{ fontSize: '0.7rem', padding: '0.25rem' }}>Batal</button>
            </div>
          ) : (
            <>
              <button className="btn-text" onClick={() => setShowNewFile(true)} style={{ fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Plus size={11} /> File
              </button>
              <button className="btn-text" onClick={() => setShowNewFolder(true)} style={{ fontSize: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Folder size={11} /> Folder
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content editor */}
      {selectedFile && (
        <div style={{
          flex: 1,
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          background: 'var(--bg)',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.5rem 0.75rem',
            borderBottom: '1px solid var(--border)',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--muted)',
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <File size={12} />
              {basename(selectedFile)}
            </span>
            <button
              className="btn-text"
              onClick={() => { setSelectedFile(null); setEditContent('') }}
              style={{ padding: '0.125rem' }}
            >
              <X size={12} />
            </button>
          </div>
          <textarea
            value={editContent}
            onChange={e => setEditContent(e.target.value)}
            onBlur={saveContent}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'transparent',
              border: 'none',
              color: 'var(--fg)',
              fontFamily: 'monospace',
              fontSize: '0.8125rem',
              outline: 'none',
              resize: 'none',
              minHeight: '200px',
            }}
            spellCheck={false}
          />
          <div style={{ padding: '0.375rem 0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.6875rem', color: 'var(--muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>{selectedFile}</span>
            <span>auto-save</span>
          </div>
        </div>
      )}
    </div>
  )
}
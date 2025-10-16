// src/components/Gallery.jsx
import React, { useState, useEffect, useRef } from 'react'

export default function Gallery() {
    const [images, setImages] = useState([]) // { name, url, size }
    const [selected, setSelected] = useState(null)
    const fileRef = useRef()

    useEffect(() => {
        fetchImages()
    }, [])

    async function fetchImages() {
        try {
            const res = await fetch('/api/images')
            if (!res.ok) throw new Error('Failed to fetch')
            const data = await res.json()
            setImages(data)
        } catch (err) {
            console.error('Could not fetch images', err)
            setImages([])
        }
    }

    async function handleUploadFiles(files) {
        if (!files || files.length === 0) return
        const form = new FormData()
        Array.from(files).forEach(f => form.append('files', f))
        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: form
            })
            if (!res.ok) {
                const txt = await res.text()
                throw new Error(txt || 'Upload failed')
            }
            await fetchImages()
        } catch (err) {
            console.error(err)
            alert('Upload failed: ' + err.message)
        }
    }

    function onUpload(e) {
        if (e.target.files && e.target.files.length) handleUploadFiles(e.target.files)
    }

    function onDrop(e) {
        e.preventDefault()
        if (e.dataTransfer.files && e.dataTransfer.files.length) handleUploadFiles(e.dataTransfer.files)
    }

    async function handleDelete(name) {
        if (!confirm('Delete this image?')) return
        try {
            const res = await fetch(`/api/images/${encodeURIComponent(name)}`, { method: 'DELETE' })
            if (!res.ok) throw new Error('Delete failed')
            setSelected(prev => (prev && prev.name === name ? null : prev))
            await fetchImages()
        } catch (err) {
            console.error(err)
            alert('Delete failed: ' + err.message)
        }
    }

    function downloadImage(img) {
        const a = document.createElement('a')
        a.href = img.url
        a.download = img.name
        a.click()
    }

    return (
        <div className="gallery-root">
            <div
                className="upload-area"
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
            >
                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onUpload}
                    style={{ display: 'none' }}
                />
                <div className="upload-inner">
                    <p>Click or drop images here to upload</p>
                    <small>Supports multiple files • max 10 MB each (server limit)</small>
                </div>
            </div>

            <div className="gallery-grid">
                {images.length === 0 && <div className="empty">No images yet — upload to begin</div>}

                {images.map(img => (
                    <div key={img.name} className="image-card">
                        <img src={img.url} alt={img.name} onClick={() => setSelected(img)} />
                        <div className="card-actions">
                            <button onClick={() => downloadImage(img)}>Download</button>
                            <button onClick={() => handleDelete(img.name)}>Delete</button>
                        </div>
                    </div>
                ))}
            </div>

            {selected && (
                <div className="lightbox" onClick={() => setSelected(null)}>
                    <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
                        <img src={selected.url} alt={selected.name} />
                        <div className="lightbox-actions">
                            <button onClick={() => downloadImage(selected)}>Download</button>
                            <button onClick={() => handleDelete(selected.name)}>Delete</button>
                            <button onClick={() => setSelected(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

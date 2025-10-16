// server/server.js
import express from 'express'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import morgan from 'morgan'
import cors from 'cors'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 5000
const UPLOAD_DIR = path.join(__dirname, 'uploads')

// make uploads dir
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// Multer storage + limits + file filter
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
        const timestamp = Date.now()
        // sanitize filename: remove path, replace spaces
        const original = path.basename(file.originalname).replace(/\s+/g, '_').replace(/[^\w.-]/g, '')
        cb(null, `${timestamp}_${original}`)
    }
})
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB per file
    fileFilter: (req, file, cb) => {
        // accept only images
        if (/^image\/(png|jpe?g|gif|webp|bmp)$/i.test(file.mimetype)) cb(null, true)
        else cb(new Error('Only image files are allowed'))
    }
})

app.use(morgan('dev'))
app.use(cors())

// Serve uploaded files
app.use('/uploads', express.static(UPLOAD_DIR))

// Helper: list images metadata
function listImages() {
    const files = fs.readdirSync(UPLOAD_DIR).filter(f => !f.startsWith('.'))
    return files.map(f => {
        const p = path.join(UPLOAD_DIR, f)
        const stat = fs.statSync(p)
        return {
            name: f,
            url: `/uploads/${encodeURIComponent(f)}`,
            size: stat.size,
            createdAt: stat.ctimeMs
        }
    }).sort((a, b) => b.createdAt - a.createdAt)
}

// GET /api/images
app.get('/api/images', (req, res) => {
    try {
        return res.json(listImages())
    } catch (err) {
        console.error(err)
        return res.status(500).json({ error: 'Could not list images' })
    }
})

// POST /api/upload
app.post('/api/upload', upload.array('files', 50), (req, res) => {
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No files uploaded' })
    const images = req.files.map(f => ({ name: f.filename, url: `/uploads/${encodeURIComponent(f.filename)}`, size: f.size }))
    return res.json({ uploaded: images })
})

// DELETE /api/images/:filename
app.delete('/api/images/:filename', (req, res) => {
    const filename = req.params.filename
    const filepath = path.join(UPLOAD_DIR, filename)
    if (!fs.existsSync(filepath)) return res.status(404).json({ error: 'File not found' })
    try {
        fs.unlinkSync(filepath)
        return res.json({ deleted: filename })
    } catch (err) {
        console.error(err)
        return res.status(500).json({ error: 'Could not delete file' })
    }
})

// Serve client build when in production (optional)
const CLIENT_DIST = path.join(__dirname, '..', 'dist')
if (fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST))
    app.get('*', (req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')))
}

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`))

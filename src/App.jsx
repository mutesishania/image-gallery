import React, { useState, useEffect } from 'react'
import Gallery from './components/Gallery.jsx'
import './index.css'

export default function App() {
    const [darkMode, setDarkMode] = useState(false)

    useEffect(() => {
        document.body.className = darkMode ? 'dark' : ''
    }, [darkMode])

    return (
        <div>
            <header className="app-header">
                <h1>📸 Image Gallery</h1>
                <div className="header-actions">
                    <button onClick={() => setDarkMode(prev => !prev)}>
                        {darkMode ? 'Light Mode' : 'Dark Mode'}
                    </button>
                </div>
            </header>

            <main>
                <Gallery />
            </main>

            <footer className="app-footer">
                <small>Built with Vite & React — demo with Express backend</small>
            </footer>
        </div>
    )
}

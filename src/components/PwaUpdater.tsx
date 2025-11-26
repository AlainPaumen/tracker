import { useEffect, useState } from 'react'

import { useRegisterSW } from 'virtual:pwa-register/react'

export default function PwaUpdater() {
    const [promptVisible, setPromptVisible] = useState(false)
    const [message, setMessage] = useState<string | null>(null)

    const { updateServiceWorker } = useRegisterSW({
        onRegisteredSW(_, registration) {
            if (registration) {
                setInterval(() => {
                    registration.update().catch(() => {
                        /* noop */
                    })
                }, 60 * 60 * 1000)
            }
        },
        onNeedRefresh() {
            setMessage('New version ready')
            setPromptVisible(true)
        },
        onOfflineReady() {
            setMessage('Ready for offline use')
            setPromptVisible(true)
        },
    })

    useEffect(() => {
        if (!promptVisible) return
        const timer = setTimeout(() => setPromptVisible(false), 5000)
        return () => clearTimeout(timer)
    }, [promptVisible])

    if (!promptVisible || !message) {
        return null
    }

    return (
        <div className="fixed bottom-4 left-1/2 z-50 w-full max-w-sm -translate-x-1/2 rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3 text-sm text-white shadow-2xl shadow-cyan-500/20 backdrop-blur">
            <div className="flex items-center justify-between gap-4">
                <span>{message}</span>
                {message === 'New version ready' ? (
                    <button
                        onClick={() => updateServiceWorker(true)}
                        className="rounded-full bg-cyan-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-950"
                    >
                        Update
                    </button>
                ) : null}
            </div>
        </div>
    )
}

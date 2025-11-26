/// <reference types="vite/client" />

declare module 'virtual:pwa-register/react' {
    type RegisterSWOptions = {
        immediate?: boolean
        onRegisteredSW?: (swScriptUrl: string, registration: ServiceWorkerRegistration | undefined) => void
        onRegisterError?: (error: Error) => void
        onNeedRefresh?: () => void
        onOfflineReady?: () => void
    }

    export function useRegisterSW(options?: RegisterSWOptions): {
        needRefresh: boolean
        offlineReady: boolean
        updateServiceWorker: (reloadPage?: boolean) => Promise<void>
    }
}

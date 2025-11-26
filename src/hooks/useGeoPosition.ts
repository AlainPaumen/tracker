import { useEffect, useMemo, useRef, useState } from 'react'

type PermissionValue = PermissionState | 'unsupported'

export interface GeoPoint {
    latitude: number
    longitude: number
    accuracy: number
    altitude: number | null
    heading: number | null
    speed: number | null
    timestamp: number
}

interface GeoState {
    position: GeoPoint | null
    permission: PermissionValue
    error: string | null
    isSupported: boolean
}

const initialState: GeoState = {
    position: null,
    permission: 'prompt',
    error: null,
    isSupported: false,
}

export function useGeoPosition(active: boolean) {
    const [state, setState] = useState<GeoState>(initialState)
    const watchIdRef = useRef<number | null>(null)
    const latestActive = useRef(active)

    const isSupported = useMemo(
        () => typeof window !== 'undefined' && 'geolocation' in navigator,
        [],
    )

    useEffect(() => {
        latestActive.current = active
    }, [active])

    useEffect(() => {
        if (!isSupported) {
            setState((prev) => ({ ...prev, permission: 'unsupported', isSupported: false }))
            return
        }

        let permissionStatus: PermissionStatus | null = null
        setState((prev) => ({ ...prev, isSupported: true }))

        if (navigator.permissions?.query) {
            navigator.permissions
                .query({ name: 'geolocation' })
                .then((status) => {
                    permissionStatus = status
                    setState((prev) => ({ ...prev, permission: status.state }))
                    status.onchange = () =>
                        setState((prev) => ({ ...prev, permission: status.state }))
                })
                .catch(() => {
                    /* ignore */
                })
        }

        return () => {
            if (permissionStatus) {
                permissionStatus.onchange = null
            }
        }
    }, [isSupported])

    useEffect(() => {
        if (!isSupported) {
            return
        }

        if (!active) {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current)
                watchIdRef.current = null
            }
            return
        }

        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                setState((prev) => ({
                    ...prev,
                    position: {
                        latitude: pos.coords.latitude,
                        longitude: pos.coords.longitude,
                        accuracy: pos.coords.accuracy,
                        altitude: pos.coords.altitude,
                        heading: pos.coords.heading,
                        speed: pos.coords.speed,
                        timestamp: pos.timestamp,
                    },
                    error: null,
                }))
            },
            (err) => {
                setState((prev) => ({ ...prev, error: err.message }))
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 5000,
            },
        )

        return () => {
            if (watchIdRef.current !== null) {
                navigator.geolocation.clearWatch(watchIdRef.current)
                watchIdRef.current = null
            }
        }
    }, [active, isSupported])

    return state
}

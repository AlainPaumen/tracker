import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import {
  QueryFunctionContext,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Activity, Crosshair, ShieldAlert } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useGeoPosition, type GeoPoint } from '@/hooks/useGeoPosition'

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

type PingRecord = GeoPoint & {
  identifier: string
  receivedAt: string
}

type PingResponse = {
  ok: boolean
  received: PingRecord
  totals: {
    uniqueIdentifiers: number
    totalPings: number
  }
  recent: PingRecord[]
}

type HistoryResponse = {
  identifier: string
  pings: PingRecord[]
}

const pingServer = async (payload: {
  identifier: string
  position: GeoPoint
}): Promise<PingResponse> => {
  const response = await fetch(`${API_BASE_URL}/api/pings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error('Unable to send location to server')
  }

  return response.json() as Promise<PingResponse>
}

const fetchHistory = async ({
  queryKey,
}: QueryFunctionContext<[string, string]>): Promise<HistoryResponse> => {
  const [, identifier] = queryKey
  const response = await fetch(
    `${API_BASE_URL}/api/pings?identifier=${encodeURIComponent(identifier)}`,
  )

  if (!response.ok) {
    throw new Error('Unable to load ping history')
  }

  return response.json() as Promise<HistoryResponse>
}

export const Route = createFileRoute('/' as const)({ component: GeoPulseDashboard })

function GeoPulseDashboard() {
  const [isActive, setIsActive] = useState(false)
  const [identifier, setIdentifier] = useState(() => generateIdentifier())
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const coordsRef = useRef<GeoPoint | null>(null)
  const queryClient = useQueryClient()

  const { position, permission, error, isSupported } = useGeoPosition(isActive)

  useEffect(() => {
    coordsRef.current = position
  }, [position])

  const historyQuery = useQuery({
    queryKey: ['pingHistory', identifier],
    queryFn: fetchHistory,
    enabled: Boolean(identifier),
    refetchInterval: isActive ? 10000 : 30000,
  })

  const { mutate: sendPing, isPending, isError, error: mutationError } =
    useMutation({
      mutationFn: pingServer,
      onSuccess: (data) => {
        setStatusMessage(
          `Last beacon delivered at ${new Date(data.received.receivedAt).toLocaleTimeString()}`,
        )
        queryClient.invalidateQueries({ queryKey: ['pingHistory', identifier] })
      },
      onError: () => {
        setStatusMessage('Could not contact server')
      },
    })

  useEffect(() => {
    if (!isActive || !identifier) {
      return
    }

    const sendIfReady = () => {
      if (!coordsRef.current) {
        return
      }

      sendPing({
        identifier,
        position: coordsRef.current,
      })
    }

    const initialTimeout = setTimeout(sendIfReady, 1000)
    const interval = setInterval(sendIfReady, 10_000)

    return () => {
      clearTimeout(initialTimeout)
      clearInterval(interval)
    }
  }, [identifier, isActive, sendPing])

  const disableToggle =
    !isSupported || permission === 'denied' || !identifier.trim() || isPending

  const latestPing = historyQuery.data?.pings[0]

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-900 to-slate-950 p-8 shadow-2xl shadow-cyan-900/40">
          <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-400">
                Passive Tracking
              </p>
              <h1 className="mt-2 text-4xl font-semibold">
                Stream geolocation beacons every 10 seconds
              </h1>
              <p className="mt-3 max-w-3xl text-slate-300">
                GeoPulse runs entirely in the browser as a PWA, capturing the device coordinates and
                relaying them to your secure Express server using TanStack Query for resilient
                background uploads.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/80 px-5 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Beacon Interval</span>
                <span className="font-semibold text-cyan-300">10 seconds</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-slate-400">Server</span>
                <span className="font-mono text-slate-200">{API_BASE_URL}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-black/40">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm text-slate-400">Tracking Identifier</p>
                    <p className="text-2xl font-semibold">{identifier}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-400">Broadcasting</span>
                    <Switch
                      checked={isActive}
                      disabled={disableToggle}
                      onCheckedChange={(checked) => setIsActive(checked)}
                    />
                  </div>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-[1fr_auto]">
                  <Input
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    disabled={isActive}
                    placeholder="walker-01"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isActive}
                    onClick={() => setIdentifier(generateIdentifier())}
                  >
                    Shuffle ID
                  </Button>
                </div>
                <p className="mt-3 text-sm text-slate-400">
                  {permission === 'denied'
                    ? 'Location permission denied. Please enable permissions in your browser settings.'
                    : !isSupported
                      ? 'This device does not expose the Geolocation API.'
                      : 'The identifier locks while tracking is active to ensure consistent server payloads.'}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <InfoBadge
                  label="Permission"
                  value={formatPermission(permission)}
                  icon={<ShieldAlert className="h-5 w-5" />}
                />
                <InfoBadge
                  label="Status"
                  value={statusMessage ?? (isActive ? 'Awaiting next ping' : 'Idle')}
                  icon={<Activity className="h-5 w-5" />}
                />
                <InfoBadge
                  label="Last Ping"
                  value={latestPing ? formatTimestamp(latestPing.receivedAt) : 'None yet'}
                  icon={<Crosshair className="h-5 w-5" />}
                />
              </div>

              <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
                <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Current fix</p>
                {position ? (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Coordinate value={position.latitude} label="Latitude" />
                    <Coordinate value={position.longitude} label="Longitude" />
                    <Coordinate value={position.accuracy} label="Accuracy (m)" />
                    <Coordinate value={position.speed ?? 0} label="Speed (m/s)" />
                  </div>
                ) : (
                  <p className="mt-4 text-slate-400">
                    {isActive
                      ? 'Requesting GPS fix from the device...'
                      : 'Activate broadcasting to capture live coordinates.'}
                  </p>
                )}
                {error ? <p className="mt-4 text-sm text-rose-400">{error}</p> : null}
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6">
              <div className="flex items-center justify-between">
                <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Recent uplinks</p>
                {historyQuery.isFetching ? (
                  <span className="text-xs text-cyan-300">Refreshing…</span>
                ) : null}
              </div>
              <div className="space-y-3">
                {historyQuery.data?.pings.length ? (
                  historyQuery.data.pings.slice(0, 6).map((ping) => (
                    <div
                      key={`${ping.identifier}-${ping.timestamp}`}
                      className="rounded-2xl border border-white/5 bg-slate-950/60 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{formatTimestamp(ping.receivedAt)}</span>
                        <span className="font-mono text-slate-300">
                          ±{Math.round(ping.accuracy)}m
                        </span>
                      </div>
                      <div className="mt-2 font-mono text-base">
                        {ping.latitude.toFixed(5)}, {ping.longitude.toFixed(5)}
                      </div>
                    </div>
                  ))
                ) : historyQuery.isLoading ? (
                  <p className="text-slate-400">Connecting to the server…</p>
                ) : (
                  <p className="text-slate-400">No pings stored for this identifier yet.</p>
                )}
              </div>
              {isError && mutationError instanceof Error ? (
                <p className="text-sm text-rose-400">{mutationError.message}</p>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function InfoBadge({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon: ReactNode
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/5 text-cyan-300">
        {icon}
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{label}</p>
        <p className="text-lg font-semibold text-white">{value}</p>
      </div>
    </div>
  )
}

function Coordinate({ value, label }: { value: number | null; label: string }) {
  const formatted = value == null ? '—' : value.toFixed(4)
  return (
    <div className="rounded-2xl border border-white/5 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{label}</p>
      <p className="mt-2 font-mono text-xl">{formatted}</p>
    </div>
  )
}

function generateIdentifier() {
  const random = cryptoRandomString()
  return `walker-${random}`
}

function cryptoRandomString() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID().slice(0, 8)
  }
  return Math.random().toString(36).slice(2, 10)
}

function formatPermission(permission: PermissionState | 'unsupported') {
  if (permission === 'granted') return 'Granted'
  if (permission === 'denied') return 'Denied'
  if (permission === 'unsupported') return 'Unavailable'
  return 'Prompt'
}

function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`
}

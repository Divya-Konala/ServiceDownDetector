import { useEffect, useState } from 'react'
import { MdSpeed, MdSecurity, MdOutlinePublic, MdHttp, MdDelete } from 'react-icons/md'
import { GoAlertFill } from 'react-icons/go'
import { TbLetterA, TbLetterB } from 'react-icons/tb'
import type { MonitoredService, ServiceHistoryEntry } from '../lib/api'
import { getServiceHistory } from '../lib/api'

function ServiceList({ services, onRemove, onSelect, selectedId }: {
	services: MonitoredService[]
	onRemove: (id: string) => void
	onSelect?: (id: string) => void
	selectedId?: string | null
}) {
	if (services.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
				No monitored URLs yet. Add one above to get started.
			</div>
		)
	}

	return (
		<ul className="space-y-3">
			{services.map(service => (
				<ServiceCard
					key={service.id}
					service={service}
					onRemove={onRemove}
					onSelect={onSelect}
					selected={selectedId === service.id}
				/>
			))}
		</ul>
	)
}

export default ServiceList

function relativeTime(iso?: string): string {
	if (!iso) return '—'
	const d = new Date(iso).getTime()
	const diff = Math.max(0, Date.now() - d)
	const minutes = Math.floor(diff / 60000)
	if (minutes < 1) return 'just now'
	if (minutes === 1) return '1 minute ago'
	if (minutes < 60) return `${minutes} minutes ago`
	const hours = Math.floor(minutes / 60)
	if (hours === 1) return '1 hour ago'
	if (hours < 24) return `${hours} hours ago`
	const days = Math.floor(hours / 24)
	return days === 1 ? '1 day ago' : `${days} days ago`
}

function hostFromUrl(url: string): { host: string; name: string } {
	try {
		const u = new URL(url)
		const host = u.host
		const base = host.split('.')[0]
		const name = base.charAt(0).toUpperCase() + base.slice(1)
		return { host, name }
	} catch {
		return { host: url, name: url }
	}
}

function gradeFromUptime(uptime: number): string {
	if (uptime >= 99.9) return 'A'
	if (uptime >= 99.0) return 'B+'
	if (uptime >= 97.0) return 'B'
	return 'C'
}

function countIncidents(history: ServiceHistoryEntry[]): { count: number; lastDownIso?: string } {
	let count = 0
	let lastDownIso: string | undefined
	for (let i = 0; i < history.length; i++) {
		const curr = history[i]
		const prev = i > 0 ? history[i - 1] : undefined
		if (curr.status === 'down' && prev?.status !== 'down') {
			count++
			lastDownIso = curr.timestamp
		}
	}
	return { count, lastDownIso }
}

function ServiceCard({ service, onRemove, onSelect, selected }: {
	service: MonitoredService
	onRemove: (id: string) => void
	onSelect?: (id: string) => void
	selected?: boolean
}) {
	const [hist, setHist] = useState<ServiceHistoryEntry[]>([])

	useEffect(() => {
		let active = true
		getServiceHistory(service.id).then(h => { if (active) setHist(h) })
		return () => { active = false }
	}, [service.id])

	const total = hist.length
	const upCount = hist.filter(h => h.status === 'up').length
	const uptime = total > 0 ? (upCount / total) * 100 : service.status === 'up' ? 100 : 0
	const avgMs = (() => {
		const vals = hist.map(h => h.responseMs).filter((v): v is number => typeof v === 'number')
		if (vals.length === 0) return undefined
		return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
	})()
	const latestMs = typeof service.responseMs === 'number' ? service.responseMs : avgMs
	const { count: incidentCount, lastDownIso } = countIncidents(hist)
	const grade = gradeFromUptime(uptime)
	const { host, name } = hostFromUrl(service.url)

	return (
		<li
			className={`relative rounded-md border px-5 py-4 shadow-sm cursor-pointer ${selected ? 'border-primary-400 ring-2 ring-primary-200 bg-primary-50' : 'border-gray-200 bg-white'}`}
			onClick={() => onSelect?.(service.id)}
		>
			<button
				type="button"
				onClick={(e) => { e.stopPropagation(); onRemove(service.id) }}
				className="absolute right-1 top-1 inline-flex h-4 w-4 items-center justify-center text-red-600 hover:text-red-700 text-xs"
				aria-label="Remove"
			>
				<MdDelete className="h-3 w-3" aria-hidden="true" />
			</button>

			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2">
					<span className="text-xs font-semibold uppercase text-gray-500">Response</span>
					<span className={`inline-flex h-2.5 w-2.5 rounded-full ${service.status === 'up' ? 'bg-green-500' : service.status === 'down' ? 'bg-red-500' : 'bg-gray-300'}`}></span>
				</div>
				<div className="text-xs text-gray-500">Last checked: {relativeTime(service.lastChecked)}</div>
			</div>

			<div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<div className="text-base font-semibold text-gray-900">{name}</div>
				<div className="truncate text-sm text-gray-600">{host}</div>
				<div className={`ml-auto inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${service.status === 'up' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
					{service.status === 'up' ? 'Operational' : 'Down'}
				</div>
			</div>

			<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdSpeed className="h-3.5 w-3.5" /> Uptime</div>
					<div className="text-sm font-medium">{uptime.toFixed(1)}% uptime</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdSpeed className="h-3.5 w-3.5" /> Resp. now</div>
					<div className="text-sm font-medium">{typeof latestMs === 'number' ? `${latestMs}ms` : '—'}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1">{grade.startsWith('A') ? <TbLetterA className="h-3.5 w-3.5" /> : <TbLetterB className="h-3.5 w-3.5" />} Score</div>
					<div className="text-sm font-medium">{grade}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdSpeed className="h-3.5 w-3.5" /> Avg Response</div>
					<div className="text-sm font-medium">{typeof avgMs === 'number' ? `${avgMs}ms` : '—'}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdSpeed className="h-3.5 w-3.5" /> Load Time</div>
					<div className="text-sm font-medium">{typeof avgMs === 'number' ? `${(avgMs/1000).toFixed(1)}s` : '—'}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdHttp className="h-3.5 w-3.5" /> HTTP</div>
					<div className="text-sm font-medium">—</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><GoAlertFill className="h-3.5 w-3.5" /> Incidents</div>
					<div className="text-sm font-medium">{incidentCount}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><GoAlertFill className="h-3.5 w-3.5" /> Last Incident</div>
					<div className="text-sm font-medium">{relativeTime(lastDownIso)}</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdSecurity className="h-3.5 w-3.5" /> SSL Exp</div>
					<div className="text-sm font-medium">—</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdOutlinePublic className="h-3.5 w-3.5" /> Region</div>
					<div className="text-sm font-medium">—</div>
				</div>
				<div>
					<div className="text-xs text-gray-500 flex items-center gap-1"><MdOutlinePublic className="h-3.5 w-3.5" /> DNS</div>
					<div className="text-sm font-medium">—</div>
				</div>
			</div>
		</li>
	)
}
import { useEffect, useRef, useState } from 'react'
import ServiceForm from '../components/ServiceForm'
import ServiceSidebar from '../components/ServiceSidebar'
import ServiceDetail from '../components/ServiceDetail'
import { addService, listServices, removeService, type MonitoredService } from '../lib/api'
import { createSocket } from '../lib/socket'
import ServiceCharts from '../components/ServiceCharts'

function Dashboard() {
	const [services, setServices] = useState<MonitoredService[]>([])
	const [dismissedAlertIds, setDismissedAlertIds] = useState<Set<string>>(new Set())
	const [selectedId, setSelectedId] = useState<string | null>(null)
	const socketRef = useRef<ReturnType<typeof createSocket> | null>(null)

	useEffect(() => {
		let isMounted = true
		// initial list fetch
		listServices().then(s => { if (isMounted) setServices(s) }).catch(() => {})

		// create socket once
		const s = createSocket()
		s.onSnapshot(setServices)
		s.onStatusUpdate(updated => {
			setServices(prev => prev.map(existing => (existing.id === updated.id ? updated : existing)))
		})
		socketRef.current = s

		return () => {
			isMounted = false
			s.disconnect()
		}
	}, [])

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

	function hostFromUrl(url: string): string {
		try {
			return new URL(url).host
		} catch {
			return url
		}
	}

	const total = services.length
	const upCount = services.filter(s => s.status === 'up').length
	const downCount = services.filter(s => s.status === 'down').length
	const normalCount = upCount
	const avgUptime = total > 0 ? (upCount / total) * 100 : 0

	const overallStatusText = (() => {
		if (total === 0) return 'No services'
		if (downCount > 0) return 'Partial Outage'
		if (upCount === total) return 'All Systems Operational'
		return 'Degraded Performance'
	})()

	const activeAlerts = services.filter(s => s.status === 'down' && !dismissedAlertIds.has(s.id))

	function dismissAlert(id: string) {
		setDismissedAlertIds(prev => new Set([...prev, id]))
	}

	async function handleAdd(url: string) {
		try {
			const created = await addService(url)
			setServices(prev => (
				prev.some(s => s.id === created.id)
					? prev
					: [created, ...prev]
			))
		} catch {}
	}

	async function handleRemove(id: string) {
		try {
			await removeService(id)
			setServices(prev => {
				const next = prev.filter(s => s.id !== id)
				if (selectedId === id) {
					setSelectedId(next.length ? next[0].id : null)
				}
				return next
			})
		} catch {}
	}

	return (
		<div className="mx-auto max-w-6xl p-6">
			<header className="mb-6 rounded-xl px-6 py-8 dd-gradient">
				<div className="flex items-center justify-between">
					<h1 className="text-3xl font-extrabold tracking-tight text-gray-900">DownDetector</h1>
					<span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 ring-1 ring-primary-200">
						<span className="inline-block h-1.5 w-1.5 rounded-full bg-primary-600"></span>
						Live
					</span>
				</div>
				<p className="mt-2 max-w-2xl text-sm text-gray-600">Monitor uptime and response times in real-time with a clean, modern dashboard.</p>
			</header>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
				<div className="dd-card p-4">
					<div className="text-xs font-semibold text-gray-500">Overall Status</div>
					<div className="mt-1 text-lg font-semibold text-gray-900">{overallStatusText}</div>
					<div className="mt-1 text-sm text-gray-600">{normalCount} of {total || 0} services running normally</div>
				</div>
				<div className="dd-card p-4">
					<div className="text-xs font-semibold text-gray-500">Average Uptime</div>
					<div className="mt-1 text-2xl font-extrabold text-primary-700">{avgUptime.toFixed(1)}%</div>
					<div className="mt-1 text-sm text-gray-600">Last 30 days</div>
				</div>
				<div className="dd-card p-4">
					<div className="text-xs font-semibold text-gray-500">Active Alerts</div>
					<div className="mt-1 text-2xl font-extrabold text-red-600">{activeAlerts.length}</div>
					<div className="mt-1 text-sm text-gray-600">Requiring attention</div>
				</div>
			</div>
			<div className="dd-card p-4 mb-6">
				<ServiceForm onAdd={handleAdd} />
			</div>
			<div className="dd-card p-0 mb-6 overflow-hidden">
				<div className="border-b border-gray-200 px-4 py-3">
					<h2 className="text-sm font-semibold text-gray-700">Active Alerts</h2>
				</div>
				{activeAlerts.length === 0 ? (
					<div className="px-4 py-6 text-sm text-gray-500">No active alerts</div>
				) : (
					<ul className="divide-y divide-gray-200">
						{activeAlerts.map(alert => (
							<li key={alert.id} className="flex items-center justify-between gap-3 px-4 py-3">
								<div className="min-w-0">
									<p className="truncate text-sm font-medium text-gray-900">{hostFromUrl(alert.url)} is experiencing downtime</p>
									<p className="mt-0.5 text-xs text-gray-500">{relativeTime(alert.lastChecked)}</p>
								</div>
								<button
									type="button"
									onClick={() => dismissAlert(alert.id)}
									className="inline-flex items-center justify-center rounded-md border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
								>
									Dismiss
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<aside className="lg:col-span-1">
					<ServiceSidebar services={services} selectedId={selectedId} onSelect={setSelectedId} />
				</aside>
				<section className="lg:col-span-2 space-y-6">
					{(() => {
						const selectedService = services.find(s => s.id === selectedId) || null
						return selectedService ? (
							<>
								<ServiceDetail service={selectedService} onRemove={handleRemove} />
								<ServiceCharts serviceId={selectedService.id} />
							</>
						) : (
							<div className="dd-card p-8 text-center text-gray-500">
								Select a service to view details and charts
							</div>
						)
					})()}
				</section>
			</div>
		</div>
	)
}

export default Dashboard
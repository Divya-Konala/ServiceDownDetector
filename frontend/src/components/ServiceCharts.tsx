import { useEffect, useState } from 'react'
import { getServiceHistory, type ServiceHistoryEntry } from '../lib/api'
import {
	ResponsiveContainer,
	AreaChart,
	Area,
	XAxis,
	YAxis,
	Tooltip,
	CartesianGrid,
	BarChart,
	Bar
} from 'recharts'

function formatStatus(status: string) {
	switch (status) {
		case 'up': return 1
		case 'down': return 0
		default: return 0.5
	}
}

function ServiceCharts({ serviceId }: { serviceId: string }) {
	const [history, setHistory] = useState<ServiceHistoryEntry[]>([])

	useEffect(() => {
		let active = true
		getServiceHistory(serviceId).then(h => { if (active) setHistory(h) })
		return () => { active = false }
	}, [serviceId])

	const timelineData = history.map(h => ({
		name: new Date(h.timestamp).toLocaleTimeString(),
		status: formatStatus(h.status),
	}))

	const responseData = history
		.filter(h => typeof h.responseMs === 'number')
		.map(h => ({
			name: new Date(h.timestamp).toLocaleTimeString(),
			ms: h.responseMs as number,
		}))

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
			<div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
				<h3 className="mb-3 text-sm font-semibold text-gray-700">Uptime timeline (1 = up, 0 = down)</h3>
				<div className="h-48">
					<ResponsiveContainer width="100%" height="100%">
						<AreaChart data={timelineData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
							<XAxis dataKey="name" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
							<YAxis domain={[0, 1]} tick={{ fontSize: 10 }} allowDecimals={false} />
							<Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e5e7eb' }} />
							<Area type="stepAfter" dataKey="status" stroke="#6366f1" fill="#e0e7ff" />
						</AreaChart>
					</ResponsiveContainer>
				</div>
			</div>
			<div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
				<h3 className="mb-3 text-sm font-semibold text-gray-700">Response time (ms)</h3>
				<div className="h-48">
					<ResponsiveContainer width="100%" height="100%">
						<BarChart data={responseData} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
							<CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
							<XAxis dataKey="name" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
							<YAxis tick={{ fontSize: 10 }} />
							<Tooltip contentStyle={{ borderRadius: 8, borderColor: '#e5e7eb' }} />
							<Bar dataKey="ms" fill="#6366f1" />
						</BarChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	)
}

export default ServiceCharts
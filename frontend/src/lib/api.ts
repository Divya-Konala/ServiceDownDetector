export type ServiceStatus = 'unknown' | 'up' | 'down'

export type MonitoredService = {
	id: string
	url: string
	status: ServiceStatus
	lastChecked?: string
	responseMs?: number
	error?: string
}

export type ServiceHistoryEntry = {
	timestamp: string
	status: ServiceStatus
	responseMs?: number
	error?: string
}

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api'

export async function listServices(): Promise<MonitoredService[]> {
	const res = await fetch(`${API_BASE}/services`)
	if (!res.ok) throw new Error('Failed to list services')
	const data = await res.json()
	return data.services as MonitoredService[]
}

export async function addService(url: string): Promise<MonitoredService> {
	const res = await fetch(`${API_BASE}/services`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ url }),
	})
	if (!res.ok) throw new Error('Failed to add service')
	const data = await res.json()
	return data.service as MonitoredService
}

export async function removeService(id: string): Promise<void> {
	const res = await fetch(`${API_BASE}/services/${id}`, { method: 'DELETE' })
	if (!res.ok) throw new Error('Failed to remove service')
}

export async function getServiceHistory(id: string): Promise<ServiceHistoryEntry[]> {
	const res = await fetch(`${API_BASE}/services/${id}/history`)
	if (!res.ok) throw new Error('Failed to fetch history')
	const data = await res.json()
	return data.history as ServiceHistoryEntry[]
}
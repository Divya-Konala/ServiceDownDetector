import { randomUUID } from 'crypto'
import type { MonitoredService, ServiceStatus, ServiceHistoryEntry } from './types'

const MAX_HISTORY = 500

class InMemoryStore {
	private servicesById: Map<string, MonitoredService> = new Map()
	private historyById: Map<string, ServiceHistoryEntry[]> = new Map()

	list(): MonitoredService[] {
		return Array.from(this.servicesById.values()).slice().reverse()
	}

	get(id: string): MonitoredService | undefined {
		return this.servicesById.get(id)
	}

	getHistory(id: string): ServiceHistoryEntry[] {
		return this.historyById.get(id) ?? []
	}

	add(url: string): MonitoredService {
		const service: MonitoredService = {
			id: randomUUID(),
			url,
			status: 'unknown',
		}
		this.servicesById.set(service.id, service)
		this.historyById.set(service.id, [])
		return service
	}

	remove(id: string): boolean {
		this.historyById.delete(id)
		return this.servicesById.delete(id)
	}

	updateStatus(id: string, status: ServiceStatus, info?: Partial<MonitoredService>): MonitoredService | undefined {
		const s = this.servicesById.get(id)
		if (!s) return undefined
		s.status = status
		if (info?.lastChecked !== undefined) s.lastChecked = info.lastChecked
		if (info?.responseMs !== undefined) s.responseMs = info.responseMs
		if (info?.error !== undefined) s.error = info.error

		const history = this.historyById.get(id)
		if (history) {
			const entry: ServiceHistoryEntry = {
				timestamp: s.lastChecked ?? new Date().toISOString(),
				status: s.status,
				responseMs: s.responseMs,
				error: s.error,
			}
			history.push(entry)
			if (history.length > MAX_HISTORY) history.shift()
		}

		return s
	}
}

export const store = new InMemoryStore()
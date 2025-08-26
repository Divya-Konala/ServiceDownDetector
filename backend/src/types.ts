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
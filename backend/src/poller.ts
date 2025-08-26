import { fetch } from 'undici'
import type { Server as SocketIOServer } from 'socket.io'
import { store } from './store'

function timeoutMs(ms: number): AbortSignal {
	const controller = new AbortController()
	setTimeout(() => controller.abort(), ms)
	return controller.signal
}

async function checkServiceOnce(id: string, url: string) {
	const started = Date.now()
	try {
		const res = await fetch(url, { method: 'GET', signal: timeoutMs(10000) })
		const responseMs = Date.now() - started
		const isUp = res.ok
		const updated = store.updateStatus(id, isUp ? 'up' : 'down', {
			lastChecked: new Date().toISOString(),
			responseMs,
			error: isUp ? undefined : `${res.status} ${res.statusText}`,
		})
		return updated
	} catch (err: any) {
		const responseMs = Date.now() - started
		const updated = store.updateStatus(id, 'down', {
			lastChecked: new Date().toISOString(),
			responseMs,
			error: err?.message ?? 'request failed',
		})
		return updated
	}
}

export async function runPollCycle(io: SocketIOServer) {
	const services = store.list()
	await Promise.all(
		services.map(async s => {
			const updated = await checkServiceOnce(s.id, s.url)
			if (updated) io.emit('status_update', updated)
		})
	)
}

export function startPolling(io: SocketIOServer) {
	async function runCycle() {
		await runPollCycle(io)
	}

	// Initial cycle soon after start
	setTimeout(runCycle, 1000)
	// Every minute
	setInterval(runCycle, 60_000)
}
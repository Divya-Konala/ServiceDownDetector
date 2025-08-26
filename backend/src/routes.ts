import { Router } from 'express'
import type { Server as SocketIOServer } from 'socket.io'
import { store } from './store'
import { runPollCycle } from './poller'

function looksLikeUrl(input: string): boolean {
	try {
		const u = new URL(input)
		return Boolean(u.protocol && u.host)
	} catch {
		return false
	}
}

export function createRouter(io: SocketIOServer) {
	const router = Router()

	router.get('/services', (_req, res) => {
		res.json({ services: store.list() })
	})

	router.get('/services/:id/history', (req, res) => {
		const { id } = req.params
		const history = store.getHistory(id)
		res.json({ history })
	})

	router.post('/services', async (req, res) => {
		const { url } = req.body ?? {}
		if (typeof url !== 'string' || !looksLikeUrl(url)) {
			return res.status(400).json({ error: 'Invalid url' })
		}
		const service = store.add(url)
		io.emit('services_snapshot', { services: store.list() })
		// immediately poll all services once so statuses reflect quickly
		runPollCycle(io).catch(() => {})
		res.status(201).json({ service })
	})

	router.delete('/services/:id', (req, res) => {
		const { id } = req.params
		const ok = store.remove(id)
		if (!ok) return res.status(404).json({ error: 'Not found' })
		io.emit('services_snapshot', { services: store.list() })
		res.status(204).send()
	})

	return router
}
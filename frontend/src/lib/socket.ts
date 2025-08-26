import { io, Socket } from 'socket.io-client'
import type { MonitoredService } from './api'

const SOCKET_BASE = import.meta.env.VITE_SOCKET_BASE || 'http://localhost:4000'

export type StatusUpdateHandler = (service: MonitoredService) => void
export type SnapshotHandler = (services: MonitoredService[]) => void

export function createSocket() {
	const socket: Socket = io(SOCKET_BASE, {
		withCredentials: true,
	})

	function onStatusUpdate(cb: StatusUpdateHandler) {
		socket.on('status_update', cb)
	}

	function onSnapshot(cb: SnapshotHandler) {
		socket.on('services_snapshot', ({ services }: { services: MonitoredService[] }) => cb(services))
	}

	function disconnect() {
		socket.close()
	}

	return { socket, onStatusUpdate, onSnapshot, disconnect }
}
import 'dotenv/config'
import http from 'http'
import express from 'express'
import cors from 'cors'
import { Server as SocketIOServer } from 'socket.io'
import { createRouter } from './routes'
import { store } from './store'
import { startPolling } from './poller'

const app = express()

const corsOrigins = process.env.CORS_ORIGIN
	? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
	: true

app.use(cors({ origin: corsOrigins, credentials: true }))
app.use(express.json())

app.get('/health', (_req, res) => {
	res.status(200).json({ status: 'ok' })
})

// Socket.IO needs to be created before the router so we can broadcast in routes
const httpServer = http.createServer(app)
const io = new SocketIOServer(httpServer, {
	cors: {
		origin: corsOrigins,
		methods: ['GET', 'POST'],
		credentials: true
	}
})

app.use('/api', createRouter(io))

io.on('connection', socket => {
	console.log(`[socket] connected: ${socket.id}`)
	// Send current snapshot
	socket.emit('services_snapshot', { services: store.list() })

	socket.on('disconnect', reason => {
		console.log(`[socket] disconnected: ${socket.id} (${reason})`)
	})
})

// Emit events on mutations via Express routes by tapping into res
app.post('/api/services', (req, res, next) => {
	next()
}, (_req, res, next) => next())

// Start polling and server
startPolling(io)

const PORT = Number(process.env.PORT || 4000)
httpServer.listen(PORT, () => {
	console.log(`Server listening on http://localhost:${PORT}`)
})
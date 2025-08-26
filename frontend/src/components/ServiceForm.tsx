import { FormEvent, useState } from 'react'

function looksLikeUrl(input: string): boolean {
	try {
		const u = new URL(input)
		return Boolean(u.protocol && u.host)
	} catch {
		return false
	}
}

function ServiceForm({ onAdd }: { onAdd: (url: string) => void }) {
	const [url, setUrl] = useState('')
	const [error, setError] = useState<string | null>(null)

	function handleSubmit(e: FormEvent) {
		e.preventDefault()
		if (!looksLikeUrl(url)) {
			setError('Please enter a valid URL (e.g. https://example.com)')
			return
		}
		onAdd(url)
		setUrl('')
		setError(null)
	}

	return (
		<form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
			<label htmlFor="service-url" className="sr-only">Enter URL to monitor</label>
			<input
				id="service-url"
				type="url"
				placeholder="Enter URL to monitor"
				value={url}
				onChange={e => setUrl(e.target.value)}
				className="flex-1 rounded-md border border-gray-200 bg-white/95 px-3 py-2 text-sm outline-none shadow-sm backdrop-blur focus:border-primary-500 focus:ring-2 focus:ring-primary-200"
				required
			/>
			<button
				type="submit"
				className="inline-flex items-center justify-center rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2"
			>
				Add Service
			</button>
			{error && <p role="alert" className="text-sm text-red-600 sm:ml-2">{error}</p>}
		</form>
	)
}

export default ServiceForm
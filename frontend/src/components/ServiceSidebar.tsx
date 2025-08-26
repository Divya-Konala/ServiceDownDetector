import type { MonitoredService } from '../lib/api'

function hostFromUrl(url: string): string {
	try {
		return new URL(url).host
	} catch {
		return url
	}
}

function ServiceSidebar({ services, selectedId, onSelect }: {
	services: MonitoredService[]
	selectedId: string | null
	onSelect: (id: string) => void
}) {
	if (services.length === 0) {
		return (
			<div className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-gray-500">
				No services yet
			</div>
		)
	}

	return (
		<ul className="space-y-2">
			{services.map(s => (
				<li key={s.id}>
					<button
						type="button"
						onClick={() => onSelect(s.id)}
						className={`w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm shadow-sm transition ${selectedId === s.id ? 'border-primary-400 ring-2 ring-primary-200 bg-primary-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
					>
						<span className="flex items-center gap-2 truncate">
							<span className={`inline-flex h-2.5 w-2.5 flex-shrink-0 rounded-full ${s.status === 'up' ? 'bg-green-500' : s.status === 'down' ? 'bg-red-500' : 'bg-gray-300'}`}></span>
							<span className="truncate font-medium text-gray-800">{hostFromUrl(s.url)}</span>
						</span>
					</button>
				</li>
			))}
		</ul>
	)
}

export default ServiceSidebar
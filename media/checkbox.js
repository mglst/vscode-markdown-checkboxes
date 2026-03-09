(function () {
	const dataEl = document.getElementById('vscode-markdown-preview-data');
	if (!dataEl) return;

	let resource;
	try {
		resource = JSON.parse(dataEl.getAttribute('data-settings') || '{}').source;
	} catch { return; }
	if (!resource) return;

	document.addEventListener('change', function (e) {
		const cb = e.target;
		if (!cb || !cb.classList.contains('task-list-item-checkbox')) return;

		const lineEl = cb.closest('[data-line]');
		if (!lineEl) return;
		const line = lineEl.dataset.line;
		if (line === undefined) return;

		const href = 'vscode://bierner.markdown-checkbox/toggle'
			+ '?line=' + line
			+ '&checked=' + cb.checked
			+ '&resource=' + encodeURIComponent(resource);

		const a = document.createElement('a');
		a.href = href;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	});
})();

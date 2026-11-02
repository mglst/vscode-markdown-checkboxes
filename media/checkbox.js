// Optimistic toggle for preview checkboxes.
//
// The click on a checkbox lands inside a `vscode://` anchor (see src/index.ts). The webview host
// handles that link and calls preventDefault(), which reverts the checkbox's visual toggle. The
// source edit then only shows up after the preview's ~300ms refresh debounce. Re-apply the new
// state right after the revert so the click feels instant; the next render reconciles with source.
(function () {
	document.addEventListener('click', function (e) {
		const cb = e.target;
		if (!(cb instanceof HTMLInputElement) || !cb.classList.contains('task-list-item-checkbox')) return;
		if (!cb.closest('a.task-list-item-toggle')) return;

		const checked = cb.checked; // already toggled during dispatch
		setTimeout(function () { cb.checked = checked; }, 0);
	});
})();

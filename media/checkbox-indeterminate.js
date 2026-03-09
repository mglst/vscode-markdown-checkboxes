(function () {
	function setIndeterminate() {
		document.querySelectorAll('input.task-list-item-checkbox[data-indeterminate]:not([data-indeterminate-set])')
			.forEach(function (el) {
				el.indeterminate = true;
				el.setAttribute('data-indeterminate-set', '');
			});
	}

	setIndeterminate();

	const observer = new MutationObserver(setIndeterminate);
	observer.observe(document.body, { childList: true, subtree: true });
})();

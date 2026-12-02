// Videos that behave well on any connection.
// The HTML always renders a video with `controls` and `preload="none"`: it
// downloads nothing until it's played, and without JavaScript you can still
// press play. With JavaScript, autoplay() below takes over.

// True when the visitor asked to save data, or the connection is very slow
// (2G). Only Chrome-based browsers report this; elsewhere it's false.
export function slowConnection() {
	const connection = navigator.connection;
	return !!connection && (connection.saveData || /2g/.test(connection.effectiveType ?? ''));
}

// Svelte action for a silent, looping video (detail pages): it plays only
// while it's on screen and pauses when you scroll away, so it never uses data
// for nothing. On a slow connection, Data Saver or reduced motion it doesn't
// autoplay: the poster (or empty frame) stays, with the controls to play it.
export function autoplay(node) {
	if (slowConnection() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	node.controls = false;
	node.muted = true; // set on the element too, or some browsers refuse to autoplay

	// If the browser still refuses to autoplay (e.g. iPhone Low Power Mode),
	// the controls come back so the video can be played by hand
	const play = () =>
		node.play().catch(() => {
			node.controls = true;
		});

	const observer = new IntersectionObserver(
		([entry]) => (entry.isIntersecting ? play() : node.pause()),
		{ threshold: 0.25 }
	);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
}

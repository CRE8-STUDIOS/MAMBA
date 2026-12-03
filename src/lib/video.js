// Videos that behave well on any connection.
// The HTML always renders a video with `controls` and `preload="none"`: it
// downloads nothing until it's played, and without JavaScript you can still
// press play. With JavaScript, autoplay() below takes over.

// True when a stored file is a video (by its extension). Used where a field
// can hold a photo or a video, such as a project's cover.
export const isVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url ?? '');

// True when the visitor asked to save data, or the connection is very slow
// (2G). Only Chrome-based browsers report this; elsewhere it's false.
export function slowConnection() {
	const connection = navigator.connection;
	return !!connection && (connection.saveData || /2g/.test(connection.effectiveType ?? ''));
}

// Svelte action for a silent, looping video (detail pages, Digitals): it
// plays only while it's on screen and pauses when you scroll away, so it never
// uses data for nothing. On a slow connection, Data Saver or reduced motion it
// doesn't autoplay: the poster (or empty frame) stays, with the controls to
// play it. Moving video must be stoppable, so a click, or Enter/Space when it
// has keyboard focus, pauses it (and plays it again); a paused video stays
// paused when you scroll back to it.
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

	let pausedByVisitor = false;
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) node.pause();
			else if (!pausedByVisitor) play();
		},
		{ threshold: 0.25 }
	);
	observer.observe(node);

	// Pause / play by hand. Not while the native controls are showing: then
	// they handle it themselves.
	function toggle() {
		if (node.controls) return;
		pausedByVisitor = !node.paused;
		pausedByVisitor ? node.pause() : play();
	}
	function onKey(event) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggle();
	}

	node.tabIndex = 0;
	node.addEventListener('click', toggle);
	node.addEventListener('keydown', onKey);

	return {
		destroy() {
			observer.disconnect();
			node.removeEventListener('click', toggle);
			node.removeEventListener('keydown', onKey);
		}
	};
}

// Svelte action for a moving cover on a Work card: silent and looping while
// it's on screen, paused when you scroll away. There's nothing to click (the
// card is a link), so with reduced motion, Data Saver or a slow connection it
// doesn't move at all: it shows its first frame as a still photo instead.
export function coverVideo(node) {
	node.muted = true;
	if (slowConnection() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
		node.preload = 'metadata';
		node.src += '#t=0.1'; // load just enough to show the first frame
		return;
	}

	const observer = new IntersectionObserver(
		([entry]) => (entry.isIntersecting ? node.play().catch(() => {}) : node.pause()),
		{ threshold: 0.25 }
	);
	observer.observe(node);
	return { destroy: () => observer.disconnect() };
}

// Svelte actions for things appearing smoothly:
// reveal() fades an element up into place the first time it scrolls into
// view (Digitals, Work grids and detail pages). `delay` (ms) staggers
// elements next to each other. imageFade() fades a photo in once it has
// loaded, so it doesn't pop in line by line. With reduced motion they do
// nothing, so everything just shows.

export function reveal(node, delay = 0) {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	// Start hidden and a bit lower; clearing the inline styles animates it back
	const timing = `1.1s var(--ease-out) ${delay}ms`;
	node.style.opacity = '0';
	node.style.transform = 'translateY(36px)';
	node.style.transition = `opacity ${timing}, transform ${timing}`;

	// Show it once 15% is on screen, then stop watching
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.style.opacity = '';
			node.style.transform = '';
			observer.disconnect();
			// Then hand back to the stylesheet's own transitions (hover, press)
			setTimeout(() => (node.style.transition = ''), 1100 + delay);
		},
		{ threshold: 0.15 }
	);

	observer.observe(node);
	return { destroy: () => observer.disconnect() };
}

// Fades an <img> in once it has finished loading. Photos that are already
// loaded (from the cache) are left alone, so they don't blink. Without
// JavaScript the photo simply shows.
export function imageFade(node) {
	if (node.complete || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

	node.style.opacity = '0';
	node.style.transition = 'opacity 0.6s var(--ease-out)';

	// Back to the stylesheet's own transition (e.g. the hover zoom) once faded in
	const show = () => {
		node.style.opacity = '';
		setTimeout(() => (node.style.transition = ''), 600);
	};
	node.addEventListener('load', show, { once: true });
	node.addEventListener('error', show, { once: true });
	return {
		destroy() {
			node.removeEventListener('load', show);
			node.removeEventListener('error', show);
		}
	};
}

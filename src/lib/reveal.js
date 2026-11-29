// Svelte action that fades an element up into place the first time it scrolls
// into view. Used on the Digitals page. `delay` (ms) staggers elements next to
// each other. With reduced motion it does nothing, so the element just shows.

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
		},
		{ threshold: 0.15 }
	);

	observer.observe(node);
	return { destroy: () => observer.disconnect() };
}

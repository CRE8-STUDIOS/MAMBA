// For admin forms: use:enhance={keep} keeps what's typed after saving
// (SvelteKit clears a form after a successful submit by default).
export const keep =
	() =>
	({ update }) =>
		update({ reset: false });

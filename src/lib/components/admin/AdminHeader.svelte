<!--
  Top bar of the admin: MAMBA ADMIN (back to the overview), the sections,
  a link to the live site and Sign out. The current section is marked with
  aria-current.
-->

<script>
	import { page } from '$app/state';

	const sections = [
		{ href: '/admin', label: 'Overview' },
		{ href: '/admin/home', label: 'Home' },
		{ href: '/admin/digitals', label: 'Digitals' },
		{ href: '/admin/portfolio', label: 'Portfolio' },
		{ href: '/admin/work', label: 'Work' },
		{ href: '/admin/texts', label: 'Texts' },
		{ href: '/admin/admins', label: 'Admins' }
	];

	const isCurrent = (href) =>
		href === '/admin' ? page.url.pathname === '/admin' : page.url.pathname.startsWith(href);
</script>

<header>
	<a class="brand font-display" href="/admin">MAMBA <span>Admin</span></a>

	<nav aria-label="Admin">
		{#each sections as section (section.href)}
			<a href={section.href} aria-current={isCurrent(section.href) ? 'page' : undefined}>
				{section.label}
			</a>
		{/each}
	</nav>

	<div class="account">
		<a href="/" target="_blank" rel="noopener">View site ↗</a>
		<!-- Signing out is a form, so it works without JavaScript too -->
		<form method="POST" action="/admin/login?/logout">
			<button class="button quiet" type="submit">Sign out</button>
		</form>
	</div>
</header>

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-sm) var(--space-lg);
		padding-bottom: var(--space-md);
		margin-bottom: var(--space-lg);
		border-bottom: 1px solid var(--color-grey-dark);
	}

	.brand {
		font-size: 1.5rem;
	}

	.brand span {
		font-family: var(--font-body);
		font-size: 0.875rem;
		text-transform: uppercase;
		letter-spacing: var(--tracking-body);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs) var(--space-md);
		text-transform: uppercase;
		font-size: 0.875rem;
		letter-spacing: var(--tracking-body);
	}

	nav a[aria-current='page'] {
		text-decoration: underline;
		text-decoration-color: var(--color-accent);
		text-decoration-thickness: 2px;
		text-underline-offset: 0.3em;
	}

	.account {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin-left: auto;
		font-size: 0.875rem;
	}
</style>

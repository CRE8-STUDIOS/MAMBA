<!--
  Admin navigation. On a computer a sidebar on the left: MAMBA, the pages you
  can edit, and at the bottom "View site" and Sign out. On a phone a bar at
  the top with the pages in a row you can swipe. The page you're on is marked
  (aria-current).
-->

<script>
	import { page } from '$app/state';

	let { email } = $props();

	const sections = [
		{ href: '/admin', label: 'Overview' },
		{ href: '/admin/home', label: 'Home' },
		{ href: '/admin/digitals', label: 'Digitals' },
		{ href: '/admin/portfolio', label: 'Portfolio' },
		{ href: '/admin/work', label: 'Work' },
		{ href: '/admin/admins', label: 'Admins' }
	];

	const isCurrent = (href) =>
		href === '/admin' ? page.url.pathname === '/admin' : page.url.pathname.startsWith(href);
</script>

<aside>
	<a class="brand" href="/admin">
		<span class="font-display">MAMBA</span>
		<span class="tag">Admin</span>
	</a>

	<nav aria-label="Admin">
		{#each sections as section (section.href)}
			<a href={section.href} aria-current={isCurrent(section.href) ? 'page' : undefined}>
				{section.label}
			</a>
		{/each}
	</nav>

	<div class="account">
		<a class="site" href="/" target="_blank" rel="noopener">View site ↗</a>
		<p class="email">{email}</p>
		<!-- Signing out is a form, so it works without JavaScript too -->
		<form method="POST" action="/admin/login?/logout">
			<button class="button quiet" type="submit">Sign out</button>
		</form>
	</div>
</aside>

<style>
	aside {
		position: sticky;
		top: 0;
		display: flex;
		flex-direction: column;
		gap: 2rem;
		height: 100svh;
		padding: 1.75rem 1.25rem;
		border-right: 1px solid var(--admin-line);
		background-color: var(--admin-card);
	}

	.brand {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		padding-inline: 0.75rem;
		font-size: 1.5rem;
	}

	.tag {
		padding: 0.1rem 0.5rem;
		border-radius: 999px;
		background-color: var(--admin-soft);
		font-size: 0.75rem;
		color: var(--admin-muted);
	}

	nav {
		display: grid;
		gap: 0.25rem;
	}

	nav a {
		padding: 0.6rem 0.75rem;
		border-radius: 10px;
		color: var(--admin-muted);
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	nav a:hover {
		background-color: var(--admin-soft);
		color: var(--admin-text);
	}

	nav a[aria-current='page'] {
		background-color: var(--admin-text);
		color: var(--color-white);
	}

	.account {
		display: grid;
		gap: 0.75rem;
		margin-top: auto;
		padding-inline: 0.75rem;
		font-size: 0.9rem;
	}

	.site {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.email {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--admin-muted);
	}

	/* Phones and small tablets: a bar at the top instead of a sidebar */
	@media (max-width: 900px) {
		aside {
			z-index: 10;
			flex-direction: row;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.75rem 1rem;
			height: auto;
			padding: 0.75rem 1rem;
			border-right: 0;
			border-bottom: 1px solid var(--admin-line);
		}

		.brand {
			padding: 0;
			font-size: 1.2rem;
		}

		nav {
			display: flex;
			order: 3;
			width: 100%;
			overflow-x: auto;
			scrollbar-width: none;
		}

		nav a {
			flex: none;
			padding: 0.4rem 0.8rem;
			border-radius: 999px;
		}

		.account {
			display: flex;
			align-items: center;
			margin-left: auto;
			margin-top: 0;
			padding: 0;
		}

		.email {
			display: none;
		}
	}
</style>

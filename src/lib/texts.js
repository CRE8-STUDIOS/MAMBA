// Every fixed word on the site, editable in the admin (Texts page) and stored
// in the site_text table. Each key has a built-in word that's used when the
// admin left it empty, so the site never shows a blank. `group` is only for
// sorting them on the Texts page.

export const TEXTS = {
	// Menu
	'menu.digitals': { group: 'Menu', label: 'Menu: Digitals', value: 'Digitals' },
	'menu.portfolio': { group: 'Menu', label: 'Menu: Portfolio', value: 'Portfolio' },
	'menu.work': { group: 'Menu', label: 'Menu: Work', value: 'Work' },

	// The words under MAMBA in the header
	'header.portfolio': { group: 'Header', label: 'Under MAMBA on Portfolio', value: 'Portfolio' },
	'header.work': { group: 'Header', label: 'Under MAMBA on Work (red)', value: 'Work' },
	'header.modelling': { group: 'Header', label: 'Section name: modelling', value: 'Modelling' },
	'header.content_creation': {
		group: 'Header',
		label: 'Section name: content creation',
		value: 'Content creation'
	},

	// Work
	'work.model': { group: 'Work', label: 'Choice panel: modelling', value: 'Model' },
	'work.content_creation': {
		group: 'Work',
		label: 'Choice panel: content creation',
		value: 'Content creation'
	},
	'filter.all': { group: 'Work', label: 'Filter: all', value: 'All' },
	'filter.brand': { group: 'Work', label: 'Filter: brands', value: 'Brands' },
	'filter.campaign': { group: 'Work', label: 'Filter: campaign', value: 'Campaign' },
	'filter.runway': { group: 'Work', label: 'Filter: runway', value: 'Runway' },
	'filter.magazine': { group: 'Work', label: 'Filter: magazine', value: 'Magazine' },
	'filter.concept': { group: 'Work', label: 'Filter: concepts', value: 'Concepts' },
	'work.empty': { group: 'Work', label: 'Filter with no projects', value: 'Nothing here yet' },

	// Digitals
	'digitals.height': { group: 'Digitals', label: 'Measurement: height', value: 'Height' },
	'digitals.bust': { group: 'Digitals', label: 'Measurement: bust', value: 'Bust' },
	'digitals.waist': { group: 'Digitals', label: 'Measurement: waist', value: 'Waist' },
	'digitals.hips': { group: 'Digitals', label: 'Measurement: hips', value: 'Hips' },
	'digitals.top': { group: 'Digitals', label: 'Size: top', value: 'Top' },
	'digitals.bottom': { group: 'Digitals', label: 'Size: bottom', value: 'Bottom' },
	'digitals.shoes': { group: 'Digitals', label: 'Size: shoes', value: 'Shoes' },
	'digitals.hair': { group: 'Digitals', label: 'Hair', value: 'Hair' },
	'digitals.eyes': { group: 'Digitals', label: 'Eyes', value: 'Eyes' },
	'digitals.link_portfolio': { group: 'Digitals', label: 'Link: Portfolio', value: 'Portfolio' },
	'digitals.link_work': { group: 'Digitals', label: 'Link: Work', value: 'Work' },
	'digitals.link_instagram': { group: 'Digitals', label: 'Link: Instagram', value: 'Instagram' },
	'digitals.link_tiktok': { group: 'Digitals', label: 'Link: TikTok', value: 'TikTok' },
	'digitals.intro_video': {
		group: 'Digitals',
		label: 'Heading above the video',
		value: 'Introduction video'
	},
	'video.play': { group: 'Digitals', label: 'Video button: play', value: 'Play' },
	'video.sound_on': { group: 'Digitals', label: 'Video button: sound on', value: 'Sound on' },
	'video.sound_off': { group: 'Digitals', label: 'Video button: sound off', value: 'Sound off' },

	// Portfolio
	'portfolio.look_inside': { group: 'Portfolio', label: 'Button: open', value: 'Look inside' },
	'portfolio.read_again': { group: 'Portfolio', label: 'Button: start again', value: 'Read again' },

	// Page titles and descriptions (browser tab, search results, link previews)
	'meta.home_title': {
		group: 'Search & tabs',
		label: 'Home: title',
		value: 'MAMBA · Model & content creator'
	},
	'meta.home_description': {
		group: 'Search & tabs',
		label: 'Home: description',
		value: 'MAMBA, model and content creator: digitals, portfolio and work.'
	},
	'meta.digitals_description': {
		group: 'Search & tabs',
		label: 'Digitals: description',
		value: 'MAMBA digitals: measurements, sizes and natural photos.'
	},
	'meta.portfolio_description': {
		group: 'Search & tabs',
		label: 'Portfolio: description',
		value: 'The MAMBA portfolio as a magazine to flip through.'
	},
	'meta.work_description': {
		group: 'Search & tabs',
		label: 'Work: description',
		value: 'Modelling and content creation work by MAMBA.'
	}
};

// The word for `key`: what the admin saved, or the built-in word
export function t(texts, key) {
	return texts?.[key] || TEXTS[key]?.value || '';
}

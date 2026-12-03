// Every fixed word on the site, stored in the site_text table and edited in
// the admin on the editor of the page it belongs to (`page`: home, digitals,
// portfolio or work; the menu words are with home). `group` is the heading
// it sits under there. Each key has a built-in word that's used when the
// admin left it empty, so the site never shows a blank.

export const TEXTS = {
	// Menu
	'menu.digitals': { page: 'home', group: 'Menu', label: 'Digitals', value: 'Digitals' },
	'menu.portfolio': { page: 'home', group: 'Menu', label: 'Portfolio', value: 'Portfolio' },
	'menu.work': { page: 'home', group: 'Menu', label: 'Work', value: 'Work' },

	// The words under MAMBA in the header
	'header.portfolio': {
		page: 'portfolio',
		group: 'Under MAMBA',
		label: 'Portfolio',
		value: 'Portfolio'
	},
	'header.work': {
		page: 'work',
		group: 'Under MAMBA',
		label: 'Work (red)',
		value: 'Work'
	},
	'header.modelling': {
		page: 'work',
		group: 'Under MAMBA',
		label: 'Modelling section',
		value: 'Modelling'
	},
	'header.content_creation': {
		page: 'work',
		group: 'Under MAMBA',
		label: 'Content creation section',
		value: 'Content creation'
	},

	// Work
	'work.model': {
		page: 'work',
		group: 'Choice page',
		label: 'Modelling panel',
		value: 'Model'
	},
	'work.content_creation': {
		page: 'work',
		group: 'Choice page',
		label: 'Content creation panel',
		value: 'Content creation'
	},
	'filter.all': { page: 'work', group: 'Filters', label: 'All', value: 'All' },
	'filter.brand': { page: 'work', group: 'Filters', label: 'Brands', value: 'Brands' },
	'filter.campaign': {
		page: 'work',
		group: 'Filters',
		label: 'Campaign',
		value: 'Campaign'
	},
	'filter.runway': { page: 'work', group: 'Filters', label: 'Runway', value: 'Runway' },
	'filter.magazine': {
		page: 'work',
		group: 'Filters',
		label: 'Magazine',
		value: 'Magazine'
	},
	'filter.concept': {
		page: 'work',
		group: 'Filters',
		label: 'Concepts',
		value: 'Concepts'
	},
	'work.empty': {
		page: 'work',
		group: 'Filters',
		label: 'Filter with no projects',
		value: 'Nothing here yet'
	},

	// Digitals
	'digitals.height': {
		page: 'digitals',
		group: 'Labels',
		label: 'Height',
		value: 'Height'
	},
	'digitals.bust': { page: 'digitals', group: 'Labels', label: 'Bust', value: 'Bust' },
	'digitals.waist': {
		page: 'digitals',
		group: 'Labels',
		label: 'Waist',
		value: 'Waist'
	},
	'digitals.hips': { page: 'digitals', group: 'Labels', label: 'Hips', value: 'Hips' },
	'digitals.top': { page: 'digitals', group: 'Labels', label: 'Top', value: 'Top' },
	'digitals.bottom': { page: 'digitals', group: 'Labels', label: 'Bottom', value: 'Bottom' },
	'digitals.shoes': { page: 'digitals', group: 'Labels', label: 'Shoes', value: 'Shoes' },
	'digitals.hair': { page: 'digitals', group: 'Labels', label: 'Hair', value: 'Hair' },
	'digitals.eyes': { page: 'digitals', group: 'Labels', label: 'Eyes', value: 'Eyes' },
	'digitals.link_portfolio': {
		page: 'digitals',
		group: 'Links',
		label: 'Portfolio',
		value: 'Portfolio'
	},
	'digitals.link_work': { page: 'digitals', group: 'Links', label: 'Work', value: 'Work' },
	'digitals.link_instagram': {
		page: 'digitals',
		group: 'Links',
		label: 'Instagram',
		value: 'Instagram'
	},
	'digitals.link_tiktok': {
		page: 'digitals',
		group: 'Links',
		label: 'TikTok',
		value: 'TikTok'
	},
	'digitals.intro_video': {
		page: 'digitals',
		group: 'Video',
		label: 'Heading above the video',
		value: 'Introduction video'
	},
	'video.play': { page: 'digitals', group: 'Video', label: 'Play', value: 'Play' },
	'video.sound_on': {
		page: 'digitals',
		group: 'Video',
		label: 'Sound on',
		value: 'Sound on'
	},
	'video.sound_off': {
		page: 'digitals',
		group: 'Video',
		label: 'Sound off',
		value: 'Sound off'
	},

	// Portfolio
	'portfolio.look_inside': {
		page: 'portfolio',
		group: 'Buttons',
		label: 'Open the magazine',
		value: 'Look inside'
	},
	'portfolio.read_again': {
		page: 'portfolio',
		group: 'Buttons',
		label: 'Start again (last page)',
		value: 'Read again'
	},

	// Page titles and descriptions (browser tab, search results, link previews)
	'meta.home_title': {
		page: 'home',
		group: 'Search results & browser tab',
		label: 'Title',
		value: 'MAMBA · Model & content creator'
	},
	'meta.home_description': {
		page: 'home',
		group: 'Search results & browser tab',
		label: 'Description',
		value: 'MAMBA, model and content creator: digitals, portfolio and work.'
	},
	'meta.digitals_description': {
		page: 'digitals',
		group: 'Search results & browser tab',
		label: 'Description',
		value: 'MAMBA digitals: measurements, sizes and natural photos.'
	},
	'meta.portfolio_description': {
		page: 'portfolio',
		group: 'Search results & browser tab',
		label: 'Description',
		value: 'The MAMBA portfolio as a magazine to flip through.'
	},
	'meta.work_description': {
		page: 'work',
		group: 'Search results & browser tab',
		label: 'Description',
		value: 'Modelling and content creation work by MAMBA.'
	}
};

// The word for `key`: what the admin saved, or the built-in word
export function t(texts, key) {
	return texts?.[key] || TEXTS[key]?.value || '';
}

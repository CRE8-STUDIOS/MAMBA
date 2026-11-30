// Shapes of the database rows, written as JSDoc so the editor can autocomplete
// and check them while the project stays plain JavaScript. Use them with
// @type {import('#lib/types.js').MagazinePage} and similar.

/**
 * One magazine issue (table magazine_issues).
 * @typedef {object} MagazineIssue
 * @property {string} id
 * @property {string} slug            Used in links, e.g. "issue-01"
 * @property {string} masthead        Big title on the cover, "MAMBA"
 * @property {string} issue_label     e.g. "Issue 01"
 * @property {string | null} season_label  e.g. "Spring 2026"
 * @property {boolean} is_published
 * @property {string} created_at      ISO date
 */

/**
 * One page of an issue (table magazine_pages).
 * @typedef {object} MagazinePageRow
 * @property {string} id
 * @property {string} issue_id
 * @property {number} position        1 is the cover, the highest is the back cover
 * @property {string} image_path      Path in the magazine storage bucket
 * @property {string} alt             Photo description for screen readers
 * @property {string | null} credit   Brand shown small in the corner, e.g. "PUMA"
 * @property {number} focus_x         0 to 100, horizontal point that stays in view when cropped
 * @property {number} focus_y         0 to 100, vertical point that stays in view when cropped
 * @property {string} created_at      ISO date
 */

/**
 * A page as the Portfolio page receives it: the storage path is already turned
 * into a public URL, so the browser never needs the Supabase client.
 * @typedef {Omit<MagazinePageRow, 'image_path' | 'issue_id' | 'created_at'> & { src: string }} MagazinePage
 */

export {};

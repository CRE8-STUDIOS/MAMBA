// Small sound effects, made in the browser with the Web Audio API instead of
// audio files: nothing extra to download, so they cost nothing on bad wifi.
// All of them are shaped noise:
//   spray()  the hiss of a spray can (page change, menu, filter word)
//   rattle() the ball inside the can being shaken, before a page change
//   flip()   a magazine page turning (Portfolio)
// Browsers only allow sound after the visitor has clicked or pressed a key,
// so nothing plays before that. Visitors can turn sounds off in the menu;
// that choice is remembered in localStorage.

const STORAGE_KEY = 'mamba-sound';

let context = null;
let noise = null;
let unlocked = false; // the visitor has clicked or pressed a key

// Sound is on unless the visitor turned it off before
export function soundOn() {
	try {
		return localStorage.getItem(STORAGE_KEY) !== 'off';
	} catch {
		return true; // storage blocked (private mode): just keep sound on
	}
}

let enabled = typeof localStorage === 'undefined' ? true : soundOn();

export function setSoundOn(on) {
	try {
		localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
	} catch {
		// Storage blocked: the choice lasts until the page is left
	}
	enabled = on;
}

// The audio context, made on first use. Returns null when sound is off, not
// supported, or there hasn't been a click or key yet (sounds would otherwise
// pile up and all play at the first click). Right after that first click the
// context is still waking up; sounds scheduled then simply start a moment later.
function audio() {
	if (!enabled || !unlocked || typeof AudioContext === 'undefined') return null;
	context ??= new AudioContext();
	if (context.state === 'suspended') context.resume();

	// One second of white noise, made once and reused by every sound
	if (!noise) {
		noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
		const samples = noise.getChannelData(0);
		for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
	}
	return context;
}

// Let the first click or key unlock audio, so the first page change already
// has sound (browsers keep a new audio context paused until then)
if (typeof window !== 'undefined') {
	const unlock = () => {
		unlocked = true;
		audio();
	};
	addEventListener('pointerdown', unlock, { once: true, capture: true });
	addEventListener('keydown', unlock, { once: true, capture: true });
}

// Plays the noise through a filter with a volume curve.
// shape: [[seconds from start, volume], …], the volume moves straight
// between those points. Returns nothing; the sound cleans itself up.
function noiseBurst(ctx, { start = 0, shape, filter, frequency, q = 1, sweepTo }) {
	const t = ctx.currentTime + start;
	const end = shape.at(-1)[0];

	const source = ctx.createBufferSource();
	source.buffer = noise;
	source.loop = true;
	// Start somewhere random in the noise so repeats don't sound the same
	const offset = Math.random() * 0.9;

	const band = ctx.createBiquadFilter();
	band.type = filter;
	band.frequency.setValueAtTime(frequency, t);
	if (sweepTo) band.frequency.exponentialRampToValueAtTime(sweepTo, t + end);
	band.Q.value = q;

	const volume = ctx.createGain();
	volume.gain.setValueAtTime(0, t);
	for (const [time, level] of shape) volume.gain.linearRampToValueAtTime(level, t + time);

	source.connect(band).connect(volume).connect(ctx.destination);
	source.start(t, offset);
	source.stop(t + end + 0.05);
}

// The hiss of a spray can: bright noise that comes in fast, holds while the
// nozzle is pressed and stops with a short tail. `seconds` is how long the
// nozzle is pressed, `level` how loud (0–1, kept quiet), `delay` (seconds)
// when it starts.
export function spray(seconds = 0.8, level = 0.12, delay = 0) {
	const ctx = audio();
	if (!ctx) return;
	noiseBurst(ctx, {
		start: delay,
		filter: 'bandpass',
		frequency: 5500,
		q: 0.6,
		shape: [
			[0.04, level],
			[seconds * 0.6, level * 0.85],
			[seconds, level * 0.7],
			[seconds + 0.12, 0]
		]
	});
}

// Shaking the can: a few quick clicks of the ball inside it
export function rattle(level = 0.18) {
	const ctx = audio();
	if (!ctx) return;
	for (let i = 0; i < 3; i++) {
		noiseBurst(ctx, {
			start: i * 0.075 + Math.random() * 0.01,
			filter: 'bandpass',
			frequency: 2600 + Math.random() * 600,
			q: 4,
			shape: [
				[0.003, level],
				[0.03, 0]
			]
		});
	}
}

// A page turning: a soft swish of paper that rises in pitch as the page
// moves through the air. `delay` (seconds) for pages turning one after the other.
export function flip(delay = 0, level = 0.14) {
	const ctx = audio();
	if (!ctx) return;
	noiseBurst(ctx, {
		start: delay,
		filter: 'bandpass',
		frequency: 700,
		sweepTo: 2800,
		q: 0.9,
		shape: [
			[0.05, level],
			[0.2, level * 0.6],
			[0.32, 0]
		]
	});
}

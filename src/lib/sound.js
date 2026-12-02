// Small sound effects for the Portfolio page, made in the browser with the
// Web Audio API instead of audio files: nothing extra to download, so they
// cost nothing on bad wifi. Both are shaped noise:
//   spray()  the hiss of a spray can (the graffiti letters on the wall)
//   flip()   a magazine page turning
// Browsers only allow sound after the visitor has clicked or pressed a key,
// so nothing plays before that. The sound button on the home video is the
// site's one sound switch: turned off there, these stay quiet too. The
// choice is remembered in localStorage.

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

// A magazine page turning, built from what you hear with real paper:
//   1. a little crinkle as the page lifts off the stack
//   2. rustle: many tiny random crackles while the paper bends (this is what
//      makes it sound like paper and not just wind)
//   3. an airy swoosh as the page moves through the air
//   4. a soft flap when it lands on the other side
// Everything is randomised a little, so no two turns sound the same.
// `delay` (seconds) for pages turning one after the other, `seconds` how long
// the turn takes (the animation is 0.9s), `level` how loud (0–1).
export function flip(delay = 0, level = 0.14, seconds = 0.75) {
	const ctx = audio();
	if (!ctx) return;
	const random = (min, max) => min + Math.random() * (max - min);

	// 1. Lift: a short, bright crinkle
	noiseBurst(ctx, {
		start: delay,
		filter: 'highpass',
		frequency: random(2500, 3500),
		shape: [
			[0.005, level * 0.5],
			[0.05, 0]
		]
	});

	// 2. Rustle: small crackles, most of them while the page is mid-air
	for (let i = 0; i < 28; i++) {
		const t = seconds * Math.pow(Math.random(), 0.8) * 0.85;
		const length = random(0.006, 0.022);
		noiseBurst(ctx, {
			start: delay + t,
			filter: 'bandpass',
			frequency: random(2200, 7000),
			q: random(0.8, 2),
			shape: [
				[0.002, level * random(0.15, 0.6)],
				[length, 0]
			]
		});
	}

	// 3. Swoosh: soft air that swells and fades, rising a little in pitch
	noiseBurst(ctx, {
		start: delay + 0.03,
		filter: 'bandpass',
		frequency: random(500, 700),
		sweepTo: random(1600, 2200),
		q: 0.7,
		shape: [
			[seconds * 0.35, level * 0.55],
			[seconds * 0.7, level * 0.3],
			[seconds * 0.85, 0]
		]
	});

	// 4. Landing: a short, low flap of the page meeting the other pages
	noiseBurst(ctx, {
		start: delay + seconds * 0.8,
		filter: 'bandpass',
		frequency: random(220, 320),
		q: 1.2,
		shape: [
			[0.008, level * 0.9],
			[0.09, 0]
		]
	});
}

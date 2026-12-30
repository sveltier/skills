// Colour arithmetic shared by the token generator and the tests: an `oklch(L C h)` colour as
// linear sRGB, one colour over another, and the contrast ratio of two.

/** The three numbers of an opaque `oklch(L C h)` colour. */
export function parseOklch(value) {
	const match = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(String(value).trim());
	if (!match) throw new Error(`Not an opaque oklch colour: ${value}`);
	return match.slice(1).map(Number);
}

/** The linear sRGB channels of an `oklch(L C h)` colour. */
export function linearRgb([lightness, chroma, hue]) {
	const a = chroma * Math.cos((hue * Math.PI) / 180);
	const b = chroma * Math.sin((hue * Math.PI) / 180);
	const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	].map((channel) => Math.min(1, Math.max(0, channel)));
}

const encode = (channel) => (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);
const decode = (channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);

/**
 * One colour at a share of opacity over another, as the browser paints it: mixed in encoded
 * sRGB. Both are linear sRGB channels, and so is the result.
 */
export function overLinear(top, share, bottom) {
	const [front, back] = [top.map(encode), bottom.map(encode)];
	return front.map((channel, index) => decode(channel * share + back[index] * (1 - share)));
}

/** The same for two `oklch` triples. */
export function over(top, share, bottom) {
	return overLinear(linearRgb(top), share, linearRgb(bottom));
}

/** The relative luminance of linear sRGB channels, for a contrast ratio. */
const luminance = ([red, green, blue]) => 0.2126 * red + 0.7152 * green + 0.0722 * blue;

/** The contrast ratio of two colours given as linear sRGB channels. */
export function contrast(one, other) {
	const [lighter, darker] = [luminance(one), luminance(other)].sort((x, y) => y - x);
	return (lighter + 0.05) / (darker + 0.05);
}

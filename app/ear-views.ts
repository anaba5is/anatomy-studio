// Search metadata is tiny. The ear geometry and its viewer load on demand.
export const earViews = [
  [
    "tympanic-membrane",
    "Tympanic membrane",
    "Sound waves move the eardrum. Find where its medial surface meets the handle of the malleus.",
  ],
  [
    "malleus",
    "Malleus",
    "The handle moves with the eardrum. Follow the head to its joint with the incus.",
  ],
  [
    "incus",
    "Incus",
    "The incus links the malleus to the stapes. Follow its long limb toward the head of the stapes.",
  ],
  [
    "stapes",
    "Stapes",
    "The footplate moves at the oval window. Its motion transfers vibration to fluid in the inner ear.",
  ],
  [
    "cochlea",
    "Cochlea",
    "The spiral cochlea contains the sensory organ for hearing. Movement inside it bends hair-cell bundles and initiates a neural signal.",
  ],
  [
    "vestibule",
    "Vestibule and semicircular canals",
    "The vestibule contains organs that sense head tilt and linear acceleration. The semicircular ducts within the canals sense angular acceleration.",
  ],
] as const;

export function earMatches(query: string) {
  const raw = query.trim();
  const exact = raw.match(/^za:ear-(?:(l|r)|([a-z-]+)-(l|r))$/i);
  if (exact) {
    const side = (exact[1] ?? exact[3]).toLowerCase();
    const ids = earViews.map(([key]) => "ZA:ear-" + key + "-" + side);
    if (exact[1]) return [{ id: "ZA:ear-" + side, name: "Middle and inner ear", elements: ids }];
    const hit = earViews.findIndex(([key]) => key === exact[2].toLowerCase());
    if (hit !== -1) {
      return [{
        id: ids[hit],
        name: (side === "l" ? "Left " : "Right ") + earViews[hit][1].toLowerCase(),
        elements: [ids[hit]],
      }];
    }
    return [];
  }
  const q = raw
    .toLowerCase()
    .replace(/\bear ?drums?\b/, "tympanic membrane")
    .replace(/\bhammer( bone)?$/, "malleus")
    .replace(/\banvil( bone)?$/, "incus")
    .replace(/\bstirrup( bone)?$/, "stapes")
    .replace(/\bear (bones?|ossicles)$/, "ossicles");
  const right = /^(?:r\.?|rt\.?|right)\s+|\s+\(?(?:r\.?|rt\.?|right)\)?$/.test(q);
  const side = right ? "r" : "l";
  const term = q
    .replace(/^(?:l\.?|lt\.?|left|r\.?|rt\.?|right)\s+/, "")
    .replace(/\s+\(?(?:l\.?|lt\.?|left|r\.?|rt\.?|right)\)?$/, "")
    .trim();
  if (term.length < 3) return [];
  const ids = earViews.map(([key]) => "ZA:ear-" + key + "-" + side);
  if (/^(ear|middle ear|inner ear|middle and inner ear|ossicles|hearing|balance)$/.test(term)) {
    return [{ id: "ZA:ear-" + side, name: "Middle and inner ear", elements: ids }];
  }
  return earViews.flatMap(([, label], i) =>
    label.toLowerCase().includes(term)
      ? [
          {
            id: ids[i],
            name: (side === "l" ? "Left " : "Right ") + label.toLowerCase(),
            elements: [ids[i]],
          },
        ]
      : [],
  );
}

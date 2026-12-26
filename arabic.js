// Arabic shaping + right-to-left ordering for Minecraft Bedrock.
//
// Bedrock draws text one character per cell, with no shaping and no bidi, so
// "اللعبه" comes out as separate letters in the wrong order. This module turns
// a logical Arabic string into the visual string the game should draw: every
// letter is swapped for its contextual presentation form (isolated / final /
// initial / medial, plus the lam-alef ligatures), then the result is put into
// visual order for a right-to-left reader.
//
// Pure data and string functions, no Minecraft API, so it can be unit tested.

// base code point -> [isolated, final, initial, medial] (null = that form does
// not exist for this letter)
const FORMS = {
  0x0621: [0xFE80, null, null, null],
  0x0622: [0xFE81, 0xFE82, null, null],
  0x0623: [0xFE83, 0xFE84, null, null],
  0x0624: [0xFE85, 0xFE86, null, null],
  0x0625: [0xFE87, 0xFE88, null, null],
  0x0626: [0xFE89, 0xFE8A, 0xFE8B, 0xFE8C],
  0x0627: [0xFE8D, 0xFE8E, null, null],
  0x0628: [0xFE8F, 0xFE90, 0xFE91, 0xFE92],
  0x0629: [0xFE93, 0xFE94, null, null],
  0x062A: [0xFE95, 0xFE96, 0xFE97, 0xFE98],
  0x062B: [0xFE99, 0xFE9A, 0xFE9B, 0xFE9C],
  0x062C: [0xFE9D, 0xFE9E, 0xFE9F, 0xFEA0],
  0x062D: [0xFEA1, 0xFEA2, 0xFEA3, 0xFEA4],
  0x062E: [0xFEA5, 0xFEA6, 0xFEA7, 0xFEA8],
  0x062F: [0xFEA9, 0xFEAA, null, null],
  0x0630: [0xFEAB, 0xFEAC, null, null],
  0x0631: [0xFEAD, 0xFEAE, null, null],
  0x0632: [0xFEAF, 0xFEB0, null, null],
  0x0633: [0xFEB1, 0xFEB2, 0xFEB3, 0xFEB4],
  0x0634: [0xFEB5, 0xFEB6, 0xFEB7, 0xFEB8],
  0x0635: [0xFEB9, 0xFEBA, 0xFEBB, 0xFEBC],
  0x0636: [0xFEBD, 0xFEBE, 0xFEBF, 0xFEC0],
  0x0637: [0xFEC1, 0xFEC2, 0xFEC3, 0xFEC4],
  0x0638: [0xFEC5, 0xFEC6, 0xFEC7, 0xFEC8],
  0x0639: [0xFEC9, 0xFECA, 0xFECB, 0xFECC],
  0x063A: [0xFECD, 0xFECE, 0xFECF, 0xFED0],
  0x0641: [0xFED1, 0xFED2, 0xFED3, 0xFED4],
  0x0642: [0xFED5, 0xFED6, 0xFED7, 0xFED8],
  0x0643: [0xFED9, 0xFEDA, 0xFEDB, 0xFEDC],
  0x0644: [0xFEDD, 0xFEDE, 0xFEDF, 0xFEE0],
  0x0645: [0xFEE1, 0xFEE2, 0xFEE3, 0xFEE4],
  0x0646: [0xFEE5, 0xFEE6, 0xFEE7, 0xFEE8],
  0x0647: [0xFEE9, 0xFEEA, 0xFEEB, 0xFEEC],
  0x0648: [0xFEED, 0xFEEE, null, null],
  0x0649: [0xFEEF, 0xFEF0, null, null],
  0x064A: [0xFEF1, 0xFEF2, 0xFEF3, 0xFEF4],
};

// lam + alef: alef code point -> [isolated ligature, final ligature]
const LAM_ALEF = {
  0x0622: [0xFEF5, 0xFEF6],
  0x0623: [0xFEF7, 0xFEF8],
  0x0625: [0xFEF9, 0xFEFA],
  0x0627: [0xFEFB, 0xFEFC],
};

// harakat and other combining marks: Bedrock cannot stack them on a letter, so
// they are dropped instead of showing up as loose boxes in the middle of a word
const MARKS = new Set([
  0x0640, 0x064B, 0x064C, 0x064D, 0x064E, 0x064F, 0x0650, 0x0651, 0x0652,
  0x0653, 0x0654, 0x0655, 0x0656, 0x0657, 0x0658, 0x0670, 0x06D6, 0x06D7,
  0x06D8, 0x06D9, 0x06DA, 0x06DB, 0x06DC, 0x06DF, 0x06E0, 0x06E1, 0x06E2,
  0x06E3, 0x06E4, 0x06E7, 0x06E8, 0x06EA, 0x06EB, 0x06EC, 0x06ED,
]);

export function hasArabic(text) {
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if ((cp >= 0x0600 && cp <= 0x06FF) || (cp >= 0x0750 && cp <= 0x077F) ||
        (cp >= 0xFB50 && cp <= 0xFDFF) || (cp >= 0xFE70 && cp <= 0xFEFF)) return true;
  }
  return false;
}

function canJoinForward(cp) {
  const f = FORMS[cp];
  return !!f && f[2] !== null;              // has an initial form -> dual joining
}

function canJoinBackward(cp) {
  const f = FORMS[cp];
  return !!f && f[1] !== null;              // has a final form
}

/** Replace every Arabic letter with its contextual presentation form. */
export function shape(text) {
  const chars = [];
  for (const ch of text) {
    if (MARKS.has(ch.codePointAt(0))) continue;
    chars.push(ch);
  }
  const cps = chars.map((c) => c.codePointAt(0));
  const out = [];

  for (let i = 0; i < chars.length; i++) {
    const cp = cps[i];

    // lam followed by an alef becomes one ligature glyph
    if (cp === 0x0644 && i + 1 < cps.length && LAM_ALEF[cps[i + 1]]) {
      const lig = LAM_ALEF[cps[i + 1]];
      const joinsPrev = i > 0 && canJoinForward(cps[i - 1]);
      out.push(String.fromCharCode(joinsPrev ? lig[1] : lig[0]));
      i++;                                   // the alef is inside the ligature
      continue;
    }

    const f = FORMS[cp];
    if (!f) { out.push(chars[i]); continue; }

    const joinsPrev = i > 0 && canJoinForward(cps[i - 1]);
    const joinsNext = i + 1 < cps.length && canJoinBackward(cps[i + 1]);
    let form;
    if (joinsPrev && joinsNext && f[3] !== null) form = f[3];       // medial
    else if (joinsPrev && f[1] !== null) form = f[1];               // final
    else if (joinsNext && f[2] !== null) form = f[2];               // initial
    else form = f[0];                                              // isolated
    out.push(String.fromCharCode(form));
  }
  return out.join("");
}

const LTR_CHAR = /[A-Za-z0-9\u0660-\u0669\u06F0-\u06F9]/;
const MIRROR = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{",
                 "<": ">", ">": "<", "\u00AB": "\u00BB", "\u00BB": "\u00AB" };

/** Put a shaped string into the order a right-to-left reader expects. */
export function toVisual(text) {
  const runs = [];
  let cur = null;
  for (const ch of text) {
    const t = LTR_CHAR.test(ch) ? "ltr" : "rtl";
    if (!cur || cur.t !== t) { cur = { t, s: "" }; runs.push(cur); }
    cur.s += ch;
  }
  let out = "";
  for (let i = runs.length - 1; i >= 0; i--) {
    const r = runs[i];
    out += r.t === "ltr" ? r.s : [...r.s].reverse().join("");
  }
  return [...out].map((c) => MIRROR[c] || c).join("");
}

/**
 * True when the text holds Arabic that still needs shaping. Text that already
 * contains presentation forms is treated as done, which is what keeps the
 * transform idempotent (chat re-broadcasts and the sign scan both rely on it).
 */
export function needsFix(text) {
  if (/[\uFE70-\uFEFF]/.test(text)) return false;
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF]/.test(text);
}

/** Full transform: shape then reorder. Text with no Arabic is returned as is. */
export function fix(text) {
  if (!needsFix(text)) return text;
  return toVisual(shape(text));
}

/** Turns the small LaTeX fragments Gemini sometimes emits ($\text{O}_2$) into plain Unicode (O₂). */

const SUB: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "+": "₊", "-": "₋", "=": "₌", "(": "₍", ")": "₎", x: "ₓ", n: "ₙ", m: "ₘ",
};
const SUP: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "+": "⁺", "-": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ",
};
const SYMBOLS: Record<string, string> = {
  sim: "~", approx: "≈", simeq: "≈", times: "×", cdot: "·", pm: "±", mp: "∓", le: "≤", leq: "≤", ge: "≥", geq: "≥",
  lt: "<", gt: ">", ll: "≪", gg: "≫", neq: "≠", ne: "≠", to: "→", rightarrow: "→", leftarrow: "←", uparrow: "↑",
  downarrow: "↓", propto: "∝", infty: "∞", degree: "°", circ: "°", mu: "μ", alpha: "α", beta: "β", gamma: "γ",
  delta: "δ", Delta: "Δ", phi: "φ", Phi: "Φ", lambda: "λ", rho: "ρ", sigma: "σ", tau: "τ", theta: "θ", dot: "",
  quad: " ", qquad: " ", left: "", right: "", ldots: "…", dots: "…", cdots: "…",
};

/** Use real sub/superscript characters, or keep the plain marker if any character has none. */
function script(value: string, map: Record<string, string>, marker: string) {
  const chars = [...value.trim()];
  return chars.every((c) => c === "°" || c in map) ? chars.map((c) => map[c] ?? c).join("") : `${marker}${value}`;
}

/** Commands with {arguments}, unwrapped after the symbols so \circ\text{C} is not read as \circC. */
const KEEP = /^(?:frac|sqrt|text|mathrm|mathbf|mathit|textbf|textit|operatorname|ce|rm)$/;

function convert(tex: string) {
  let s = tex
    // Gemini writes ranges and "0-g" as \text{--} and \text{-}.
    .replace(/---?/g, "–")
    .replace(/\\([A-Za-z]+)(\s*)/g, (m, name: string, space: string) =>
      KEEP.test(name) ? m : name in SYMBOLS ? SYMBOLS[name] : name + space,
    )
    .replace(/\\(?:text|mathrm|mathbf|mathit|textbf|textit|operatorname|ce|rm)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\[,;: ]/g, " ")
    .replace(/\\!/g, "")
    .replace(/\\([%$#&_{}])/g, "$1");
  s = s
    .replace(/_(?:\{([^{}]*)\}|([A-Za-z0-9]))/g, (_, a?: string, b?: string) => script(a ?? b ?? "", SUB, "_"))
    .replace(/\^(?:\{([^{}]*)\}|([A-Za-z0-9+\-°]))/g, (_, a?: string, b?: string) => script(a ?? b ?? "", SUP, "^"))
    .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "$1/$2")
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)")
    .replace(/[{}]/g, "");
  return s.replace(/ {2,}/g, " ").trim();
}

/** Prose between two prices ("$5 and $10") is not maths; formulas have TeX syntax or no spaces. */
const isMath = (s: string) => /[\\_^]/.test(s) || !/\s/.test(s);

export function plainMath(text: string, streaming = false) {
  const out = text
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, s: string) => convert(s))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, s: string) => convert(s))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, s: string) => convert(s))
    .replace(/\$([^$\n]{1,200}?)\$(?!\d)/g, (m, s: string) => (isMath(s) ? convert(s) : m));
  // Hold back a formula that is still arriving, so raw code never flashes on screen.
  return streaming ? out.replace(/(?:\$|\\\(|\\\[)[^$\n]{0,200}$/, "") : out;
}

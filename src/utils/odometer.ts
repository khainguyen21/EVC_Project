export interface OdometerSlot {
  /** Stays the same for the same place (ones, tens, tenths…), so React keeps that reel. */
  key: string;
  char: string;
  /** 0–9 for a digit that rolls; null for anything shown as plain text. */
  digit: number | null;
}

/**
 * Splits a number's text into slots for the rolling-digits display.
 * Whole-number places are counted from the right ("i0" is always the ones)
 * and decimal places from the left ("f0" is always the tenths), so when
 * 7.5 becomes 12.25 the ones and tenths roll instead of being replaced.
 */
export function odometerSlots(value: string): OdometerSlot[] {
  const dot = value.indexOf(".");
  const whole = dot === -1 ? value : value.slice(0, dot);
  const fraction = dot === -1 ? null : value.slice(dot + 1);

  const slot = (key: string, char: string): OdometerSlot => ({
    key,
    char,
    digit: /^[0-9]$/.test(char) ? Number(char) : null,
  });

  const slots = [...whole].map((char, i) => slot(`i${whole.length - 1 - i}`, char));
  if (fraction !== null) {
    slots.push(slot("dot", "."));
    [...fraction].forEach((char, i) => slots.push(slot(`f${i}`, char)));
  }
  return slots;
}

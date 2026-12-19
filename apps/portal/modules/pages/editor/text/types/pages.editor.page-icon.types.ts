/** One stroke of a drawn symbol, as the icon set describes it. */
export type PageSymbolPiece = readonly [
  name: string,
  attributes: Readonly<Record<string, unknown>>,
  ...rest: readonly unknown[],
];

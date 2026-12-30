// Private and source builds never load a network client. The optional official
// build supplies the shared reporter via the build alias, not a runtime URL.
export interface Reporter {
  canUpload: boolean;
  /** The open form, or null when it could not be shown. */
  open(): Promise<{ root?: Element } | null>;
  flushOutbox(): Promise<unknown>;
}
export function createReporter(_settings: object): Reporter | null {
  return null;
}

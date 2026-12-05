export class R2Error extends Error {
  constructor(code, message, details = undefined) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

export class ScenarioValidationError extends R2Error {}
export class TransitionError extends R2Error {}
export class JournalIntegrityError extends R2Error {}
export class DuplicateCommitError extends R2Error {}
export class LockError extends R2Error {}
export class ArtifactPolicyError extends R2Error {}

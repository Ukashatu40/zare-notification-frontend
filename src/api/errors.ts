export interface FieldIssue {
  field: string;
  error: string;
}

/** Every non-2xx answer from the backend, in the shape it documents. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: FieldIssue[];
  readonly correlationId?: string;

  constructor(init: {
    status: number;
    code: string;
    message: string;
    issues?: FieldIssue[];
    correlationId?: string;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.status = init.status;
    this.code = init.code;
    this.issues = init.issues ?? [];
    this.correlationId = init.correlationId;
  }
}

/** The server was unreachable, or answered with something that is not the documented contract. */
export class NetworkError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'NetworkError';
  }
}

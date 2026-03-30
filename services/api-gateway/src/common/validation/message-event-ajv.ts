import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

const nodeRequire = createRequire(__filename);
const schemaPath = nodeRequire.resolve('@quantum/contracts/schemas/message-event.schema.json');
const schema = JSON.parse(readFileSync(schemaPath, 'utf-8')) as object;

const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
const validateFn = ajv.compile(schema);

export function getMessageEventValidator(): ValidateFunction {
  return validateFn;
}

export function assertValidMessageEvent(data: unknown): void {
  if (!validateFn(data)) {
    const errs = validateFn.errors?.map((e) => `${e.instancePath || '/'} ${e.message}`) ?? [];
    throw new Error(errs.join('; ') || 'invalid message event');
  }
}

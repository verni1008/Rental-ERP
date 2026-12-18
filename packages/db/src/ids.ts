import { v7 } from 'uuid';

/** New primary key: UUID v7 (time-ordered), as the data model requires. */
export function newId(): string {
  return v7();
}

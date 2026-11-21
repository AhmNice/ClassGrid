import { ApiError } from "./errorHandler.js";

/** True only for object literals and `Object.create(null)`, not Date, Map, Buffer, class instances, etc. */
const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== "object" || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};

/** Trims a string and rejects blank ones. `label` is used in the error message. */
const cleanString = (value: string, label: string): string => {
  const trimmed = value.trim();
  if (trimmed === "") {
    throw new ApiError(422, `${label} cannot be empty`);
  }
  return trimmed;
};

/**
 * Cleans request data before it is validated or saved.
 *
 * Walks through an object (or array) and returns a **new, cleaned copy**.
 * The input is never mutated.
 *
 * ## Rules
 *
 * | Value                          | Result                                              |
 * | ------------------------------ | --------------------------------------------------- |
 * | `undefined` (object property)  | Property is **dropped** from the output             |
 * | `undefined` (array item)       | Kept in place, so array length and order are stable |
 * | `string` (property or item)    | Trimmed. If empty after trimming, throws `ApiError` |
 * | plain object / array           | Normalized recursively with the same rules          |
 * | `Date`, `Map`, `Set`, `Buffer`, class instances | Returned **as is** (same reference) |
 * | `null`                         | Kept as `null`                                      |
 * | number, boolean, other         | Kept as is                                          |
 *
 * ## Examples
 *
 * ```ts
 * normalize({ name: "  Ada  ", age: 30, nickname: undefined });
 * // => { name: "Ada", age: 30 }
 *
 * normalize({ emails: [" a@b.com ", "c@d.com "] });
 * // => { emails: ["a@b.com", "c@d.com"] }
 *
 * normalize({ when: new Date() });
 * // => { when: <same Date instance> }
 *
 * normalize({ note: null });
 * // => { note: null }
 *
 * normalize({ title: "   " });
 * // throws ApiError(422, "title cannot be empty")
 *
 * normalize({ tags: ["ok", "  "] });
 * // throws ApiError(422, "tags[1] cannot be empty")
 * ```
 *
 * ## Behavior to be aware of
 *
 * - **Blank strings are rejected, not removed.** Use `null` or omit the field
 *   if "no value" is valid. Optional text fields sent as `""` by a form will
 *   fail with a 422.
 * - **Fail-fast.** It throws on the first blank string it meets.
 * - **Error messages name the field.** Object properties use the key
 *   (`"name cannot be empty"`). Array items use the parent key and index
 *   (`"tags[1] cannot be empty"`). The full nested path is not reported.
 * - **Top-level strings are returned as they are.** Only strings inside
 *   objects or arrays are trimmed and checked.
 * - **Non-plain objects are not copied.** The same reference is returned, so
 *   mutating it later also affects the input.
 * - **Circular references are not handled** and cause a stack overflow.
 * - **Type note.** The return type is `T` for convenience, but dropped
 *   `undefined` keys mean the runtime shape can be narrower than `T`.
 *
 * @typeParam T - The type of the input data. The same type is returned.
 * @param data - A primitive, an object, or an array to normalize.
 * @returns A normalized deep copy of `data` (non-plain objects excepted).
 * @throws {ApiError} With status `422` when a string property or array item
 *   is blank.
 */
export function normalize<T>(data: T): T {
  return normalizeValue(data, "value") as T;
}

function normalizeValue(data: unknown, label: string): unknown {
  // Primitives, null and non-plain objects (Date, Map, Buffer, ...) are returned untouched.
  if (Array.isArray(data)) {
    return data.map((item, i) => {
      const itemLabel = `${label}[${i}]`;
      return typeof item === "string"
        ? cleanString(item, itemLabel)
        : normalizeValue(item, itemLabel);
    });
  }

  if (!isPlainObject(data)) return data;

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    // Drop undefined so it never reaches validation or the database.
    if (value === undefined) continue;

    out[key] =
      typeof value === "string"
        ? cleanString(value, key)
        : normalizeValue(value, key);
  }
  return out;
}

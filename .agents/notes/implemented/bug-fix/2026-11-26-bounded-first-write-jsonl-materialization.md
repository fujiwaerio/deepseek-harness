# Agent Note: Bounded first-write JSONL materialization

Status: implemented

English | [中文](2026-11-26-bounded-first-write-jsonl-materialization.zh.md)

## Problem

A seeded fork materializes its inherited event prefix and `session/end-seed` marker in the child's first append. The JSONL writer joined that entire batch into one string before creating its temporary file. A valid prefix can exceed V8's maximum string length, so the first write fails before the child log is published. Compressing the same body as one streamed Zstandard frame avoids the join but still makes a reader allocate the whole plaintext frame at once.

## Decision

First materialization writes the header and then groups complete event rows into JSONL buffers of about 1 Mi UTF-16 code units. A single row larger than the target remains intact. Raw mode writes those buffers directly; Zstandard mode encodes each buffer as its own checksummed frame. A small first append still has a header frame and one event frame, while a large batch adds event frames without changing record order or content.

Materialization writes into an exclusive same-directory temporary file, syncs it, then uses the existing no-overwrite POSIX link plus directory sync or Windows write-through rename. Encoding, write, sync, or close failure attempts to remove the temporary file before rejecting; if cleanup also fails, both errors are reported. Publication remains atomic, so partial frames never become a session log. The concatenated-frame reader decodes each bounded frame independently.

## Alternatives considered

**Join and compress the whole first batch.** This preserves one event frame, but both the joined string and compressed frame scale with the full inherited history; a string can exceed V8's limit before compression starts.

**Stream the whole batch through one Zstandard context.** This avoids the large joined string, but still creates one large frame whose complete plaintext is returned as one decoder buffer.

**Split serialized rows at arbitrary byte offsets.** The scanner can carry an incomplete row across decoded buffers, but splitting would fragment records across independently decoded frames and add partial-row handling to serialization. Complete-row grouping keeps each ordinary record intact in one frame.

## Testing

[`jsonl.spec.ts`](../../../../packages/session/session-persistence-jsonl/tests/jsonl.spec.ts) pins exact chunk limits, oversized single-row handling, seeded-marker ordering, and raw and compressed round trips above the 1 Mi code-unit threshold. The compressed case checks that a large initial batch publishes multiple event frames. A partial-write failure test confirms that no temporary or final artifact remains and that the same handle can retry.

## Consequences

The persisted logical header and events are unchanged, and no Session format version changes. Small compressed first appends retain their two-frame layout; large first appends now contain one frame per bounded event buffer. Raw first writes preserve the same JSONL bytes. The bounded path applies only to initial materialization; later append batches keep their existing whole-batch encoder. One oversized event remains one oversized row and frame because the event format has no per-record byte limit.

# Agent Note: Preserve successful Session forks

Status: implemented

English | [中文](2026-11-26-preserve-successful-session-forks.zh.md)

## Problem

A successful Host fork publishes a child before the Client tries to increment its inherited title. When that rename failed, the shortcut reported a fork failure and the Chat footer stayed on the source. Retrying the fork could create another child.

## Decision

The Session Controller uses the successful Host response as the result of creation. It invokes the synchronous creation callback after cataloguing the child and logs failures in the callback or optional title update. The Chat footer opens the child from the creation callback so title latency stays independent of navigation. The selected view owns history opening.

## Alternatives considered

Waiting for the title attempt couples navigation to a separate RPC. Reporting a title failure as a fork failure encourages a retry after the child has already been published.

## Testing

The Session Controller regressions assert that a refused title and a throwing callback each preserve the published child ID. The Chat injection regression holds the title operation pending and verifies that the confirmed child opens during that wait.

## Consequences

A rejected Host fork still rejects the Client operation. A child remains available under its inherited title when automatic rename is refused.

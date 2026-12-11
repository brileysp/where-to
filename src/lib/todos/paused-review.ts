// 11 Dec 2026: a staleness review reminder for an interest with no text yet has nothing to review, so it is paused: status 'waiting', due date
// cleared, and this mark added to its source. scripts/finish-interest.ts (step 8b) reopens it when the interest is finished. Owner's answer
// 'rem-empty' on the to-do sort page (https://claude.ai/artifact/SM8URAabvBZbuossPzmdfD).
export const PAUSED_REVIEW_MARK = '[paused until the interest is written]';

export const isPausedReview = (t: { status: string; source: string }) => t.status === 'waiting' && t.source.includes(PAUSED_REVIEW_MARK);

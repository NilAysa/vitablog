
BEGIN;

ALTER TABLE "ModerationDecision"
ADD CONSTRAINT "moderation_valid_transition"
CHECK (
    (
        "type" = 'APPROVE'
        AND "fromStatus" = 'PENDING'
        AND "toStatus" = 'PUBLISHED'
    )
    OR
    (
        "type" = 'REJECT'
        AND "fromStatus" = 'PENDING'
        AND "toStatus" = 'REJECTED'
    )
    OR
    (
        "type" = 'HIDE'
        AND "fromStatus" = 'PUBLISHED'
        AND "toStatus" = 'HIDDEN'
    )
    OR
    (
        "type" = 'RESTORE'
        AND "fromStatus" = 'HIDDEN'
        AND "toStatus" = 'PUBLISHED'
    )
);

ALTER TABLE "ModerationDecision"
ADD CONSTRAINT "moderation_required_reason"
CHECK (
    "type" NOT IN ('REJECT', 'HIDE')
    OR (
        "reason" IS NOT NULL
        AND "reason" ~ '[^[:space:]]'
    )
);

ALTER TABLE "Article"
ADD CONSTRAINT "article_submission_consistency"
CHECK (
    "everSubmitted" = true
    OR "status" = 'DRAFT'
);

ALTER TABLE "Article"
ADD CONSTRAINT "article_version_nonnegative"
CHECK (
    "version" >= 0
);

COMMIT;

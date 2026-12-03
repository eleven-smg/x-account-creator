# X research and planning module (proposal)

Status: a synthetic-data dashboard and an experimental, unverified official-API lookup prototype are available on draft branches. Live X access has not been tested. Keep this as a separately runnable module in the same repository for the hackathon; split it into a separate repository later only if its scope, release cycle or permissions justify it. It must not depend on the signup prototype or share credentials by default.

## Purpose

Help a user study patterns in publicly accessible posts and plan their own original content. Do not claim to reverse-engineer the complete live algorithm or predict virality. Study the published [xai-org/x-algorithm](https://github.com/xai-org/x-algorithm) For You code and the earlier [twitter/the-algorithm](https://github.com/twitter/the-algorithm) as partial, versioned evidence; production behavior, model parameters, experiments and changing context may be unavailable.

## Proposed user flow

1. User selects a public account to study; show the access level, estimated cost and coverage before retrieval.
2. Where authorized and permitted, record the account identifier, display name, handle and available profile metadata, plus a paginated, reverse-chronological list of post IDs, text, UTC creation timestamp, public metrics and metric observation time. Access and fields depend on X API plan and permissions. Profile location is free-form and not a reliable verified residence. Confirm any About-this-account field is actually accessible and permitted; X's geo-data policy restricts standalone use and storage. Do not infer a timezone or sensitive characteristics from location.
3. Show each post in Africa/Lagos and an explicitly user-selected IANA timezone, converted from the UTC instant with daylight-saving rules. Label it as a chosen comparison timezone, not as the creator's verified local timezone. If none is selected, show unknown.
4. Use media metadata expansion when available: type, count, returned order, width, height and video duration. Calculate simplified width:height for each item; missing or invalid dimensions are unknown. Store no image or video files. Confirm ordering semantics before presenting as definitive.
5. Compare time-of-day and format with outcomes, separately from exposure or click metrics when unavailable. Show sample size, date range, coverage, metric snapshot time, missing data and account baseline. Compare similarly aged posts where possible. A high engagement count is not proof of causation or future virality.
6. Generate a shortlist of testable, original-content experiments for the user to review. Avoid copying captions or media, automatically publishing, generating engagement or evading restrictions.

## Constraints and responsible handling

- The [user timeline documentation](https://docs.x.com/x-api/posts/timelines/introduction) describes up to 3,200 recent posts; reaching an account's first post is not guaranteed. Handle pagination, quota, errors, deleted/private content, access limitations and incomplete coverage.
- X's [data dictionary](https://docs.x.com/x-api/fundamentals/data-dictionary/reference) documents media dimensions and timestamps, but fields may be absent. [Metrics](https://docs.x.com/x-api/fundamentals/metrics) differ in access and availability. Confirm fields and entitlements in the actual API response.
- Review [X Developer Policy](https://docs.x.com/developer-terms/policy) for content retention, display, refresh, deletion, geodata and redistribution before collecting or exporting real content. Do not assume all account data can be stored indefinitely or redistributed.
- Avoid selecting only viral examples: compare with a representative recent baseline and show coverage. Metrics can change over time, vary with audience size, and reflect many confounders. No causal or algorithmic claims from an observational comparison alone.

## Hackathon MVP

The current prototype uses synthetic fixture accounts and a read-only dashboard: account summary, latest-post cards, dual timezone, text/media metadata, aspect ratio, metrics snapshot, and a brief observations/limitations panel. Include posts with no media, missing dimensions and multi-media attachments. No credentials, real names or external requests. Test timezone and DST transitions, incomplete data, ratio math, ordering and zero-denominator metrics. Add live API integration only after an access-and-policy review.

Tracking: [#20](https://github.com/eleven-smg/x-account-creator/issues/20), [#21](https://github.com/eleven-smg/x-account-creator/issues/21), [#22](https://github.com/eleven-smg/x-account-creator/issues/22), [#23](https://github.com/eleven-smg/x-account-creator/issues/23).

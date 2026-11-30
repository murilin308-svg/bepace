<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- News imagery in the news page shows three distinct source images distributed one near the top (lead), one in the middle, and one near the end of the article list, replacing failed images with the nearest available article image; this keeps photos authentic without extra news API calls.
- Keep authentication presentation in the existing auth route and scoped auth CSS, preserving its sign-in, signup, and recovery handlers when restyling so visual changes do not alter account behavior.

- Preserve existing persistence keys and internal chat IDs when renaming the brand; presentation changes must not discard saved conversations.

- Define translucent surfaces and highlight colors in global semantic tokens; use shared layer utilities for card blur so all modules follow the same theme.
- Keep sidebar groups in the shared app shell with route-aware expansion and individual links in icon-only mode, so every module remains accessible on desktop and mobile.
- Calendar month and week views project the existing weekday-based recurring events without changing persistence; use the shared Shadcn Calendar for date selection and shared mutations for editing.

# KitaQuest protocol (draft v0.1)

KitaQuest data is ordinary [Nostr](https://github.com/nostr-protocol/nips) events. The source of truth for these formats is `src/models/`.

> Kinds 30500 and 1501–1503 are placeholders. Before a public launch, confirm they aren't taken in the NIPs registry.

| Kind | Name | NIP | Notes |
|---|---|---|---|
| 0 | Profile | 01 | `{name, display_name, about, picture}` |
| 5 | Deletion | 09 | Used to clear a vote. Only the author's own events are deleted. |
| 7 | Vote | 25 | Content `+` or `-`. Tags `a` (quest), `p`, `k=30500`. The latest vote per voter wins. |
| 1111 | Comment | 22 | Root tags `A/K/P` point to the quest. Parent is `a` (top-level) or `e` (reply). |
| 1501 | Quest application | — | `a` (quest), `p` (quest giver). Content is a message to the giver. |
| 1502 | Quest submission | — | Sent by the assigned adventurer. `a`, `p`, optional `image`. Content is the proof note. |
| 1503 | Completion receipt | — | Sent by the quest giver. `a`, `e` (quest version), `p` (adventurer), `reward…`, `rating` 1–5. Content is the review. |
| 30500 | Quest | — | Addressable (see below) |
| 34550 | Tavern | 72 | Addressable community: `d` slug, `name`, `description`, `emoji`, moderator `p` tags |

## Quest (kind 30500)

```json
{
  "kind": 30500,
  "content": "Third floor, no lift. About an hour.",
  "tags": [
    ["d", "k3xq9m2ab7"],
    ["title", "Carry a sofa upstairs"],
    ["t", "moving"],
    ["difficulty", "D"],
    ["reward", "xp", "150"],
    ["reward", "rep", "10"],
    ["reward", "money", "30", "MYR"],
    ["reward", "item", "Nasi lemak breakfast"],
    ["status", "open"],
    ["a", "34550:<tavern-owner-pubkey>:moving"],
    ["location", "Bangsar"],
    ["deadline", "1767225600"],
    ["alt", "KitaQuest quest: Carry a sofa upstairs"]
  ]
}
```

- `status` is set by the quest giver and is one of `open`, `assigned` (with `["p", <adventurer>]`) or `cancelled`. The giver changes it by republishing the event with the same `d` tag.
- The status users see is worked out by the node: **open → assigned → submitted** (the adventurer has sent proof) **→ completed** (a receipt exists). It can also be **cancelled**, or **expired** when an open quest passes its deadline.
- Rewards are capped by difficulty:

  | Difficulty | F | E | D | C | B | A | S |
  |---|---|---|---|---|---|---|---|
  | Max XP | 50 | 100 | 200 | 350 | 500 | 800 | 1200 |
  | Max reputation | 5 | 10 | 15 | 20 | 30 | 40 | 50 |

## Node rules (enforced by `PublishEvent`)

1. The signature must be valid, the kind must be allowed, the event must have a valid shape, and `created_at` can't be more than 10 minutes in the future.
2. Rate limits apply per pubkey.
3. Quest updates: the tavern must exist. Completed or cancelled quests are frozen, and rewards are locked once the quest is assigned. The assignee must have applied and can't be the quest giver.
4. Applications are allowed only on open quests, never on your own, and once per quest.
5. Only the assignee can submit proof.
6. Only the quest giver can issue the receipt, it must name the assignee, it can be issued once, and its rewards must equal the quest's rewards.
7. **Moderation (read side):** a node only serves quests that have been approved. Quests from other authors stay pending until an admin approves them. The node stores moderation decisions outside the event log. Other relays can apply their own policies.

## Progression

- Reaching level *L* takes `50·L·(L−1)` total XP (level 2 = 100, level 3 = 300, level 4 = 600, …).
- Ranks by level: F 1, E 3, D 5, C 7, B 10, A 15, S 20.
- Reputation = the receipt's reputation reward + (rating − 3), plus 3 for each quest you posted that was completed.

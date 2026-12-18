# Persistence boundary

Use the logical maps in [standard.json](../fixtures/standard.json), [claim plan](../shared/claim-plan.json) and [integration notes](DEVELOPER_2_HANDOFF.md). Developer 2 owns physical keys and the transaction adapter. SQLite stores private memberships and registered counter IDs, names and parent hubs per organisation. Shift ledgers and invitations are ephemeral. Rebuild each counter against the new hub window on reset, with zero stock. See [AWS transaction requirements](SHIFT_UPDATE.md). No cloud schema has been applied.

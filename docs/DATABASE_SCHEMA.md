# Persistence boundary

Use the logical maps in [standard.json](../fixtures/standard.json), [claim plan](../shared/claim-plan.json) and [integration notes](DEVELOPER_2_HANDOFF.md). Developer 2 owns physical keys and the transaction adapter. SQLite stores private memberships and registered counter IDs, names and parent hubs per organisation. Shift ledgers and invitations are ephemeral. Rebuild each counter against the new hub window on reset, with zero stock. See [AWS transaction requirements](SHIFT_UPDATE.md). No cloud schema has been applied.

v1.2 · The local points table stores both kinds by organisation and scoped ID. A mapped row uses a null parent hub and a joined mapped record with zone, lat and lng. Write both in one SQLite transaction. Restore by numeric ID order. Frozen stock carries optional counted, expected, recount and recountVersion. Approval clears them and increments J or L for gains or losses. [Cloud requirements](MAPPED_SITES.md).

[Ember f665583](BRAND.md) · The display name has no effect on table names, tenant keys or stored balances. Contact drafts stay local.

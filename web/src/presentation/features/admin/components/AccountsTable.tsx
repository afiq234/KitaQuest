import { Badge, Table, Text } from "@radix-ui/themes";
import type { Account } from "@/domain";
import { to } from "../../../routes";
import { formatDate } from "../../../shared/lib/format";
import { RouterLink } from "../../../shared/ui";

/** Presentation only: registered accounts. */
export function AccountsTable({ accounts }: { accounts: Account[] }) {
  if (accounts.length === 0) return <Text color="gray">No accounts yet.</Text>;
  return (
    <Table.Root variant="surface">
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell>Username</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Display name</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Role</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Joined</Table.ColumnHeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {accounts.map((a) => (
          <Table.Row key={a.id}>
            <Table.RowHeaderCell>
              <RouterLink to={to.profile(a.personId)}>@{a.username}</RouterLink>
            </Table.RowHeaderCell>
            <Table.Cell>{a.displayName}</Table.Cell>
            <Table.Cell>
              <Badge color={a.role === "admin" ? "red" : "gray"}>{a.role}</Badge>
            </Table.Cell>
            <Table.Cell>{formatDate(a.createdAt)}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

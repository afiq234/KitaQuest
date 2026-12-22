import { Box, Button, Container, DropdownMenu, Flex, Select, Separator, Text, TextField } from "@radix-ui/themes";
import { CaretDownIcon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { Link } from "react-router";
import { to } from "../../../routes";
import { RouterLink } from "../../ui/RouterLink";
import type { SiteHeaderProps } from "./SiteHeader.control";

/** P — header markup only: top utility bar, logo + search bar, category strip. */
export function SiteHeaderPresentation({ account, admin, categories, search, signOut, signingOut, currentPath }: SiteHeaderProps) {
  return (
    <Box asChild className="site-header">
      <header>
        {/* utility bar */}
        <Container size="4" px="4">
          <Flex justify="between" align="center" py="2" gap="3" className="utility-bar">
            <Flex gap="3" align="center">
              {account ? (
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger>
                    <Button variant="ghost" size="1" color="gray" highContrast>
                      Hi <Text weight="bold">{account.displayName}</Text>! <CaretDownIcon />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content size="2">
                    <DropdownMenu.Label>@{account.username}</DropdownMenu.Label>
                    <DropdownMenu.Item asChild>
                      <Link to={to.account()}>My KitaQuest</Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link to={to.profile(account.personId)}>My public profile</Link>
                    </DropdownMenu.Item>
                    {admin && (
                      <DropdownMenu.Item asChild>
                        <Link to={to.admin()}>Admin · Moderation</Link>
                      </DropdownMenu.Item>
                    )}
                    <DropdownMenu.Separator />
                    <DropdownMenu.Item color="red" disabled={signingOut} onSelect={signOut}>
                      Sign out
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              ) : (
                <Text size="1">
                  Hi! <RouterLink to={to.login(currentPath)}>Sign in</RouterLink> or <RouterLink to={to.register(currentPath)}>register</RouterLink>
                </Text>
              )}
              <Separator orientation="vertical" className="hide-mobile" />
              <RouterLink to={to.search({ sort: "rewards", status: "open" })} size="1" color="gray" highContrast className="hide-mobile">
                Top rewards
              </RouterLink>
              <RouterLink to={to.search({ sort: "new" })} size="1" color="gray" highContrast className="hide-mobile">
                New today
              </RouterLink>
            </Flex>
            <Flex gap="4" align="center">
              <RouterLink to={to.post()} size="1" color="gray" highContrast>
                Post a quest
              </RouterLink>
              {account && (
                <RouterLink to={to.account()} size="1" color="gray" highContrast>
                  My KitaQuest
                </RouterLink>
              )}
              {admin && (
                <RouterLink to={to.admin()} size="1" weight="bold">
                  Admin
                </RouterLink>
              )}
            </Flex>
          </Flex>
        </Container>
        <Separator size="4" />

        {/* logo + search */}
        <Container size="4" px="4">
          <Flex align="center" gap="4" py="4" className="main-bar">
            <Link to={to.home()} className="logo" aria-label="KitaQuest home">
              <span className="logo-mark">★</span>
              <span className="logo-text">KitaQuest</span>
            </Link>
            <form onSubmit={search.submit} className="search-form" role="search">
              <Flex className="search-bar" align="center">
                <TextField.Root
                  size="3"
                  className="search-input"
                  placeholder="Search for quests"
                  value={search.text}
                  onChange={(e) => search.setText(e.target.value)}
                  aria-label="Search for quests"
                >
                  <TextField.Slot>
                    <MagnifyingGlassIcon height="18" width="18" />
                  </TextField.Slot>
                </TextField.Root>
                <Select.Root size="3" value={search.category} onValueChange={search.setCategory}>
                  <Select.Trigger variant="ghost" className="search-category hide-mobile" aria-label="Category" />
                  <Select.Content position="popper">
                    <Select.Item value="all">All categories</Select.Item>
                    {categories.map((c) => (
                      <Select.Item key={c.slug} value={c.slug}>
                        {c.emoji} {c.name}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </Flex>
              <Button size="3" type="submit" radius="full" className="search-button">
                Search
              </Button>
            </form>
          </Flex>
        </Container>

        {/* category strip */}
        <Container size="4" px="4">
          <nav aria-label="Categories">
            <Flex gap="5" pb="3" className="category-strip">
              <RouterLink to={to.home()} size="2" color="gray" highContrast>
                Home
              </RouterLink>
              {categories.map((c) => (
                <RouterLink key={c.slug} to={to.category(c.slug)} size="2" color="gray" highContrast>
                  {c.name}
                </RouterLink>
              ))}
              <RouterLink to={to.search()} size="2" color="gray" highContrast>
                All quests
              </RouterLink>
            </Flex>
          </nav>
        </Container>
        <Separator size="4" />
      </header>
    </Box>
  );
}

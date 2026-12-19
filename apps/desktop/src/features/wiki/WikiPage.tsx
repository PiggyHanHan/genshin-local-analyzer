// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { useId, useState } from "react"
import { Segmented } from "@/components/Segmented"
import { TabFrame } from "@/components/TabFrame"
import { text } from "@/i18n"
import { navigate, type Route, useRoute } from "@/lib/route"
import { ArtifactSetWikiDetail } from "./artifacts/ArtifactSetWikiDetail"
import { ArtifactSetWikiList } from "./artifacts/ArtifactSetWikiList"
import { CharacterWikiDetail } from "./characters/CharacterWikiDetail"
import { CharacterWikiList } from "./characters/CharacterWikiList"
import { isWikiSection, WIKI_SECTIONS, type WikiSection } from "./section"
import { WeaponWikiDetail } from "./weapons/WeaponWikiDetail"
import { WeaponWikiList } from "./weapons/WeaponWikiList"

type Location = { section: WikiSection; key?: string }

/** The section and entry a wiki route names; the character list when it names no section. */
function locationOf(route: Route): Location {
  if (route.page !== "wiki" || !isWikiSection(route.param)) return { section: "characters" }
  return { section: route.param, key: route.sub }
}

/**
 * The game data pages: characters, weapons and artifact sets at #/wiki, with
 * sections at #/wiki/<section> and entries at #/wiki/<section>/<key>. None of
 * it reads an account or a snapshot. The page stays mounted while others are
 * shown, so it keeps its last section and entry rather than reading the route
 * of whatever page is in front; each list stays mounted while its detail is
 * open, so its search and filters survive coming back.
 */
export function WikiPage() {
  const t = text.wiki
  const route = useRoute()
  const [location, setLocation] = useState<Location>(() => locationOf(route))
  if (route.page === "wiki") {
    const next = locationOf(route)
    if (next.section !== location.section || next.key !== location.key) setLocation(next)
  }
  const tabs = useId()
  return (
    <div className="flex flex-col gap-4 p-6">
      <div className="flex flex-col">
        <h1 className="font-semibold text-[20px] leading-[1.3]">{t.title}</h1>
        <span className="text-[12px] text-muted">{t.subtitle}</span>
      </div>
      <Segmented
        mode="tab"
        idBase={tabs}
        label={t.tabsLabel}
        value={location.section}
        options={WIKI_SECTIONS.map(section => ({ value: section, label: t.tabs[section] }))}
        onPick={section => navigate("wiki", section)}
        className="self-start"
      />
      <TabFrame
        value={location.section}
        order={WIKI_SECTIONS}
        idBase={tabs}
        panelClassName="flex flex-col gap-4"
        render={section => (
          <SectionContent
            section={section}
            selectedKey={section === location.section ? location.key : undefined}
          />
        )}
      />
      <p className="text-[12px] text-muted">{t.source}</p>
    </div>
  )
}

function SectionContent({ section, selectedKey }: { section: WikiSection; selectedKey?: string }) {
  const list =
    section === "characters" ? (
      <CharacterWikiList />
    ) : section === "weapons" ? (
      <WeaponWikiList />
    ) : (
      <ArtifactSetWikiList />
    )
  const detail =
    selectedKey === undefined ? undefined : section === "characters" ? (
      <CharacterWikiDetail key={selectedKey} characterKey={selectedKey} />
    ) : section === "weapons" ? (
      <WeaponWikiDetail key={selectedKey} weaponKey={selectedKey} />
    ) : (
      <ArtifactSetWikiDetail key={selectedKey} setKey={selectedKey} />
    )
  return (
    <>
      <div hidden={detail !== undefined}>{list}</div>
      {detail}
    </>
  )
}

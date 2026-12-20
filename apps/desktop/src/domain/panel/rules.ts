// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea
//
// Per-character artifact scoring rules ported from miao-plugin (MIT, Copyright
// (c) Yoimiya), yoimiya-kokomi/miao-plugin at commit
// e7fa3fef6d102775e63d7824dfdaf0fef70ebe91:
// resources/meta-gs/character/<name>/artis.js, with its helper types in place
// of miao's runtime. Converted once from those sources; do not edit by hand.

import { DEFAULT_WEIGHTS, USEFUL_ATTR, type Weights } from "./weights"

/** The panel values a rule reads, in miao's units: HP, ATK, DEF, mastery, and percent points. */
export type RuleAttr = {
  hp: number
  atk: number
  def: number
  mastery: number
  cpct: number
  cdmg: number
  recharge: number
}

export type RuleWeapon = {
  /** The weapon's Chinese name, which the rules test. */
  name: string
  /** Refinement rank, 1 to 5. */
  affix: number
  /** The substat's miao key, or undefined for a weapon without one. */
  bonusKey?: string
}

export type RuleArtis = {
  /** Whether the artifacts include the set abbreviations, or have any of `pos`'s main stats. */
  is: (check: string, pos?: number | string) => boolean
}

export type RuleConfig = { title: string; attrWeight: Partial<Weights> }

export type RuleInput = {
  attr: RuleAttr
  elem: string
  cons: number
  weapon: RuleWeapon
  artis: RuleArtis
  rule: (title: string, attrWeight?: Partial<Weights>) => RuleConfig
  def: (attrWeight?: Partial<Weights>, title?: string[]) => RuleConfig
}

export type Rule = (input: RuleInput) => RuleConfig

const weights = (name: string): Weights => ({ ...(USEFUL_ATTR[name] ?? DEFAULT_WEIGHTS) })

/** Custom rules by miao's Chinese character name; the Travelers share one, branching on elem. */
export const RULES: Record<string, Rule> = {
  七七: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("七七") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.phy = 95
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("七七"))
  },
  丽莎: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("丽莎") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 30
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("丽莎"))
  },
  久岐忍: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("久岐忍") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("久岐忍"))
  },
  云堇: ({ attr, artis, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("云堇") }
    if (artis.is("cpct,cdmg,def", 5) && attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.def = 100
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("云堇"))
  },
  五郎: ({ attr, cons, artis, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("五郎") }
    if (cons >= 4 && artis.is("heal", 5)) {
      title.push("治疗")
      particularAttr.heal = 100
    }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.def = 100
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 55
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("五郎"))
  },
  伊安珊: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("伊安珊") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("伊安珊"))
  },
  伊法: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("伊法") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("直伤")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("伊法"))
  },
  八重神子: ({ artis, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("八重神子") }
    if (artis.is("影中沉凝的幻灭4")) {
      title.push("星超导")
      particularAttr.atk = 100
      particularAttr.mastery = 100
      particularAttr.dmg = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("八重神子"))
  },
  兹白: ({ def, weapon }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("兹白") }
    if (weapon.name === "息燧之笛") {
      title.push("息燧")
      particularAttr.def = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("兹白"))
  },
  凯亚: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("凯亚") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 30
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("凯亚"))
  },
  刻晴: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("刻晴") }
    if (attr.mastery >= 80) {
      title.push("精通")
      particularAttr.mastery = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("刻晴"))
  },
  北斗: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("北斗") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.hp = 0
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 45
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("北斗"))
  },
  可莉: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("可莉") }
    if (attr.mastery < 50) {
      title.push("纯火")
      particularAttr.atk = 85
      particularAttr.mastery = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("可莉"))
  },
  哥伦比娅: ({ cons, def, weapon }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("哥伦比娅") }
    let recharge = particularAttr.recharge
    if (weapon.name === "帷间夜曲") {
      title.push("专武")
      recharge -= 15
    }
    if (cons >= 4) {
      title.push("高命")
      recharge -= 15
    }
    if (title.length > 0) {
      particularAttr.recharge = recharge
      return def(particularAttr, title)
    }
    return def(weights("哥伦比娅"))
  },
  坎蒂丝: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("坎蒂丝") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("坎蒂丝"))
  },
  基尼奇: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("基尼奇") }
    if (cons >= 1) {
      title.push("高命")
      particularAttr.atk = 100
      if (cons >= 4) {
        particularAttr.recharge = 35
      }
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("基尼奇"))
  },
  塔利雅: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("塔利雅") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("塔利雅"))
  },
  夏沃蕾: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("夏沃蕾") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("夏沃蕾"))
  },
  夏洛蒂: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("夏洛蒂") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 85
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("夏洛蒂"))
  },
  多莉: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("多莉") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("多莉"))
  },
  夜兰: ({ artis, cons, attr, weapon, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("夜兰") }
    if (cons >= 1 && !artis.is("绝缘4")) {
      title.push("高命")
      particularAttr.recharge = 55
    }
    if (attr.mastery > 80) {
      title.push("精通")
      particularAttr.mastery = 75
    }
    if (weapon.name === "若水") {
      title.push("若水")
      particularAttr.hp = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("夜兰"))
  },
  奥黛塔: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("奥黛塔") }
    if (cons >= 4) {
      title.push("高命")
      particularAttr.recharge = 50
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("奥黛塔"))
  },
  妮露: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("妮露") }
    if (cons === 6) {
      title.push("满命")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("妮露"))
  },
  娜维娅: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("娜维娅") }
    let recharge = particularAttr.recharge
    if (cons >= 1) {
      title.push("高命")
      recharge -= 10
      if (cons === 6) {
        particularAttr.atk = 100
      }
    }
    if (title.length > 0) {
      particularAttr.recharge = recharge
      return def(particularAttr, title)
    }
    return def(weights("娜维娅"))
  },
  宵宫: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("宵宫") }
    if (attr.mastery < 50) {
      title.push("纯火")
      particularAttr.atk = 85
      particularAttr.mastery = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("宵宫"))
  },
  布伦妮: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("布伦妮") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("布伦妮"))
  },
  希格雯: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("希格雯") }
    if (cons === 6) {
      title.push("满命")
      particularAttr.dmg = 100
      particularAttr.recharge = 100
      particularAttr.heal = 90
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("希格雯"))
  },
  希诺宁: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("希诺宁") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("战斗")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 55
      particularAttr.heal = 70
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("希诺宁"))
  },
  托马: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("托马") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("托马"))
  },
  旅行者: ({ elem, rule }: RuleInput) => {
    switch (elem) {
      case "anemo":
        return rule("风主", {
          hp: 0,
          atk: 75,
          def: 0,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          phy: 0,
          recharge: 55,
          heal: 0,
        })
      case "geo":
        return rule("岩主", {
          hp: 0,
          atk: 75,
          def: 0,
          cpct: 100,
          cdmg: 100,
          mastery: 0,
          dmg: 100,
          phy: 0,
          recharge: 55,
          heal: 0,
        })
      case "electro":
        return rule("雷主", {
          hp: 0,
          atk: 75,
          def: 0,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          phy: 0,
          recharge: 75,
          heal: 0,
        })
      case "dendro":
        return rule("草主", {
          hp: 0,
          atk: 75,
          def: 0,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          phy: 0,
          recharge: 55,
          heal: 0,
        })
      case "hydro":
        return rule("水主", {
          hp: 75,
          atk: 75,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          recharge: 55,
        })
      case "pyro":
        return rule("火主", {
          hp: 0,
          atk: 75,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          recharge: 55,
        })
      case "cryo":
        return rule("冰主", {
          hp: 0,
          atk: 75,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 0,
          recharge: 55,
        })
      default:
        return rule("旅行者", {
          hp: 0,
          atk: 75,
          cpct: 100,
          cdmg: 100,
          mastery: 75,
          dmg: 100,
          recharge: 55,
        })
    }
  },
  早柚: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("早柚") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 55
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("早柚"))
  },
  杜林: ({ artis, cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("杜林") }
    if (cons > 0 && artis.is("atk", 4)) {
      title.push("辅助")
      particularAttr.atk = 100
      particularAttr.mastery = 30
      particularAttr.dmg = 80
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("杜林"))
  },
  枫原万叶: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("枫原万叶") }
    if (cons === 6) {
      title.push("满命")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 55
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("枫原万叶"))
  },
  柯莱: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("柯莱") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("柯莱"))
  },
  桑多涅: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("桑多涅") }
    if (cons >= 2) {
      title.push("高命")
      particularAttr.atk = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("桑多涅"))
  },
  梦见月瑞希: ({ artis, attr, cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("梦见月瑞希") }
    if (attr.cpct * 2 + attr.cdmg >= 200 || artis.is("血红之证4")) {
      title.push("星扩散")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.recharge = 50
    }
    if (cons >= 4) {
      title.push("高命")
      particularAttr.recharge = 30
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("梦见月瑞希"))
  },
  爱可菲: ({ attr, cons, def, weapon }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("爱可菲") }
    if (
      (weapon.bonusKey !== "recharge" && attr.recharge >= 200) ||
      (weapon.bonusKey === "recharge" && attr.recharge >= 220)
    ) {
      title.push("纯辅")
      particularAttr.atk = 75
      particularAttr.cpct = 0
      particularAttr.cdmg = 0
      particularAttr.dmg = 0
      particularAttr.recharge = 100
      if (cons > 1) {
        title.push("高命")
        particularAttr.atk = 100
      }
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("爱可菲"))
  },
  爱诺: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("爱诺") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 40
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("爱诺"))
  },
  玛拉妮: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("玛拉妮") }
    if (cons >= 4) {
      title.push("高命")
      particularAttr.recharge = 30
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("玛拉妮"))
  },
  玛薇卡: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("玛薇卡") }
    if (attr.mastery < 50) {
      title.push("纯火/超载")
      particularAttr.atk = 85
      particularAttr.mastery = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("玛薇卡"))
  },
  珊瑚宫心海: ({ artis, attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("珊瑚宫心海") }
    if (attr.mastery < 50) {
      title.push("治疗/纯水输出")
      particularAttr.mastery = 0
    }
    if (artis.is("mastery", 3) || artis.is("mastery", 4) || artis.is("mastery", 5)) {
      title.push("(月)绽放")
      particularAttr.mastery = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("珊瑚宫心海"))
  },
  班尼特: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("班尼特") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 100
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("班尼特"))
  },
  琳妮特: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("琳妮特") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("琳妮特"))
  },
  琴: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("琴") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("琴"))
  },
  瑶瑶: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("瑶瑶") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("瑶瑶"))
  },
  瓦雷莎: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("瓦雷莎") }
    if (cons === 6) {
      title.push("满命")
      particularAttr.recharge = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("瓦雷莎"))
  },
  甘雨: ({ artis, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("甘雨") }
    if (artis.is("冰套4")) {
      title.push("永冻")
      particularAttr.mastery = 0
      particularAttr.recharge = 55
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("甘雨"))
  },
  申鹤: ({ attr, cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("申鹤") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (cons > 0) {
      title.push("高命")
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("申鹤"))
  },
  白术: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("白术") }
    if (cons === 6) {
      title.push("满命")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 35
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("白术"))
  },
  砂糖: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("砂糖") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("砂糖"))
  },
  神里绫人: ({ attr, rule, def }: RuleInput) => {
    // 蒸发绫人，具体数值待定
    if (attr.mastery > 120) {
      return rule("绫人-精通", {
        hp: 45,
        atk: 60,
        cpct: 100,
        cdmg: 100,
        mastery: 60,
        dmg: 100,
        recharge: 30,
      })
    }
    return def({ hp: 50, atk: 75, cpct: 100, cdmg: 100, dmg: 100, recharge: 30 })
  },
  神里绫华: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("神里绫华") }
    if (attr.mastery > 120) {
      title.push("精通")
      particularAttr.mastery = 75
      return def(particularAttr, title)
    }
    return def(weights("神里绫华"))
  },
  米卡: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("米卡") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.phy = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 55
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("米卡"))
  },
  米提亚: ({ cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("米提亚") }
    if (cons >= 1) {
      title.push("高命")
      particularAttr.recharge = 40
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("米提亚"))
  },
  绮良良: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("绮良良") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("战斗")
      particularAttr.hp = 50
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 30
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("绮良良"))
  },
  罗莎莉亚: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("罗莎莉亚") }
    if (attr.cpct * 2 + attr.cdmg >= 255) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.phy = 80
      particularAttr.recharge = 30
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("罗莎莉亚"))
  },
  芙宁娜: ({ attr, cons, weapon, def }: RuleInput) => {
    let title = []
    const particularAttr = { ...weights("芙宁娜") }
    if (cons >= 4) {
      title.push("高命")
      particularAttr.recharge = 75
      if (cons === 6) {
        particularAttr.mastery = 45
      }
    }
    if (weapon.name === "西风剑" && attr.recharge >= 250) {
      title = []
      title.push("西风纯辅")
      particularAttr.hp = 0
      particularAttr.mastery = 0
      particularAttr.cpct = 100
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (weapon.name === "苍古自由之誓" && attr.recharge >= 220) {
      title = []
      title.push("苍古纯辅")
      particularAttr.hp = 0
      particularAttr.mastery = 0
      particularAttr.cpct = 0
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (weapon.name === "圣显之钥" && attr.recharge >= 220) {
      title = []
      title.push("板砖纯辅")
      particularAttr.hp = 100
      particularAttr.mastery = 0
      particularAttr.cpct = 0
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (weapon.name === "岩峰巡歌" && attr.recharge >= 220) {
      title = []
      title.push("岩峰纯辅")
      particularAttr.hp = 0
      particularAttr.def = 100
      particularAttr.mastery = 0
      particularAttr.cpct = 0
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("芙宁娜"))
  },
  芭芭拉: ({ attr, rule, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("芭芭拉") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("暴力")
      particularAttr.hp = 50
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
      particularAttr.recharge = 30
      particularAttr.heal = 50
    }
    if (title.length > 0) {
      return rule(`芭芭拉-${title.join("")}`, particularAttr)
    }
    return def(weights("芭芭拉"))
  },
  茜特菈莉: ({ attr, cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("茜特菈莉") }
    if (cons >= 4) {
      title.push("高命")
      particularAttr.recharge = 75
    }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("战斗")
      particularAttr.atk = 80
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("茜特菈莉"))
  },
  莫娜: ({ weapon, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("莫娜") }
    if (weapon.name === "西风秘典") {
      title.push("西风")
      particularAttr.atk = 0
      particularAttr.mastery = 0
      particularAttr.cpct = 100
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (weapon.name === "讨龙英杰谭") {
      title.push("讨龙")
      particularAttr.atk = 0
      particularAttr.mastery = 0
      particularAttr.cpct = 0
      particularAttr.cdmg = 0
      particularAttr.recharge = 100
      particularAttr.dmg = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("莫娜"))
  },
  莱依拉: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("莱依拉") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 35
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("莱依拉"))
  },
  莱欧斯利: ({ artis, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("莱欧斯利") }
    if (artis.is("影中沉凝的幻灭4")) {
      title.push("星超导")
      particularAttr.atk = 100
      particularAttr.mastery = 100
      particularAttr.dmg = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("莱欧斯利"))
  },
  菈乌玛: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("菈乌玛") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("战斗")
      particularAttr.atk = 50
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("菈乌玛"))
  },
  菲林斯: ({ weapon, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("菲林斯") }
    let recharge = particularAttr.recharge
    if (weapon.name === "血染荒城") {
      title.push("专武")
      recharge -= 5
    }
    if (title.length > 0) {
      particularAttr.recharge = recharge
      return def(particularAttr, title)
    }
    return def(weights("菲林斯"))
  },
  蓝砚: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("蓝砚") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 80
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("蓝砚"))
  },
  行秋: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("行秋") }
    if (attr.mastery > 120) {
      title.push("蒸发")
      particularAttr.mastery = 75
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("行秋"))
  },
  诺艾尔: ({ attr, artis, def }: RuleInput) => {
    let title = []
    const particularAttr = { ...weights("诺艾尔") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 50
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 70
      if (!artis.is("dmg", 4) && attr.mastery > 80) {
        title = []
        title.push("月结晶")
        particularAttr.atk = 30
        particularAttr.dmg = 0
        particularAttr.mastery = 100
      }
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("诺艾尔"))
  },
  赛诺: ({ artis, weapon, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("赛诺") }
    if (artis.is("影中沉凝的幻灭4")) {
      title.push("星超导")
      particularAttr.mastery = 100
      particularAttr.dmg = 0
      particularAttr.recharge = 40
      if (weapon.name === "赤沙之杖") {
        title.push("专武")
        particularAttr.atk = 50
      }
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("赛诺"))
  },
  迪奥娜: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("迪奥娜") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.mastery = 85
      particularAttr.recharge = 90
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("迪奥娜"))
  },
  迪希雅: ({ attr, artis, rule, def }: RuleInput) => {
    if (artis.is("hp", "3,4,5") && attr.hp > 40000 && attr.cpct * 2 + attr.cdmg < 100) {
      // 血牛迪希雅，其余词缀权重不高于41.84，确保小生命命中副词缀最高权重
      return rule("迪希雅-血牛", { hp: 100, atk: 30, cpct: 41, cdmg: 41, recharge: 30 })
    }
    return def({ hp: 75, atk: 75, cpct: 100, cdmg: 100, dmg: 100, phy: 0, recharge: 75 })
  },
  那维莱特: ({ weapon, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("那维莱特") }
    if (weapon.name === "万世流涌大典") {
      title.push("专武")
      particularAttr.recharge = 40
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("那维莱特"))
  },
  钟离: ({ attr, weapon, rule, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("钟离") }
    if (weapon.name === "西风长枪") {
      title.push("西风")
      particularAttr.cpct = 100
    }
    if (attr.cpct * 2 + attr.cdmg > 240) {
      particularAttr.hp = 80
      particularAttr.atk = 75
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.recharge = 30
      if (attr.mastery > 100) {
        title.push("月共鸣")
        particularAttr.mastery = 100
      }
      title.push("武神")
    }
    if (title.length > 0) {
      return rule(`钟离-${title.join("")}`, particularAttr)
    }
    return def(weights("钟离"))
  },
  闲云: ({ cons, def, weapon }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("闲云") }
    let recharge = particularAttr.recharge
    if (weapon.name === "鹤鸣余音") {
      recharge -= 30
    }
    if (cons > 0) {
      recharge -= 30
    }
    if (recharge !== particularAttr.recharge) {
      title.push("高配")
      particularAttr.recharge = recharge
    }
    if (cons === 6) {
      title.push("战斗")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
      particularAttr.heal = 95
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("闲云"))
  },
  阿罗夏: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("阿罗夏") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("阿罗夏"))
  },
  阿蕾奇诺: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("阿蕾奇诺") }
    if (attr.mastery < 50) {
      title.push("纯火")
      particularAttr.atk = 85
      particularAttr.mastery = 0
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("阿蕾奇诺"))
  },
  雅珂达: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("雅珂达") }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("输出")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 75
      particularAttr.dmg = 100
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("雅珂达"))
  },
  雷电将军: ({ attr, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("雷电将军") }
    if (attr.mastery > 500) {
      title.push("精通")
      particularAttr.atk = 50
      particularAttr.cpct = 50
      particularAttr.cdmg = 50
      particularAttr.mastery = 100
      particularAttr.dmg = 50
      particularAttr.recharge = 50
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("雷电将军"))
  },
  达妮卡: ({ attr, cons, def }: RuleInput) => {
    const title = []
    const particularAttr = { ...weights("达妮卡") }
    let recharge = particularAttr.recharge
    if (cons > 0) {
      recharge -= 50
    }
    if (recharge !== particularAttr.recharge) {
      title.push("高配")
      particularAttr.recharge = recharge
    }
    if (attr.cpct * 2 + attr.cdmg >= 240) {
      title.push("战斗")
      particularAttr.cpct = 100
      particularAttr.cdmg = 100
      particularAttr.mastery = 60
    }
    if (title.length > 0) {
      return def(particularAttr, title)
    }
    return def(weights("达妮卡"))
  },
}

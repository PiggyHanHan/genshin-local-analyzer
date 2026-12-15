// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

//! Item ids by name, from the game data built into the exe: files from older
//! tools and the game's own API name wish items without an id, in the
//! player's language. Names match exactly.

use std::collections::HashMap;
use std::ops::Range;
use std::sync::OnceLock;

use storage::Wish;

use super::pack::Pack;

/// The playable characters' avatar ids; the game data's others are test
/// bodies, never a wish.
const CHARACTER_IDS: Range<u32> = 10_000_000..11_000_000;

/// The item types as files in Chinese write them: "character", "weapon".
const CHARACTER_CHS: &str = "\u{89d2}\u{8272}";
const WEAPON_CHS: &str = "\u{6b66}\u{5668}";

/// Item ids by name, in English, Chinese (Simplified and Traditional),
/// Japanese or Korean. Upstream's link asks for `lang=en`, and files from
/// older tools name items in the player's language, often without an id.
pub struct ItemIds {
    characters: HashMap<String, u32>,
    weapons: HashMap<String, u32>,
}

impl ItemIds {
    /// From the game data built into the exe, read once; `None` when it
    /// cannot be read.
    pub fn built_in() -> Option<&'static Self> {
        static IDS: OnceLock<Option<ItemIds>> = OnceLock::new();
        IDS.get_or_init(|| match Pack::built_in() {
            Ok(pack) => {
                fn pairs(names: &HashMap<u32, String>) -> impl Iterator<Item = (u32, &str)> {
                    names.iter().map(|(id, name)| (*id, name.as_str()))
                }
                let names = &pack.item_names;
                Some(Self::new(
                    pack.game_data
                        .characters()
                        .chain(names.iter().flat_map(|n| pairs(&n.characters))),
                    pack.game_data
                        .weapons()
                        .chain(names.iter().flat_map(|n| pairs(&n.weapons))),
                ))
            }
            Err(err) => {
                tracing::warn!("no game data to name wish items by: {err:#}");
                None
            }
        })
        .as_ref()
    }

    /// From `(id, name)` pairs. A name with several ids keeps the lowest:
    /// the later ones are the game's trial or quest copies.
    fn new<'a>(
        characters: impl IntoIterator<Item = (u32, &'a str)>,
        weapons: impl IntoIterator<Item = (u32, &'a str)>,
    ) -> Self {
        fn by_name<'a>(pairs: impl IntoIterator<Item = (u32, &'a str)>) -> HashMap<String, u32> {
            let mut ids = HashMap::new();
            for (id, name) in pairs {
                ids.entry(name.to_owned())
                    .and_modify(|lowest: &mut u32| *lowest = (*lowest).min(id))
                    .or_insert(id);
            }
            ids
        }
        Self {
            characters: by_name(
                characters
                    .into_iter()
                    .filter(|(id, _)| CHARACTER_IDS.contains(id)),
            ),
            weapons: by_name(weapons),
        }
    }

    /// The id of the item a record names, by its `item_type`; an item type
    /// in another language takes the name only when just one kind has it.
    pub fn id(&self, item_type: &str, name: &str) -> Option<u32> {
        match item_type {
            "Character" | CHARACTER_CHS => self.characters.get(name),
            "Weapon" | WEAPON_CHS => self.weapons.get(name),
            _ => match (self.characters.get(name), self.weapons.get(name)) {
                (Some(id), None) | (None, Some(id)) => Some(id),
                _ => None,
            },
        }
        .copied()
    }

    /// Fills in the item ids `wishes` came without, where the name is known.
    pub fn fill(&self, wishes: &mut [Wish]) {
        for wish in wishes.iter_mut().filter(|wish| wish.item_id == 0) {
            if let Some(id) = self.id(&wish.item_type, &wish.name) {
                wish.item_id = id;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ids() -> ItemIds {
        ItemIds::new(
            [
                (10_000_002, "Test Hero"),
                (10_000_001, "Test Hero"),
                // A test body's name is not a wish's.
                (11_000_001, "Test Body"),
            ],
            [
                (11_506, "Test Blade"),
                (11_505, "Test Blade"),
                (12_301, "Test Hero"),
            ],
        )
    }

    #[test]
    fn a_name_gets_its_lowest_id_of_its_item_type() {
        let ids = ids();
        assert_eq!(ids.id("Character", "Test Hero"), Some(10_000_001));
        assert_eq!(ids.id("Weapon", "Test Hero"), Some(12_301));
        assert_eq!(ids.id("Weapon", "Test Blade"), Some(11_505));
        assert_eq!(ids.id(CHARACTER_CHS, "Test Hero"), Some(10_000_001));
        assert_eq!(ids.id(WEAPON_CHS, "Test Blade"), Some(11_505));
        assert_eq!(ids.id("Character", "Test Body"), None);
        assert_eq!(ids.id("Character", "test hero"), None);
        // Another language's item type: a name both kinds have is not taken.
        assert_eq!(ids.id("\u{c7a5}\u{be44}", "Test Blade"), Some(11_505));
        assert_eq!(ids.id("\u{c7a5}\u{be44}", "Test Hero"), None);
        assert_eq!(ids.id("\u{c7a5}\u{be44}", "Newer Blade"), None);
    }

    #[test]
    fn only_wishes_without_an_item_id_are_filled_in() {
        let wish = |item_id, name: &str| Wish {
            id: 1,
            gacha_type: 301,
            item_id,
            name: name.to_owned(),
            item_type: "Weapon".to_owned(),
            time: 0,
        };
        let mut wishes = [
            wish(0, "Test Blade"),
            wish(11_999, "Test Blade"),
            wish(0, "Newer Blade"),
        ];
        ids().fill(&mut wishes);
        let filled: Vec<u32> = wishes.iter().map(|w| w.item_id).collect();
        assert_eq!(filled, [11_505, 11_999, 0]);
    }
}

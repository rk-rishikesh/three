#![cfg(test)]
use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger as _},
    token::{StellarAssetClient, TokenClient},
};

const ID: u32 = 1;
const CULPRIT: u32 = 3;
const NOW: u64 = 1_000;
const CLOSES: u64 = 2_000;
const PRIZE: i128 = 50;
const WINNERS: u32 = 2;

struct Town {
    env: Env,
    host: Address,
    money: Address,
    contract: Address,
}

impl Town {
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        env.ledger().set_timestamp(NOW);
        let host = Address::generate(&env);
        let money = env.register_stellar_asset_contract_v2(Address::generate(&env)).address();
        StellarAssetClient::new(&env, &money).mint(&host, &1_000);
        let contract = env.register(WeeklyCase, (host.clone(), money.clone()));
        Town { env, host, money, contract }
    }

    /// With one case open.
    fn open() -> Self {
        let town = Self::new();
        town.client().open(&ID, &town.seal(CULPRIT, None), &CLOSES, &PRIZE, &WINNERS);
        town
    }

    fn client(&self) -> WeeklyCaseClient<'_> {
        WeeklyCaseClient::new(&self.env, &self.contract)
    }

    fn salt(&self) -> BytesN<32> {
        BytesN::from_array(&self.env, &[7; 32])
    }

    fn seal(&self, suspect: u32, player: Option<&Address>) -> BytesN<32> {
        WeeklyCase::hash(&self.env, &self.salt(), ID, suspect, player)
    }

    fn balance(&self, of: &Address) -> i128 {
        TokenClient::new(&self.env, &self.money).balance(of)
    }

    fn player(&self, suspect: u32) -> Address {
        let player = Address::generate(&self.env);
        self.client().guess(&player, &ID, &self.seal(suspect, Some(&player)));
        player
    }

    fn close(&self) {
        self.env.ledger().set_timestamp(CLOSES);
    }

    fn reveal(&self) {
        self.close();
        self.client().reveal(&ID, &CULPRIT, &self.salt());
    }
}

/// Asserts that a `try_` call was refused by the contract with this error.
macro_rules! refused {
    ($call:expr, $error:expr) => {
        assert_eq!($call.err().expect("should be refused").unwrap(), $error.into())
    };
}

#[test]
fn a_case_from_seal_to_payment() {
    let town = Town::open();
    assert_eq!(town.balance(&town.contract), 100);
    let player = town.player(CULPRIT);
    town.reveal();
    town.client().claim(&player, &ID, &town.salt());
    assert_eq!(town.balance(&player), PRIZE);
    assert_eq!(town.balance(&town.contract), 50);
    assert_eq!(town.client().case_of(&ID).left, 1);
    assert_eq!(town.client().case_of(&ID).culprit, Some(CULPRIT));
    assert!(town.client().is_paid(&ID, &player));
}

#[test]
fn a_changed_name_is_refused() {
    let town = Town::open();
    town.close();
    refused!(town.client().try_reveal(&ID, &0, &town.salt()), Error::WrongSeal);
}

#[test]
fn a_changed_secret_is_refused() {
    let town = Town::open();
    town.close();
    let other = BytesN::from_array(&town.env, &[8; 32]);
    refused!(town.client().try_reveal(&ID, &CULPRIT, &other), Error::WrongSeal);
}

#[test]
fn a_late_guess_is_refused() {
    let town = Town::open();
    town.close();
    let player = Address::generate(&town.env);
    let sealed = town.seal(CULPRIT, Some(&player));
    refused!(town.client().try_guess(&player, &ID, &sealed), Error::Closed);
}

#[test]
fn a_second_guess_is_refused() {
    let town = Town::open();
    let player = town.player(0);
    let sealed = town.seal(CULPRIT, Some(&player));
    refused!(town.client().try_guess(&player, &ID, &sealed), Error::AlreadyDone);
}

#[test]
fn an_early_reveal_is_refused() {
    let town = Town::open();
    town.env.ledger().set_timestamp(CLOSES - 1);
    refused!(town.client().try_reveal(&ID, &CULPRIT, &town.salt()), Error::TooEarly);
}

#[test]
fn a_second_reveal_is_refused() {
    let town = Town::open();
    town.reveal();
    refused!(town.client().try_reveal(&ID, &CULPRIT, &town.salt()), Error::AlreadyDone);
}

#[test]
fn a_copied_guess_cannot_be_claimed() {
    let town = Town::open();
    let player = town.player(CULPRIT);
    let thief = Address::generate(&town.env);
    town.client().guess(&thief, &ID, &town.client().guess_of(&ID, &player).unwrap());
    town.reveal();
    refused!(town.client().try_claim(&thief, &ID, &town.salt()), Error::WrongGuess);
}

#[test]
fn a_wrong_guess_is_not_paid() {
    let town = Town::open();
    let player = town.player(0);
    town.reveal();
    refused!(town.client().try_claim(&player, &ID, &town.salt()), Error::WrongGuess);
}

#[test]
fn someone_who_never_guessed_is_not_paid() {
    let town = Town::open();
    town.reveal();
    let stranger = Address::generate(&town.env);
    refused!(town.client().try_claim(&stranger, &ID, &town.salt()), Error::WrongGuess);
}

#[test]
fn a_claim_before_the_reveal_is_refused() {
    let town = Town::open();
    let player = town.player(CULPRIT);
    refused!(town.client().try_claim(&player, &ID, &town.salt()), Error::NotRevealed);
}

#[test]
fn nobody_is_paid_twice() {
    let town = Town::open();
    let player = town.player(CULPRIT);
    town.reveal();
    town.client().claim(&player, &ID, &town.salt());
    refused!(town.client().try_claim(&player, &ID, &town.salt()), Error::AlreadyDone);
    assert_eq!(town.balance(&player), PRIZE);
}

#[test]
fn prizes_run_out() {
    let town = Town::open();
    let players = [town.player(CULPRIT), town.player(CULPRIT), town.player(CULPRIT)];
    town.reveal();
    town.client().claim(&players[0], &ID, &town.salt());
    town.client().claim(&players[1], &ID, &town.salt());
    refused!(town.client().try_claim(&players[2], &ID, &town.salt()), Error::NoPrizesLeft);
    assert_eq!(town.balance(&town.contract), 0);
}

#[test]
fn a_case_cannot_be_replaced() {
    let town = Town::open();
    let other = town.seal(0, None);
    refused!(town.client().try_open(&ID, &other, &CLOSES, &PRIZE, &WINNERS), Error::Exists);
}

#[test]
fn a_case_needs_a_prize_a_winner_and_time() {
    let town = Town::new();
    let seal = town.seal(CULPRIT, None);
    refused!(town.client().try_open(&ID, &seal, &CLOSES, &0, &WINNERS), Error::BadInput);
    refused!(town.client().try_open(&ID, &seal, &CLOSES, &PRIZE, &0), Error::BadInput);
    refused!(town.client().try_open(&ID, &seal, &NOW, &PRIZE, &WINNERS), Error::BadInput);
    refused!(town.client().try_open(&ID, &seal, &CLOSES, &i128::MAX, &WINNERS), Error::BadInput);
}

#[test]
fn an_unknown_case_is_refused() {
    let town = Town::new();
    refused!(town.client().try_case_of(&ID), Error::NoCase);
}

#[test]
fn unclaimed_prizes_go_back_only_after_a_reveal_and_the_claim_window() {
    let town = Town::open();
    let player = town.player(CULPRIT);
    town.env.ledger().set_timestamp(CLOSES + CLAIM_WINDOW);
    refused!(town.client().try_refund(&ID), Error::NotRevealed);

    town.reveal();
    town.client().claim(&player, &ID, &town.salt());
    refused!(town.client().try_refund(&ID), Error::TooEarly);

    town.env.ledger().set_timestamp(CLOSES + CLAIM_WINDOW);
    town.client().refund(&ID);
    assert_eq!(town.balance(&town.host), 950);
    refused!(town.client().try_refund(&ID), Error::NoPrizesLeft);
}

#[test]
fn only_the_host_opens_and_only_the_player_guesses_and_claims() {
    let town = Town::open();
    let player = town.player(CULPRIT);
    town.reveal();
    // From here on, nobody has signed anything.
    town.env.set_auths(&[]);
    let seal = town.seal(CULPRIT, None);
    assert!(town.client().try_open(&2, &seal, &(CLOSES + 1), &PRIZE, &WINNERS).is_err());
    assert!(town.client().try_guess(&player, &ID, &seal).is_err());
    assert!(town.client().try_claim(&player, &ID, &town.salt()).is_err());
    assert_eq!(town.balance(&player), 0);
}

/// The same numbers are checked in `tests/seal.test.ts`, so the app and the contract cannot drift apart.
#[test]
fn the_seal_matches_the_app() {
    extern crate std;
    use std::{format, string::String};
    let town = Town::new();
    let hex = |hash: BytesN<32>| hash.to_array().iter().map(|b| format!("{b:02x}")).collect::<String>();
    let player = Address::from_str(&town.env, "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7");
    assert_eq!(hex(town.seal(CULPRIT, None)), "a14411799cc10d1b95e1ff0430e99634164c2d17c208e7884311dcadbbe5352b");
    assert_eq!(hex(town.seal(CULPRIT, Some(&player))), "b97fd0f56b91972bb711dfbc52951b855e74e810a77ae15f857202ba129888e7");
}

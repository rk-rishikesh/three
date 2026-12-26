//! The Weekly Case: a mystery whose answer is sealed before anyone guesses.
//!
//! 1. `open`   the host stores the hash of the answer and locks the whole prize fund.
//! 2. `guess`  a player stores the hash of their guess. It covers their address, so a copy is useless.
//! 3. `reveal` after closing time, the answer is accepted only if it fits the seal.
//! 4. `claim`  a player opens their guess, and a correct one is paid until the prizes run out.
//!
//! Not audited. Testnet only.
#![no_std]
use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    xdr::ToXdr, Address, Bytes, BytesN, Env,
};

/// How long winners have, after closing time, before the host can take back unclaimed prizes.
pub const CLAIM_WINDOW: u64 = 7 * 24 * 60 * 60;

/// Entries are kept for about 30 days of 5-second ledgers, well past the claim window.
const KEEP: u32 = 30 * 24 * 60 * 12;
const RENEW_BELOW: u32 = KEEP / 2;

#[contracttype]
pub enum Key {
    Host,
    Token,
    Case(u32),
    Guess(u32, Address),
    Paid(u32, Address),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Case {
    pub seal: BytesN<32>,
    pub closes: u64,
    pub prize: i128,
    pub left: u32,
    pub culprit: Option<u32>,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    Exists = 1,
    NoCase = 2,
    Closed = 3,
    TooEarly = 4,
    WrongSeal = 5,
    NotRevealed = 6,
    WrongGuess = 7,
    AlreadyDone = 8,
    NoPrizesLeft = 9,
    BadInput = 10,
}

#[contractevent]
pub struct Opened {
    #[topic]
    pub id: u32,
    pub seal: BytesN<32>,
    pub closes: u64,
}

#[contractevent]
pub struct Guessed {
    #[topic]
    pub id: u32,
    pub player: Address,
}

#[contractevent]
pub struct Revealed {
    #[topic]
    pub id: u32,
    pub culprit: u32,
}

#[contractevent]
pub struct Claimed {
    #[topic]
    pub id: u32,
    pub player: Address,
    pub prize: i128,
}

#[contract]
pub struct WeeklyCase;

#[contractimpl]
impl WeeklyCase {
    pub fn __constructor(env: Env, host: Address, token: Address) {
        env.storage().instance().set(&Key::Host, &host);
        env.storage().instance().set(&Key::Token, &token);
    }

    /// Locks the answer and the whole prize fund.
    pub fn open(env: Env, id: u32, seal: BytesN<32>, closes: u64, prize: i128, winners: u32) {
        let host = Self::host(&env);
        host.require_auth();
        if env.storage().persistent().has(&Key::Case(id)) {
            panic_with_error!(&env, Error::Exists)
        }
        if prize <= 0 || winners == 0 || closes <= env.ledger().timestamp() {
            panic_with_error!(&env, Error::BadInput)
        }
        let Some(fund) = prize.checked_mul(winners as i128) else {
            panic_with_error!(&env, Error::BadInput)
        };
        let case = Case { seal: seal.clone(), closes, prize, left: winners, culprit: None };
        Self::save(&env, &Key::Case(id), &case);
        Self::money(&env).transfer(&host, &env.current_contract_address(), &fund);
        Opened { id, seal, closes }.publish(&env);
    }

    /// One sealed guess per address, until closing time.
    pub fn guess(env: Env, player: Address, id: u32, sealed: BytesN<32>) {
        player.require_auth();
        if env.ledger().timestamp() >= Self::case(&env, id).closes {
            panic_with_error!(&env, Error::Closed)
        }
        let key = Key::Guess(id, player.clone());
        if env.storage().persistent().has(&key) {
            panic_with_error!(&env, Error::AlreadyDone)
        }
        Self::save(&env, &key, &sealed);
        Guessed { id, player }.publish(&env);
    }

    /// Anyone may call this, but only the real answer fits the seal.
    pub fn reveal(env: Env, id: u32, culprit: u32, salt: BytesN<32>) {
        let mut case = Self::case(&env, id);
        if env.ledger().timestamp() < case.closes {
            panic_with_error!(&env, Error::TooEarly)
        }
        if case.culprit.is_some() {
            panic_with_error!(&env, Error::AlreadyDone)
        }
        if Self::hash(&env, &salt, id, culprit, None) != case.seal {
            panic_with_error!(&env, Error::WrongSeal)
        }
        case.culprit = Some(culprit);
        Self::save(&env, &Key::Case(id), &case);
        Revealed { id, culprit }.publish(&env);
    }

    /// Opens the player's guess and pays them if it was right.
    pub fn claim(env: Env, player: Address, id: u32, salt: BytesN<32>) {
        player.require_auth();
        let mut case = Self::case(&env, id);
        let Some(culprit) = case.culprit else {
            panic_with_error!(&env, Error::NotRevealed)
        };
        let paid = Key::Paid(id, player.clone());
        if env.storage().persistent().has(&paid) {
            panic_with_error!(&env, Error::AlreadyDone)
        }
        if case.left == 0 {
            panic_with_error!(&env, Error::NoPrizesLeft)
        }
        let sealed = Self::guess_of(env.clone(), id, player.clone());
        if sealed != Some(Self::hash(&env, &salt, id, culprit, Some(&player))) {
            panic_with_error!(&env, Error::WrongGuess)
        }
        case.left -= 1;
        Self::save(&env, &paid, &true);
        Self::save(&env, &Key::Case(id), &case);
        Self::money(&env).transfer(&env.current_contract_address(), &player, &case.prize);
        Claimed { id, player, prize: case.prize }.publish(&env);
    }

    /// Returns unclaimed prizes to the host, once winners have had their time. Only after a reveal:
    /// a host who keeps the answer back does not get the money back.
    pub fn refund(env: Env, id: u32) {
        let host = Self::host(&env);
        host.require_auth();
        let mut case = Self::case(&env, id);
        if case.culprit.is_none() {
            panic_with_error!(&env, Error::NotRevealed)
        }
        if env.ledger().timestamp() < case.closes.saturating_add(CLAIM_WINDOW) {
            panic_with_error!(&env, Error::TooEarly)
        }
        if case.left == 0 {
            panic_with_error!(&env, Error::NoPrizesLeft)
        }
        let rest = case.prize * case.left as i128;
        case.left = 0;
        Self::save(&env, &Key::Case(id), &case);
        Self::money(&env).transfer(&env.current_contract_address(), &host, &rest);
    }

    pub fn case_of(env: Env, id: u32) -> Case {
        Self::case(&env, id)
    }

    pub fn guess_of(env: Env, id: u32, player: Address) -> Option<BytesN<32>> {
        env.storage().persistent().get(&Key::Guess(id, player))
    }

    pub fn is_paid(env: Env, id: u32, player: Address) -> bool {
        env.storage().persistent().has(&Key::Paid(id, player))
    }

    fn host(env: &Env) -> Address {
        env.storage().instance().get(&Key::Host).unwrap()
    }

    fn case(env: &Env, id: u32) -> Case {
        env.storage()
            .persistent()
            .get(&Key::Case(id))
            .unwrap_or_else(|| panic_with_error!(env, Error::NoCase))
    }

    fn money(env: &Env) -> token::TokenClient<'_> {
        token::TokenClient::new(env, &env.storage().instance().get(&Key::Token).unwrap())
    }

    fn save<V: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key, value: &V) {
        env.storage().persistent().set(key, value);
        env.storage().persistent().extend_ttl(key, RENEW_BELOW, KEEP);
        env.storage().instance().extend_ttl(RENEW_BELOW, KEEP);
    }

    /// salt (32 bytes), case (4), suspect (4), then the player's address as XDR for a guess.
    fn hash(env: &Env, salt: &BytesN<32>, id: u32, suspect: u32, player: Option<&Address>) -> BytesN<32> {
        let mut b = Bytes::new(env);
        b.extend_from_array(&salt.to_array());
        b.extend_from_array(&id.to_be_bytes());
        b.extend_from_array(&suspect.to_be_bytes());
        if let Some(p) = player {
            b.append(&p.clone().to_xdr(env));
        }
        env.crypto().sha256(&b).to_bytes()
    }
}

mod test;

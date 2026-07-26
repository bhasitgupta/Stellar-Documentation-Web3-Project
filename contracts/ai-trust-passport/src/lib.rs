#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, contracterror, symbol_short, Address, Env,
    String, Vec, log,
};

// ═══════════════════════════════════════════════════════════════
// ERROR DEFINITIONS
// ═══════════════════════════════════════════════════════════════

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ContractError {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    NotAuthorized = 3,
    PassportNotFound = 4,
    PassportAlreadyRevoked = 5,
    HashAlreadyRegistered = 6,
    InvalidInput = 7,
    VersionLimitExceeded = 8,
    InvalidHash = 9,
    InvalidCid = 10,
    OwnerMismatch = 11,
}

// ═══════════════════════════════════════════════════════════════
// DATA TYPES — Defined inline per Soroban contract constraints
// ═══════════════════════════════════════════════════════════════

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum DocumentType {
    AiImage,
    Pdf,
    Certificate,
    Contract,
    ResearchPaper,
    Assignment,
    Resume,
    Transcript,
    Legal,
    Government,
    License,
    Other,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum AiStatus {
    AiGenerated,
    HumanCreated,
    MixedContent,
    Unknown,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum PassportStatus {
    Active,
    Revoked,
    Expired,
    Replaced,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum VerificationResult {
    Authentic,
    Modified,
    NotFound,
    Revoked,
}

/// The core Passport data structure stored on-chain.
/// Contains ONLY metadata — never the actual file content.
#[contracttype]
#[derive(Clone, Debug)]
pub struct Passport {
    pub id: u64,
    pub file_hash: String,
    pub ipfs_cid: String,
    pub owner: Address,
    pub timestamp: u64,
    pub doc_type: DocumentType,
    pub ai_status: AiStatus,
    pub status: PassportStatus,
    pub ocr_hash: String,
    pub version: u32,
    pub prev_version_id: u64,
    pub verification_count: u64,
    pub last_verified: u64,
}

/// Lightweight verification record emitted as part of history.
#[contracttype]
#[derive(Clone, Debug)]
pub struct VerificationRecord {
    pub passport_id: u64,
    pub verifier: Address,
    pub timestamp: u64,
    pub result: VerificationResult,
    pub submitted_hash: String,
}

// ═══════════════════════════════════════════════════════════════
// STORAGE KEYS
// ═══════════════════════════════════════════════════════════════

#[contracttype]
pub enum DataKey {
    Admin,
    NextId,
    TotalPassports,
    TotalVerifications,
    Passport(u64),
    HashIndex(String),
    UserPassports(Address),
}

// Storage TTL constants (in ledgers, ~5 seconds per ledger)
const DAY_IN_LEDGERS: u32 = 17_280;
const INSTANCE_BUMP_AMOUNT: u32 = 6 * DAY_IN_LEDGERS; // 6 days (within network limit)
const INSTANCE_LIFETIME_THRESHOLD: u32 = DAY_IN_LEDGERS; // 1 day
const PERSISTENT_BUMP_AMOUNT: u32 = 6 * DAY_IN_LEDGERS; // 6 days (within network limit)
const PERSISTENT_LIFETIME_THRESHOLD: u32 = DAY_IN_LEDGERS; // 1 day
const MAX_VERSIONS: u32 = 100;

// ═══════════════════════════════════════════════════════════════
// CONTRACT IMPLEMENTATION
// ═══════════════════════════════════════════════════════════════

#[contract]
pub struct AiTrustPassportContract;

#[contractimpl]
impl AiTrustPassportContract {
    // ─────────────────────────────────────────────────────────
    // INITIALIZATION
    // ─────────────────────────────────────────────────────────

    /// Initialize the contract with an admin address.
    /// Can only be called once.
    pub fn initialize(env: Env, admin: Address) -> Result<(), ContractError> {
        if env.storage().instance().has(&DataKey::Admin) {
            return Err(ContractError::AlreadyInitialized);
        }

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::NextId, &1u64);
        env.storage().instance().set(&DataKey::TotalPassports, &0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalVerifications, &0u64);

        env.storage().instance().extend_ttl(
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        env.events()
            .publish((symbol_short!("init"),), admin.clone());

        log!(&env, "AI Trust Passport contract initialized");

        Ok(())
    }

    // ─────────────────────────────────────────────────────────
    // PASSPORT REGISTRATION
    // ─────────────────────────────────────────────────────────

    /// Register a new document passport.
    /// Stores only metadata on-chain — the file lives on IPFS.
    /// Returns the newly created passport ID.
    pub fn register_passport(
        env: Env,
        owner: Address,
        file_hash: String,
        ipfs_cid: String,
        doc_type: DocumentType,
        ai_status: AiStatus,
        ocr_hash: String,
    ) -> Result<u64, ContractError> {
        // Authorization: owner must sign
        owner.require_auth();

        // Validate contract is initialized
        if !env.storage().instance().has(&DataKey::Admin) {
            return Err(ContractError::NotInitialized);
        }

        // Validate inputs are non-empty
        if file_hash.len() == 0 {
            return Err(ContractError::InvalidHash);
        }
        if ipfs_cid.len() == 0 {
            return Err(ContractError::InvalidCid);
        }

        // Check for duplicate hash
        let hash_key = DataKey::HashIndex(file_hash.clone());
        if env.storage().persistent().has(&hash_key) {
            return Err(ContractError::HashAlreadyRegistered);
        }

        // Get and increment passport ID
        let passport_id: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextId)
            .unwrap_or(1u64);

        let timestamp = env.ledger().timestamp();

        // Build the passport
        let passport = Passport {
            id: passport_id,
            file_hash: file_hash.clone(),
            ipfs_cid,
            owner: owner.clone(),
            timestamp,
            doc_type: doc_type.clone(),
            ai_status: ai_status.clone(),
            status: PassportStatus::Active,
            ocr_hash,
            version: 1,
            prev_version_id: 0,
            verification_count: 0,
            last_verified: 0,
        };

        // Store passport in persistent storage
        let passport_key = DataKey::Passport(passport_id);
        env.storage().persistent().set(&passport_key, &passport);

        // Index by hash for fast lookup
        env.storage().persistent().set(&hash_key, &passport_id);

        // Add to user's passport list
        let user_key = DataKey::UserPassports(owner.clone());
        let mut user_passports: Vec<u64> = env
            .storage()
            .persistent()
            .get(&user_key)
            .unwrap_or(Vec::new(&env));
        user_passports.push_back(passport_id);
        env.storage().persistent().set(&user_key, &user_passports);

        // Update counters
        let next_id = passport_id + 1;
        env.storage().instance().set(&DataKey::NextId, &next_id);

        let total: u64 = env
            .storage()
            .instance()
            .get(&DataKey::TotalPassports)
            .unwrap_or(0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalPassports, &(total + 1));

        // Emit event
        env.events().publish(
            (symbol_short!("register"), owner.clone()),
            (passport_id, doc_type, ai_status),
        );

        log!(
            &env,
            "Passport registered: id={}, owner={}",
            passport_id,
            owner
        );

        Ok(passport_id)
    }

    // ─────────────────────────────────────────────────────────
    // DOCUMENT VERIFICATION
    // ─────────────────────────────────────────────────────────

    /// Verify a document by comparing its hash against on-chain records.
    /// Returns a VerificationResult indicating authenticity.
    /// This is a read-heavy operation but writes verification_count.
    pub fn verify_document(
        env: Env,
        verifier: Address,
        file_hash: String,
    ) -> Result<(VerificationResult, u64), ContractError> {
        verifier.require_auth();

        if !env.storage().instance().has(&DataKey::Admin) {
            return Err(ContractError::NotInitialized);
        }

        if file_hash.len() == 0 {
            return Err(ContractError::InvalidHash);
        }

        let hash_key = DataKey::HashIndex(file_hash.clone());
        let timestamp = env.ledger().timestamp();

        // Look up passport by hash
        let result = if env.storage().persistent().has(&hash_key) {
            let passport_id: u64 = env.storage().persistent().get(&hash_key).unwrap();
            let passport_key = DataKey::Passport(passport_id);

            if env.storage().persistent().has(&passport_key) {
                let mut passport: Passport =
                    env.storage().persistent().get(&passport_key).unwrap();

                // Check if revoked
                let verification_result = match passport.status {
                    PassportStatus::Revoked => VerificationResult::Revoked,
                    PassportStatus::Expired => VerificationResult::Revoked,
                    _ => VerificationResult::Authentic,
                };

                // Update verification metadata
                passport.verification_count += 1;
                passport.last_verified = timestamp;
                env.storage().persistent().set(&passport_key, &passport);

                // Update global verification count
                let total_v: u64 = env
                    .storage()
                    .instance()
                    .get(&DataKey::TotalVerifications)
                    .unwrap_or(0u64);
                env.storage()
                    .instance()
                    .set(&DataKey::TotalVerifications, &(total_v + 1));

                (verification_result, passport_id)
            } else {
                (VerificationResult::NotFound, 0u64)
            }
        } else {
            (VerificationResult::NotFound, 0u64)
        };

        // Emit verification event
        env.events().publish(
            (symbol_short!("verify"), verifier.clone()),
            (result.0.clone(), result.1, file_hash.clone()),
        );

        log!(
            &env,
            "Verification performed: hash={}, result={:?}",
            file_hash,
            result.0
        );

        Ok(result)
    }

    // ─────────────────────────────────────────────────────────
    // VERSION MANAGEMENT
    // ─────────────────────────────────────────────────────────

    /// Update a passport with a new version of the document.
    /// Preserves the old fingerprint and links versions together.
    /// Returns the new passport ID for the updated version.
    pub fn update_version(
        env: Env,
        owner: Address,
        passport_id: u64,
        new_file_hash: String,
        new_ipfs_cid: String,
        new_ocr_hash: String,
    ) -> Result<u64, ContractError> {
        owner.require_auth();

        if !env.storage().instance().has(&DataKey::Admin) {
            return Err(ContractError::NotInitialized);
        }

        if new_file_hash.len() == 0 {
            return Err(ContractError::InvalidHash);
        }
        if new_ipfs_cid.len() == 0 {
            return Err(ContractError::InvalidCid);
        }

        // Fetch existing passport
        let passport_key = DataKey::Passport(passport_id);
        if !env.storage().persistent().has(&passport_key) {
            return Err(ContractError::PassportNotFound);
        }

        let mut old_passport: Passport =
            env.storage().persistent().get(&passport_key).unwrap();

        // Verify ownership
        if old_passport.owner != owner {
            return Err(ContractError::OwnerMismatch);
        }

        // Cannot update revoked passports
        if old_passport.status == PassportStatus::Revoked {
            return Err(ContractError::PassportAlreadyRevoked);
        }

        // Check version limit
        if old_passport.version >= MAX_VERSIONS {
            return Err(ContractError::VersionLimitExceeded);
        }

        // Check for duplicate hash on new version
        let new_hash_key = DataKey::HashIndex(new_file_hash.clone());
        if env.storage().persistent().has(&new_hash_key) {
            return Err(ContractError::HashAlreadyRegistered);
        }

        // Mark old passport as replaced
        old_passport.status = PassportStatus::Replaced;
        env.storage().persistent().set(&passport_key, &old_passport);
        env.storage().persistent().extend_ttl(
            &passport_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        // Create new passport version
        let new_id: u64 = env
            .storage()
            .instance()
            .get(&DataKey::NextId)
            .unwrap_or(1u64);
        let timestamp = env.ledger().timestamp();

        let new_passport = Passport {
            id: new_id,
            file_hash: new_file_hash.clone(),
            ipfs_cid: new_ipfs_cid,
            owner: owner.clone(),
            timestamp,
            doc_type: old_passport.doc_type.clone(),
            ai_status: old_passport.ai_status.clone(),
            status: PassportStatus::Active,
            ocr_hash: new_ocr_hash,
            version: old_passport.version + 1,
            prev_version_id: passport_id,
            verification_count: 0,
            last_verified: 0,
        };

        // Store new passport
        let new_passport_key = DataKey::Passport(new_id);
        env.storage()
            .persistent()
            .set(&new_passport_key, &new_passport);
        env.storage().persistent().extend_ttl(
            &new_passport_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        // Index new hash
        env.storage()
            .persistent()
            .set(&new_hash_key, &new_id);
        env.storage().persistent().extend_ttl(
            &new_hash_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        // Update user passport list
        let user_key = DataKey::UserPassports(owner.clone());
        let mut user_passports: Vec<u64> = env
            .storage()
            .persistent()
            .get(&user_key)
            .unwrap_or(Vec::new(&env));
        user_passports.push_back(new_id);
        env.storage().persistent().set(&user_key, &user_passports);
        env.storage().persistent().extend_ttl(
            &user_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        // Update counters
        let next_id = new_id + 1;
        env.storage().instance().set(&DataKey::NextId, &next_id);

        let total: u64 = env
            .storage()
            .instance()
            .get(&DataKey::TotalPassports)
            .unwrap_or(0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalPassports, &(total + 1));

        env.storage().instance().extend_ttl(
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        // Emit event
        env.events().publish(
            (symbol_short!("version"), owner.clone()),
            (passport_id, new_id, old_passport.version + 1),
        );

        log!(
            &env,
            "Version updated: old_id={}, new_id={}, version={}",
            passport_id,
            new_id,
            old_passport.version + 1
        );

        Ok(new_id)
    }

    // ─────────────────────────────────────────────────────────
    // REVOCATION
    // ─────────────────────────────────────────────────────────

    /// Revoke a passport. Only the document owner can revoke.
    /// Revoked passports remain on-chain for audit trail but
    /// verification will return VerificationResult::Revoked.
    pub fn revoke_passport(
        env: Env,
        owner: Address,
        passport_id: u64,
    ) -> Result<(), ContractError> {
        owner.require_auth();

        if !env.storage().instance().has(&DataKey::Admin) {
            return Err(ContractError::NotInitialized);
        }

        let passport_key = DataKey::Passport(passport_id);
        if !env.storage().persistent().has(&passport_key) {
            return Err(ContractError::PassportNotFound);
        }

        let mut passport: Passport =
            env.storage().persistent().get(&passport_key).unwrap();

        // Verify ownership
        if passport.owner != owner {
            return Err(ContractError::OwnerMismatch);
        }

        // Check if already revoked
        if passport.status == PassportStatus::Revoked {
            return Err(ContractError::PassportAlreadyRevoked);
        }

        // Revoke the passport
        passport.status = PassportStatus::Revoked;
        env.storage().persistent().set(&passport_key, &passport);
        env.storage().persistent().extend_ttl(
            &passport_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        env.storage().instance().extend_ttl(
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        // Emit event
        env.events().publish(
            (symbol_short!("revoke"), owner.clone()),
            passport_id,
        );

        log!(
            &env,
            "Passport revoked: id={}, owner={}",
            passport_id,
            owner
        );

        Ok(())
    }

    // ─────────────────────────────────────────────────────────
    // ADMIN: Mark Expired
    // ─────────────────────────────────────────────────────────

    /// Admin function to mark a passport as expired (e.g., certificate expiry).
    pub fn mark_expired(
        env: Env,
        admin: Address,
        passport_id: u64,
    ) -> Result<(), ContractError> {
        admin.require_auth();

        let stored_admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(ContractError::NotInitialized)?;

        if admin != stored_admin {
            return Err(ContractError::NotAuthorized);
        }

        let passport_key = DataKey::Passport(passport_id);
        if !env.storage().persistent().has(&passport_key) {
            return Err(ContractError::PassportNotFound);
        }

        let mut passport: Passport =
            env.storage().persistent().get(&passport_key).unwrap();

        passport.status = PassportStatus::Expired;
        env.storage().persistent().set(&passport_key, &passport);
        env.storage().persistent().extend_ttl(
            &passport_key,
            PERSISTENT_LIFETIME_THRESHOLD,
            PERSISTENT_BUMP_AMOUNT,
        );

        env.storage().instance().extend_ttl(
            INSTANCE_LIFETIME_THRESHOLD,
            INSTANCE_BUMP_AMOUNT,
        );

        env.events().publish(
            (symbol_short!("expire"),),
            passport_id,
        );

        Ok(())
    }

    // ─────────────────────────────────────────────────────────
    // QUERY FUNCTIONS (Read-Only)
    // ─────────────────────────────────────────────────────────

    /// Get a passport by its ID.
    pub fn get_passport(env: Env, passport_id: u64) -> Result<Passport, ContractError> {
        let passport_key = DataKey::Passport(passport_id);

        if !env.storage().persistent().has(&passport_key) {
            return Err(ContractError::PassportNotFound);
        }

        let passport: Passport = env.storage().persistent().get(&passport_key).unwrap();

        Ok(passport)
    }

    /// Get a passport by its file hash.
    pub fn get_passport_by_hash(
        env: Env,
        file_hash: String,
    ) -> Result<Passport, ContractError> {
        let hash_key = DataKey::HashIndex(file_hash);

        if !env.storage().persistent().has(&hash_key) {
            return Err(ContractError::PassportNotFound);
        }

        let passport_id: u64 = env.storage().persistent().get(&hash_key).unwrap();

        Self::get_passport(env, passport_id)
    }

    /// Get all passport IDs owned by a specific wallet address.
    pub fn get_user_passports(env: Env, owner: Address) -> Vec<u64> {
        let user_key = DataKey::UserPassports(owner);

        env.storage()
            .persistent()
            .get(&user_key)
            .unwrap_or(Vec::new(&env))
    }

    /// Get total number of registered passports.
    pub fn get_total_passports(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::TotalPassports)
            .unwrap_or(0u64)
    }

    /// Get total number of verifications performed.
    pub fn get_total_verifications(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::TotalVerifications)
            .unwrap_or(0u64)
    }

    /// Get the verification count for a specific passport.
    pub fn get_verification_count(
        env: Env,
        passport_id: u64,
    ) -> Result<u64, ContractError> {
        let passport = Self::get_passport(env, passport_id)?;
        Ok(passport.verification_count)
    }

    /// Get the admin address.
    pub fn get_admin(env: Env) -> Result<Address, ContractError> {
        env.storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(ContractError::NotInitialized)
    }

    /// Get the version chain for a passport (traces back through previous versions).
    pub fn get_version_chain(
        env: Env,
        passport_id: u64,
    ) -> Result<Vec<Passport>, ContractError> {
        let mut chain: Vec<Passport> = Vec::new(&env);
        let mut current_id = passport_id;

        // Walk backwards through version chain
        loop {
            let passport = Self::get_passport(env.clone(), current_id)?;
            let prev_id = passport.prev_version_id;
            chain.push_back(passport);

            if prev_id == 0 {
                break;
            }
            current_id = prev_id;
        }

        Ok(chain)
    }
}

#[cfg(test)]
mod test;

#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events},
    vec, Env, IntoVal, String,
};

fn create_test_env() -> (Env, Address, AiTrustPassportContractClient<'static>) {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(AiTrustPassportContract, ());
    let client = AiTrustPassportContractClient::new(&env, &contract_id);
    let admin = Address::generate(&env);

    client.initialize(&admin);

    (env, admin, client)
}

fn test_hash(env: &Env) -> String {
    String::from_str(env, "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2")
}

fn test_cid(env: &Env) -> String {
    String::from_str(env, "QmTestCID12345678901234567890")
}

fn test_ocr_hash(env: &Env) -> String {
    String::from_str(env, "ocr_hash_placeholder_0000000000")
}

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_initialize() {
    let (env, admin, client) = create_test_env();
    let stored_admin = client.get_admin();
    assert_eq!(stored_admin, admin);
    assert_eq!(client.get_total_passports(), 0);
    assert_eq!(client.get_total_verifications(), 0);
}

#[test]
#[should_panic(expected = "Error(Contract, #2)")]
fn test_double_initialize() {
    let (env, _admin, client) = create_test_env();
    let another_admin = Address::generate(&env);
    client.initialize(&another_admin); // Should panic: AlreadyInitialized
}

// ═══════════════════════════════════════════════════════════════
// REGISTRATION TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_register_passport() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let passport_id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    assert_eq!(passport_id, 1);
    assert_eq!(client.get_total_passports(), 1);

    let passport = client.get_passport(&passport_id);
    assert_eq!(passport.id, 1);
    assert_eq!(passport.owner, owner);
    assert_eq!(passport.version, 1);
    assert_eq!(passport.status, PassportStatus::Active);
    assert_eq!(passport.doc_type, DocumentType::Pdf);
    assert_eq!(passport.ai_status, AiStatus::HumanCreated);
    assert_eq!(passport.verification_count, 0);
    assert_eq!(passport.prev_version_id, 0);
}

#[test]
fn test_register_multiple_passports() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let hash1 = String::from_str(&env, "hash_one_1234567890abcdef1234567890abcdef12345678");
    let hash2 = String::from_str(&env, "hash_two_1234567890abcdef1234567890abcdef12345678");
    let cid = test_cid(&env);
    let ocr = test_ocr_hash(&env);

    let id1 = client.register_passport(
        &owner,
        &hash1,
        &cid,
        &DocumentType::Certificate,
        &AiStatus::Unknown,
        &ocr,
    );

    let id2 = client.register_passport(
        &owner,
        &hash2,
        &cid,
        &DocumentType::Resume,
        &AiStatus::AiGenerated,
        &ocr,
    );

    assert_eq!(id1, 1);
    assert_eq!(id2, 2);
    assert_eq!(client.get_total_passports(), 2);

    let user_passports = client.get_user_passports(&owner);
    assert_eq!(user_passports.len(), 2);
}

#[test]
#[should_panic(expected = "Error(Contract, #6)")]
fn test_register_duplicate_hash() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let hash = test_hash(&env);
    let cid = test_cid(&env);
    let ocr = test_ocr_hash(&env);

    client.register_passport(
        &owner,
        &hash,
        &cid,
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &ocr,
    );

    // Same hash should fail
    client.register_passport(
        &owner,
        &hash,
        &cid,
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &ocr,
    );
}

#[test]
#[should_panic(expected = "Error(Contract, #9)")]
fn test_register_empty_hash() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let empty_hash = String::from_str(&env, "");
    let cid = test_cid(&env);
    let ocr = test_ocr_hash(&env);

    client.register_passport(
        &owner,
        &empty_hash,
        &cid,
        &DocumentType::Pdf,
        &AiStatus::Unknown,
        &ocr,
    );
}

// ═══════════════════════════════════════════════════════════════
// VERIFICATION TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_verify_authentic_document() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let verifier = Address::generate(&env);
    let hash = test_hash(&env);

    client.register_passport(
        &owner,
        &hash,
        &test_cid(&env),
        &DocumentType::ResearchPaper,
        &AiStatus::MixedContent,
        &test_ocr_hash(&env),
    );

    let (result, passport_id) = client.verify_document(&verifier, &hash);
    assert_eq!(result, VerificationResult::Authentic);
    assert_eq!(passport_id, 1);
    assert_eq!(client.get_total_verifications(), 1);

    // Verification count should increment
    let passport = client.get_passport(&1);
    assert_eq!(passport.verification_count, 1);
}

#[test]
fn test_verify_not_found() {
    let (env, _admin, client) = create_test_env();
    let verifier = Address::generate(&env);
    let unknown_hash = String::from_str(&env, "unknown_hash_0000000000000000000000000000000000");

    let (result, passport_id) = client.verify_document(&verifier, &unknown_hash);
    assert_eq!(result, VerificationResult::NotFound);
    assert_eq!(passport_id, 0);
}

#[test]
fn test_verify_revoked_document() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let verifier = Address::generate(&env);
    let hash = test_hash(&env);

    let passport_id = client.register_passport(
        &owner,
        &hash,
        &test_cid(&env),
        &DocumentType::Legal,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    client.revoke_passport(&owner, &passport_id);

    let (result, _) = client.verify_document(&verifier, &hash);
    assert_eq!(result, VerificationResult::Revoked);
}

#[test]
fn test_verify_multiple_times() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let verifier1 = Address::generate(&env);
    let verifier2 = Address::generate(&env);
    let hash = test_hash(&env);

    client.register_passport(
        &owner,
        &hash,
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    client.verify_document(&verifier1, &hash);
    client.verify_document(&verifier2, &hash);
    client.verify_document(&verifier1, &hash);

    let passport = client.get_passport(&1);
    assert_eq!(passport.verification_count, 3);
    assert_eq!(client.get_total_verifications(), 3);
}

// ═══════════════════════════════════════════════════════════════
// VERSION MANAGEMENT TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_update_version() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let hash1 = test_hash(&env);
    let hash2 = String::from_str(&env, "new_version_hash_abcdef1234567890abcdef1234567890");

    let id1 = client.register_passport(
        &owner,
        &hash1,
        &test_cid(&env),
        &DocumentType::Contract,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    let new_cid = String::from_str(&env, "QmNewVersionCID567890");
    let new_ocr = String::from_str(&env, "new_ocr_hash_v2_0000000000000000");

    let id2 = client.update_version(&owner, &id1, &hash2, &new_cid, &new_ocr);

    assert_eq!(id2, 2);

    // Old passport should be marked as Replaced
    let old_passport = client.get_passport(&id1);
    assert_eq!(old_passport.status, PassportStatus::Replaced);

    // New passport should link to old one
    let new_passport = client.get_passport(&id2);
    assert_eq!(new_passport.version, 2);
    assert_eq!(new_passport.prev_version_id, id1);
    assert_eq!(new_passport.status, PassportStatus::Active);
}

#[test]
#[should_panic(expected = "Error(Contract, #11)")]
fn test_update_version_wrong_owner() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let imposter = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    let new_hash = String::from_str(&env, "imposter_hash_00000000000000000000000000000000000");
    let new_cid = String::from_str(&env, "QmImposterCID");
    let new_ocr = String::from_str(&env, "imposter_ocr");

    client.update_version(&imposter, &id, &new_hash, &new_cid, &new_ocr);
}

#[test]
fn test_version_chain() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let hash1 = String::from_str(&env, "version_1_hash_000000000000000000000000000000000000");
    let hash2 = String::from_str(&env, "version_2_hash_000000000000000000000000000000000000");
    let hash3 = String::from_str(&env, "version_3_hash_000000000000000000000000000000000000");
    let cid = test_cid(&env);
    let ocr = test_ocr_hash(&env);

    let id1 = client.register_passport(
        &owner,
        &hash1,
        &cid,
        &DocumentType::ResearchPaper,
        &AiStatus::HumanCreated,
        &ocr,
    );

    let cid2 = String::from_str(&env, "QmCIDv2");
    let ocr2 = String::from_str(&env, "ocr_v2");
    let id2 = client.update_version(&owner, &id1, &hash2, &cid2, &ocr2);

    let cid3 = String::from_str(&env, "QmCIDv3");
    let ocr3 = String::from_str(&env, "ocr_v3");
    let id3 = client.update_version(&owner, &id2, &hash3, &cid3, &ocr3);

    let chain = client.get_version_chain(&id3);
    assert_eq!(chain.len(), 3);

    // Chain should be: id3 -> id2 -> id1
    assert_eq!(chain.get(0).unwrap().id, id3);
    assert_eq!(chain.get(1).unwrap().id, id2);
    assert_eq!(chain.get(2).unwrap().id, id1);
}

// ═══════════════════════════════════════════════════════════════
// REVOCATION TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_revoke_passport() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Certificate,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    client.revoke_passport(&owner, &id);

    let passport = client.get_passport(&id);
    assert_eq!(passport.status, PassportStatus::Revoked);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")]
fn test_double_revoke() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::Unknown,
        &test_ocr_hash(&env),
    );

    client.revoke_passport(&owner, &id);
    client.revoke_passport(&owner, &id); // Should panic: AlreadyRevoked
}

#[test]
#[should_panic(expected = "Error(Contract, #11)")]
fn test_revoke_not_owner() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let not_owner = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::Unknown,
        &test_ocr_hash(&env),
    );

    client.revoke_passport(&not_owner, &id);
}

// ═══════════════════════════════════════════════════════════════
// ADMIN TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_mark_expired() {
    let (env, admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::License,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    client.mark_expired(&admin, &id);

    let passport = client.get_passport(&id);
    assert_eq!(passport.status, PassportStatus::Expired);
}

#[test]
#[should_panic(expected = "Error(Contract, #3)")]
fn test_mark_expired_not_admin() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let not_admin = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::License,
        &AiStatus::Unknown,
        &test_ocr_hash(&env),
    );

    client.mark_expired(&not_admin, &id);
}

// ═══════════════════════════════════════════════════════════════
// QUERY TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_get_passport_by_hash() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let hash = test_hash(&env);

    client.register_passport(
        &owner,
        &hash,
        &test_cid(&env),
        &DocumentType::Government,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    let passport = client.get_passport_by_hash(&hash);
    assert_eq!(passport.owner, owner);
    assert_eq!(passport.doc_type, DocumentType::Government);
}

#[test]
#[should_panic(expected = "Error(Contract, #4)")]
fn test_get_nonexistent_passport() {
    let (_env, _admin, client) = create_test_env();
    client.get_passport(&999);
}

#[test]
fn test_get_user_passports_empty() {
    let (env, _admin, client) = create_test_env();
    let nobody = Address::generate(&env);
    let result = client.get_user_passports(&nobody);
    assert_eq!(result.len(), 0);
}

#[test]
fn test_verification_count() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);
    let verifier = Address::generate(&env);

    let id = client.register_passport(
        &owner,
        &test_hash(&env),
        &test_cid(&env),
        &DocumentType::Pdf,
        &AiStatus::HumanCreated,
        &test_ocr_hash(&env),
    );

    assert_eq!(client.get_verification_count(&id), 0);

    client.verify_document(&verifier, &test_hash(&env));
    assert_eq!(client.get_verification_count(&id), 1);

    client.verify_document(&verifier, &test_hash(&env));
    assert_eq!(client.get_verification_count(&id), 2);
}

// ═══════════════════════════════════════════════════════════════
// DOCUMENT TYPE COVERAGE TESTS
// ═══════════════════════════════════════════════════════════════

#[test]
fn test_all_document_types() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let doc_types = [
        DocumentType::AiImage,
        DocumentType::Pdf,
        DocumentType::Certificate,
        DocumentType::Contract,
        DocumentType::ResearchPaper,
        DocumentType::Assignment,
        DocumentType::Resume,
        DocumentType::Transcript,
        DocumentType::Legal,
        DocumentType::Government,
        DocumentType::License,
        DocumentType::Other,
    ];

    for (i, doc_type) in doc_types.iter().enumerate() {
        // Use unique hashes for each type
        let hash_str = match i {
            0 => "hash_ai_image_000000000000000000000000000000000000",
            1 => "hash_pdf_00000000000000000000000000000000000000000",
            2 => "hash_certificate_0000000000000000000000000000000000",
            3 => "hash_contract_00000000000000000000000000000000000000",
            4 => "hash_research_000000000000000000000000000000000000000",
            5 => "hash_assignment_00000000000000000000000000000000000000",
            6 => "hash_resume_000000000000000000000000000000000000000000",
            7 => "hash_transcript_00000000000000000000000000000000000000",
            8 => "hash_legal_0000000000000000000000000000000000000000000",
            9 => "hash_government_00000000000000000000000000000000000000",
            10 => "hash_license_000000000000000000000000000000000000000",
            _ => "hash_other_0000000000000000000000000000000000000000",
        };
        let hash = String::from_str(&env, hash_str);

        let id = client.register_passport(
            &owner,
            &hash,
            &test_cid(&env),
            &doc_type,
            &AiStatus::Unknown,
            &test_ocr_hash(&env),
        );

        let passport = client.get_passport(&id);
        assert_eq!(passport.doc_type, *doc_type);
    }

    assert_eq!(client.get_total_passports(), 12);
}

#[test]
fn test_all_ai_statuses() {
    let (env, _admin, client) = create_test_env();
    let owner = Address::generate(&env);

    let statuses = [
        AiStatus::AiGenerated,
        AiStatus::HumanCreated,
        AiStatus::MixedContent,
        AiStatus::Unknown,
    ];

    for (i, status) in statuses.iter().enumerate() {
        let hash_str = match i {
            0 => "hash_ai_gen_0000000000000000000000000000000000000000",
            1 => "hash_human_0000000000000000000000000000000000000000",
            2 => "hash_mixed_0000000000000000000000000000000000000000",
            _ => "hash_unknown_000000000000000000000000000000000000000",
        };
        let hash = String::from_str(&env, hash_str);

        let id = client.register_passport(
            &owner,
            &hash,
            &test_cid(&env),
            &DocumentType::Pdf,
            &status,
            &test_ocr_hash(&env),
        );

        let passport = client.get_passport(&id);
        assert_eq!(passport.ai_status, *status);
    }
}

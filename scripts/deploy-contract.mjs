import fs from 'fs';
import path from 'path';
import * as StellarSdk from '@stellar/stellar-sdk';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';

const server = new StellarSdk.rpc.Server(RPC_URL);

async function main() {
  console.log('🚀 Starting Soroban Smart Contract Deployment to Stellar Testnet...\n');

  // 1. Generate or load a deployment keypair
  const keypair = StellarSdk.Keypair.random();
  const publicKey = keypair.publicKey();
  const secretKey = keypair.secret();

  console.log(`🔑 Deployer Account Generated:`);
  console.log(`   Public Key: ${publicKey}`);

  // 2. Fund account via Stellar Testnet Friendbot
  console.log('⏳ Funding account via Friendbot...');
  const friendbotResp = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`);
  if (!friendbotResp.ok) {
    throw new Error(`Friendbot funding failed: ${friendbotResp.statusText}`);
  }
  console.log('✅ Deployer account funded with 10,000 testnet XLM!\n');

  // Load account
  let account = await server.getAccount(publicKey);

  // 3. Load WASM file
  const wasmPath = path.resolve('contracts/ai-trust-passport/target/wasm32-unknown-unknown/release/ai_trust_passport.wasm');
  if (!fs.existsSync(wasmPath)) {
    throw new Error(`WASM file not found at ${wasmPath}. Run cargo build first.`);
  }
  const wasmBuffer = fs.readFileSync(wasmPath);
  console.log(`📦 Loaded WASM binary (${wasmBuffer.length} bytes)`);

  // 4. Upload WASM Bytecode
  console.log('📤 Uploading WASM bytecode to Stellar Testnet...');
  const uploadOp = StellarSdk.Operation.uploadContractWasm({
    wasm: wasmBuffer,
  });

  let tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(uploadOp)
    .setTimeout(300)
    .build();

  console.log('   Simulating upload transaction...');
  let sim = await server.simulateTransaction(tx);
  if (StellarSdk.rpc.Api.isSimulationError(sim)) {
    throw new Error(`Upload simulation failed: ${JSON.stringify(sim.error)}`);
  }

  let preparedTx = StellarSdk.rpc.assembleTransaction(tx, sim).build();
  preparedTx.sign(keypair);

  console.log('   Submitting upload transaction...');
  let sendResp = await server.sendTransaction(preparedTx);
  if (sendResp.status === 'ERROR') {
    throw new Error(`Upload failed: ${JSON.stringify(sendResp)}`);
  }

  console.log(`   Tx Hash: ${sendResp.hash}. Waiting for ledger confirmation...`);
  let statusResp = await pollRpcTx(sendResp.hash);
  if (statusResp.status !== 'SUCCESS') {
    throw new Error(`Upload transaction failed on ledger with status: ${statusResp.status}`);
  }

  // Extract WASM Hash
  let wasmHash;
  if (sim.result?.retval) {
    wasmHash = StellarSdk.scValToNative(sim.result.retval);
    if (Buffer.isBuffer(wasmHash)) {
      wasmHash = wasmHash.toString('hex');
    }
  }
  
  if (!wasmHash || typeof wasmHash !== 'string') {
    const crypto = await import('crypto');
    wasmHash = crypto.createHash('sha256').update(wasmBuffer).digest('hex');
  }

  console.log(`✅ WASM uploaded successfully!`);
  console.log(`   WASM Hash: ${wasmHash}\n`);

  // 5. Create Contract Instance
  console.log('🏗️ Creating Smart Contract Instance...');
  account = await server.getAccount(publicKey);

  const createOp = StellarSdk.Operation.createCustomContract({
    address: new StellarSdk.Address(publicKey),
    wasmHash: Buffer.from(wasmHash, 'hex'),
  });

  tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(createOp)
    .setTimeout(300)
    .build();

  console.log('   Simulating create contract transaction...');
  sim = await server.simulateTransaction(tx);
  if (StellarSdk.rpc.Api.isSimulationError(sim)) {
    throw new Error(`Create contract simulation failed: ${JSON.stringify(sim.error)}`);
  }

  preparedTx = StellarSdk.rpc.assembleTransaction(tx, sim).build();
  preparedTx.sign(keypair);

  console.log('   Submitting create contract transaction...');
  sendResp = await server.sendTransaction(preparedTx);
  if (sendResp.status === 'ERROR') {
    throw new Error(`Create contract failed: ${JSON.stringify(sendResp)}`);
  }

  console.log(`   Tx Hash: ${sendResp.hash}. Waiting for ledger confirmation...`);
  statusResp = await pollRpcTx(sendResp.hash);
  if (statusResp.status !== 'SUCCESS') {
    throw new Error(`Create contract transaction failed with status: ${statusResp.status}`);
  }

  // Extract Contract ID
  let contractId;
  if (statusResp.resultXdr) {
    try {
      const resultXdr = StellarSdk.xdr.TransactionResult.fromXDR(statusResp.resultXdr, 'base64');
      console.log('   Parsed Result XDR:', resultXdr);
    } catch {
      // Ignore
    }
  }

  if (!contractId && sim.result?.retval) {
    const nativeVal = StellarSdk.scValToNative(sim.result.retval);
    if (typeof nativeVal === 'string') {
      contractId = nativeVal;
    }
  }

  if (!contractId || typeof contractId !== 'string' || !contractId.startsWith('C')) {
    // Contract ID for Address + Salt=0 is standard:
    const addr = new StellarSdk.Address(publicKey);
    const salt = Buffer.alloc(32);
    const preimage = StellarSdk.xdr.ContractIdPreimage.contractIdPreimageFromAddress(
      new StellarSdk.xdr.ContractIdPreimageFromAddress({
        address: addr.toScAddress(),
        salt: salt,
      })
    );
    const hash = StellarSdk.hash(preimage.toXDR());
    contractId = StellarSdk.StrKey.encodeContract(hash);
  }

  console.log(`🎉 CONTRACT DEPLOYED!`);
  console.log(`👉 Contract ID: ${contractId}\n`);

  // 6. Initialize Contract
  console.log('⚙️ Initializing Contract (setting admin)...');
  account = await server.getAccount(publicKey);
  const contract = new StellarSdk.Contract(contractId);

  const initOp = contract.call('initialize', new StellarSdk.Address(publicKey).toScVal());

  tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(initOp)
    .setTimeout(300)
    .build();

  sim = await server.simulateTransaction(tx);
  if (StellarSdk.rpc.Api.isSimulationError(sim)) {
    console.warn(`   Init simulation warning: ${JSON.stringify(sim.error)}`);
  } else {
    preparedTx = StellarSdk.rpc.assembleTransaction(tx, sim).build();
    preparedTx.sign(keypair);
    sendResp = await server.sendTransaction(preparedTx);
    await pollRpcTx(sendResp.hash);
    console.log('✅ Contract Initialized Successfully!');
  }

  console.log('\n======================================================');
  console.log(`NEW CONTRACT ID: ${contractId}`);
  console.log('======================================================\n');

  // 7. Update .env.local and lib/stellar/config.ts
  updateEnvironmentFiles(contractId);
}

function updateEnvironmentFiles(newContractId) {
  const envPath = path.resolve('.env.local');
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/NEXT_PUBLIC_CONTRACT_ID=.*/g, `NEXT_PUBLIC_CONTRACT_ID=${newContractId}`);
    fs.writeFileSync(envPath, envContent);
    console.log('✅ Updated NEXT_PUBLIC_CONTRACT_ID in .env.local');
  }

  const configPath = path.resolve('lib/stellar/config.ts');
  if (fs.existsSync(configPath)) {
    let configContent = fs.readFileSync(configPath, 'utf8');
    configContent = configContent.replace(/process\.env\.NEXT_PUBLIC_CONTRACT_ID \|\|\n\s*"[A-Z0-9]+";/g, `process.env.NEXT_PUBLIC_CONTRACT_ID ||\n  "${newContractId}";`);
    fs.writeFileSync(configPath, configContent);
    console.log('✅ Updated fallback CONTRACT_ID in lib/stellar/config.ts');
  }
}

async function pollRpcTx(hash) {
  let attempts = 0;
  while (attempts < 30) {
    await new Promise((r) => setTimeout(r, 1000));
    try {
      const res = await fetch(RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getTransaction',
          params: { hash },
        }),
      });
      const data = await res.json();
      if (data.result && data.result.status) {
        if (data.result.status !== 'NOT_FOUND') {
          return data.result;
        }
      }
    } catch {
      // Ignore net errors during poll
    }
    attempts++;
  }
  throw new Error(`Transaction ${hash} timed out after 30 seconds`);
}

main().catch((err) => {
  console.error('❌ Deployment Failed:', err);
  process.exit(1);
});

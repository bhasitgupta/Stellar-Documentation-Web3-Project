import * as StellarSdk from '@stellar/stellar-sdk';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';
const CONTRACT_ID = 'CBATE7IWHHRLAORUEEYZ2B2PWAXWWO3GQ6OPWAMFEA7VQESCN57GBUFE';

const server = new StellarSdk.rpc.Server(RPC_URL);

function toScEnum(enumName) {
  return StellarSdk.xdr.ScVal.scvVec([
    StellarSdk.nativeToScVal(enumName, { type: 'symbol' }),
  ]);
}

async function main() {
  console.log('🚀 Running On-Chain Registration Test on Stellar Testnet...');

  const keypair = StellarSdk.Keypair.random();
  const pub = keypair.publicKey();
  console.log('🔑 Generated test wallet:', pub);
  await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(pub)}`);
  console.log('✅ Funded with 10,000 testnet XLM!');

  const account = await server.getAccount(pub);
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  const fileHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const ipfsCid = 'QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco';
  const docType = toScEnum('Pdf');
  const aiStatus = toScEnum('HumanCreated');
  const ocrHash = StellarSdk.nativeToScVal('none', { type: 'string' });

  console.log('📝 Building register_passport transaction...');
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      contract.call(
        'register_passport',
        new StellarSdk.Address(pub).toScVal(),
        StellarSdk.nativeToScVal(fileHash, { type: 'string' }),
        StellarSdk.nativeToScVal(ipfsCid, { type: 'string' }),
        docType,
        aiStatus,
        ocrHash
      )
    )
    .setTimeout(300)
    .build();

  console.log('⏳ Simulating transaction on Soroban RPC...');
  const sim = await server.simulateTransaction(tx);
  if (StellarSdk.rpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation failed: ${JSON.stringify(sim.error)}`);
  }

  console.log('✅ Simulation Successful!');
  const prepared = StellarSdk.rpc.assembleTransaction(tx, sim).build();
  prepared.sign(keypair);

  console.log('📤 Submitting transaction to Stellar Testnet...');
  const send = await server.sendTransaction(prepared);
  console.log(`   Tx Hash: ${send.hash}`);

  // Poll completion
  let attempts = 0;
  while (attempts < 30) {
    await new Promise((r) => setTimeout(r, 1000));
    const res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: { hash: send.hash } }),
    });
    const json = await res.json();
    if (json.result?.status === 'SUCCESS') {
      console.log('\n======================================================');
      console.log('🎉 ON-CHAIN REGISTRATION TRANSACTION CONFIRMED!');
      console.log(`   Tx Hash: ${send.hash}`);
      console.log(`   StellarExpert Explorer URL: https://stellar.expert/explorer/testnet/tx/${send.hash}`);
      console.log(`   Stellar Lab URL: https://lab.stellar.org/ledger/tx/${send.hash}?network=testnet`);
      console.log('======================================================\n');
      return;
    }
    attempts++;
  }
}

main().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

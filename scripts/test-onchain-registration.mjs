import * as StellarSdk from '@stellar/stellar-sdk';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const CONTRACT_ID = 'CBATE7IWHHRLAORUEEYZ2B2PWAXWWO3GQ6OPWAMFEA7VQESCN57GBUFE';
const server = new StellarSdk.rpc.Server(RPC_URL);

async function testRegistration() {
  // Generate random test account & fund with friendbot
  const kp = StellarSdk.Keypair.random();
  console.log(`Keypair: ${kp.publicKey()}`);

  console.log('Funding test account via Friendbot...');
  await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`);
  await new Promise((r) => setTimeout(r, 2000));

  const account = await server.getAccount(kp.publicKey());
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  const fileHash = 'a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890a1b2c3d4e5f67890';
  const ipfsCid = 'QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco';
  const docType = StellarSdk.xdr.ScVal.scvVec([StellarSdk.nativeToScVal('Pdf', { type: 'symbol' })]);
  const aiStatus = StellarSdk.xdr.ScVal.scvVec([StellarSdk.nativeToScVal('HumanCreated', { type: 'symbol' })]);
  const ocrHash = 'none';

  console.log('Building register_passport transaction...');
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100',
    networkPassphrase: 'Test SDF Network ; September 2015',
  })
    .addOperation(
      contract.call(
        'register_passport',
        StellarSdk.Address.fromString(kp.publicKey()).toScVal(),
        StellarSdk.nativeToScVal(fileHash, { type: 'string' }),
        StellarSdk.nativeToScVal(ipfsCid, { type: 'string' }),
        docType,
        aiStatus,
        StellarSdk.nativeToScVal(ocrHash, { type: 'string' })
      )
    )
    .setTimeout(30)
    .build();

  console.log('Simulating transaction on-chain...');
  const preparedTx = await server.prepareTransaction(tx);
  preparedTx.sign(kp);

  console.log('Submitting signed transaction to Stellar Testnet...');
  const response = await server.sendTransaction(preparedTx);
  console.log('Send transaction response:', response.status, response.hash);

  if (response.status === 'PENDING') {
    let getResp = await server.getTransaction(response.hash);
    while (getResp.status === 'NOT_FOUND') {
      await new Promise((r) => setTimeout(r, 1000));
      getResp = await server.getTransaction(response.hash);
    }
    console.log('Final On-Chain Transaction Result:', getResp.status, 'Tx Hash:', response.hash);
  }
}

testRegistration().catch(console.error);
